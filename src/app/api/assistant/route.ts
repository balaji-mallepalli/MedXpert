import { NextResponse } from "next/server";
import { z } from "zod";
import { reportProblem } from "@/lib/alerts";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { geminiConfigured, streamAssistantReply } from "@/lib/gemini";
import { ageFrom } from "@/lib/time";

const bodySchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1).max(2000),
});

const HOURLY_LIMIT = 40;
const HISTORY = 20;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user?.patient) return NextResponse.json({ error: "Sign in as a patient first." }, { status: 401 });
  if (!geminiConfigured())
    return NextResponse.json({ error: "The assistant isn't set up yet: GEMINI_API_KEY is missing on the server." }, { status: 503 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
  const patientId = user.patient.id;

  const recent = await db.aiMessage.count({
    where: { role: "USER", conversation: { patientId }, createdAt: { gt: new Date(Date.now() - 3_600_000) } },
  });
  if (recent >= HOURLY_LIMIT)
    return NextResponse.json({ error: "You've sent a lot of messages this hour. Try again a little later." }, { status: 429 });

  let conversationId = parsed.data.conversationId;
  if (conversationId) {
    const owned = await db.aiConversation.findFirst({ where: { id: conversationId, patientId }, select: { id: true } });
    if (!owned) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  } else {
    const title = parsed.data.message.replace(/\s+/g, " ").slice(0, 70);
    conversationId = (await db.aiConversation.create({ data: { patientId, title }, select: { id: true } })).id;
  }

  const question = await db.aiMessage.create({
    data: { conversationId, role: "USER", content: parsed.data.message },
    select: { id: true },
  });
  const history = (
    await db.aiMessage.findMany({
      where: { conversationId },
      orderBy: { createdAt: "desc" },
      take: HISTORY,
      select: { role: true, content: true },
    })
  )
    .reverse()
    .map((m) => ({ role: m.role === "USER" ? ("user" as const) : ("model" as const), text: m.content }));

  const patient = await db.patient.findUniqueOrThrow({ where: { id: patientId } });
  const context = {
    age: ageFrom(patient.dateOfBirth),
    gender: patient.gender,
    conditions: patient.conditions,
    allergies: patient.allergies,
  };

  let upstream: Awaited<ReturnType<typeof streamAssistantReply>>;
  try {
    upstream = await streamAssistantReply(history, context);
  } catch (err) {
    reportProblem("The health assistant couldn't answer", err);
    // The chat puts the question back in the box, so keeping it here would
    // duplicate it on retry, and leave an unanswered conversation in the list.
    if (parsed.data.conversationId) await db.aiMessage.delete({ where: { id: question.id } });
    else await db.aiConversation.delete({ where: { id: conversationId } });
    return NextResponse.json({ error: "The assistant couldn't answer just now. Try again in a moment." }, { status: 502 });
  }

  const id = conversationId;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      try {
        for await (const text of upstream) {
          full += text;
          controller.enqueue(encoder.encode(text));
        }
      } catch (err) {
        reportProblem("A health assistant reply was cut off", err);
        const note = "\n\n_(The reply was cut off. Ask again to continue.)_";
        full += note;
        controller.enqueue(encoder.encode(note));
      } finally {
        await db.aiMessage.create({ data: { conversationId: id, role: "MODEL", content: full } });
        await db.aiConversation.update({ where: { id }, data: { updatedAt: new Date() } });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Conversation-Id": id },
  });
}
