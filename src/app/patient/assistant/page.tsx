import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteConversation } from "@/app/actions/patient";
import { ConfirmButton } from "@/components/form";
import { Plus } from "@/components/icons";
import { PageHeader, Skeleton } from "@/components/medical";
import { requirePatient } from "@/lib/auth";
import { AI_DISCLAIMER } from "@/lib/constants";
import { db } from "@/lib/db";
import { geminiConfigured } from "@/lib/gemini";
import { fmt } from "@/lib/time";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Health assistant" };

export default function AssistantPage({ searchParams }: PageProps<"/patient/assistant">) {
  return (
    <>
      <PageHeader title="Health assistant" description={AI_DISCLAIMER} />
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <Assistant searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Assistant({ searchParams }: { searchParams: PageProps<"/patient/assistant">["searchParams"] }) {
  const me = await requirePatient();
  const { c } = await searchParams;
  const conversations = await db.aiConversation.findMany({
    where: { patientId: me.patientId },
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: { id: true, title: true, updatedAt: true },
  });
  const current = typeof c === "string" ? conversations.find((x) => x.id === c) : undefined;
  const messages = current
    ? await db.aiMessage.findMany({
        where: { conversationId: current.id },
        orderBy: { createdAt: "asc" },
        select: { id: true, role: true, content: true },
      })
    : [];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_16rem]">
      <Chat
        key={current?.id ?? "new"}
        conversationId={current?.id}
        initialMessages={messages.map((m) => ({ id: m.id, role: m.role === "USER" ? "user" : "model", text: m.content }))}
        configured={geminiConfigured()}
        firstName={me.name.split(" ")[0]}
      />
      <aside className="order-first xl:order-none">
        <Link href="/patient/assistant" className="btn btn-outline w-full">
          <Plus size={18} /> New conversation
        </Link>
        {conversations.length > 0 && (
          <nav aria-label="Past conversations" className="mt-5">
            <p className="mb-2 font-bold">Past conversations</p>
            <ul className="space-y-0.5">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <Link
                    href={`/patient/assistant?c=${conv.id}`}
                    aria-current={conv.id === current?.id ? "page" : undefined}
                    className={`block rounded-[var(--radius-control)] px-3 py-2 ${
                      conv.id === current?.id ? "bg-teal-wash text-teal-deep" : "hover:bg-surface"
                    }`}
                  >
                    <span className="line-clamp-1 text-[0.95rem] font-bold">{conv.title}</span>
                    <span className="text-[0.8rem] text-ink-soft">{fmt.day(conv.updatedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {current ? (
              <form action={deleteConversation} className="mt-4">
                <input type="hidden" name="id" value={current.id} />
                <ConfirmButton message="Delete this conversation? This can't be undone." className="btn btn-danger btn-sm w-full">
                  Delete this conversation
                </ConfirmButton>
              </form>
            ) : null}
          </nav>
        )}
      </aside>
    </div>
  );
}
