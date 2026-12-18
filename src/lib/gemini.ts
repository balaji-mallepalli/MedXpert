import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { SPECIALIZATIONS } from "./constants";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

export function geminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function client() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
  return new GoogleGenAI({ apiKey });
}

export type PatientContext = { age: number; gender: string; conditions?: string | null; allergies?: string | null };

function contextLine(p: PatientContext) {
  const parts = [`${p.age}-year-old ${p.gender.toLowerCase()}`];
  if (p.conditions) parts.push(`known conditions: ${p.conditions}`);
  if (p.allergies) parts.push(`allergies: ${p.allergies}`);
  return parts.join("; ");
}

const ASSISTANT_RULES = `You are the MedXpert health assistant, talking with a patient of the MedXpert clinic.

- Give clear, practical general health information in plain language. Keep answers short: a few sentences or a brief list.
- You cannot diagnose or prescribe. You may mention common over-the-counter options with standard adult dosing guidance from the packaging, and say when they're unsuitable (allergies, pregnancy, children, other conditions).
- If anything suggests an emergency (chest pain, trouble breathing, stroke signs, severe bleeding, suicidal thoughts, severe allergic reaction, a seizure, sudden severe pain), say first and plainly to call emergency services now.
- When symptoms need a doctor, say which kind of specialist fits and that they can book one in MedXpert under Appointments.
- Don't claim certainty you don't have. Don't invent facts about the patient.
- Use Markdown sparingly: short paragraphs, simple bullet lists, bold only for warnings.`;

export async function streamAssistantReply(
  history: { role: "user" | "model"; text: string }[],
  patient: PatientContext,
) {
  return client().models.generateContentStream({
    model: GEMINI_MODEL,
    contents: history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    config: {
      systemInstruction: `${ASSISTANT_RULES}\n\nAbout this patient: ${contextLine(patient)}.`,
      temperature: 0.4,
      maxOutputTokens: 1200,
    },
  });
}

export const URGENCY = ["emergency", "urgent", "routine", "self_care"] as const;
export type Urgency = (typeof URGENCY)[number];

export const symptomResultSchema = z.object({
  urgency: z.enum(URGENCY),
  summary: z.string(),
  possibleCauses: z
    .array(
      z.object({
        name: z.string(),
        likelihood: z.enum(["more likely", "possible", "less likely"]),
        explanation: z.string(),
      }),
    )
    .max(5),
  selfCare: z.array(z.string()).max(6),
  seekCareIf: z.array(z.string()).max(6),
  specialization: z.enum(SPECIALIZATIONS),
});
export type SymptomResult = z.infer<typeof symptomResultSchema>;

export type SymptomInput = {
  symptoms: string[];
  details: string;
  duration: string;
  severity: number;
  conditions: string[];
};

export async function analyzeSymptomsWithGemini(input: SymptomInput, patient: PatientContext) {
  const response = await client().models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: [
              `Patient: ${contextLine(patient)}.`,
              `Symptoms: ${input.symptoms.join(", ")}.`,
              input.details ? `In their words: ${input.details}` : "",
              `Duration: ${input.duration}. Severity: ${input.severity}/10.`,
              input.conditions.length ? `Existing conditions: ${input.conditions.join(", ")}.` : "",
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      },
    ],
    config: {
      systemInstruction: `You triage symptoms for a clinic's patients. Be careful and conservative: when in doubt, choose the more urgent level.
urgency: "emergency" = call emergency services now; "urgent" = see a doctor within 24 hours; "routine" = book a regular appointment; "self_care" = manageable at home with monitoring.
possibleCauses: up to 4 common, plausible explanations in plain language, most likely first. Never state a diagnosis as fact.
selfCare: concrete things the patient can do now. seekCareIf: warning signs that should change their plan.
specialization: the single best-fitting specialist from the allowed list.
Write for a layperson, short sentences, no jargon.`,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(symptomResultSchema),
    },
  });
  return symptomResultSchema.parse(JSON.parse(response.text ?? ""));
}
