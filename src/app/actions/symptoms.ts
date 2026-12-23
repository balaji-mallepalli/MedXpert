"use server";

import { z } from "zod";
import { reportProblem } from "@/lib/alerts";
import { requirePatient } from "@/lib/auth";
import { db } from "@/lib/db";
import { analyzeSymptomsWithGemini, geminiConfigured, type SymptomResult } from "@/lib/gemini";
import { ALL_SYMPTOMS, DURATIONS, applySafetyFloor, ruleBasedResult } from "@/lib/symptoms";
import { ageFrom } from "@/lib/time";

const inputSchema = z.object({
  symptoms: z.array(z.string().refine((s) => ALL_SYMPTOMS.includes(s))).max(20),
  details: z.string().trim().max(1000),
  duration: z.enum(Object.keys(DURATIONS) as [keyof typeof DURATIONS]),
  severity: z.number().int().min(1).max(10),
  conditions: z.array(z.string().max(60)).max(10),
});

export type SymptomResponse =
  | { ok: true; result: SymptomResult; source: "ai" | "rules" }
  | { ok: false; error: string };

export async function analyzeSymptoms(raw: unknown): Promise<SymptomResponse> {
  const me = await requirePatient();
  const parsed = inputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Something in the form isn't valid. Go back and check your answers." };
  const input = parsed.data;
  if (!input.symptoms.length && input.details.length < 3)
    return { ok: false, error: "Choose at least one symptom or describe how you feel." };

  const patient = await db.patient.findUniqueOrThrow({ where: { id: me.patientId } });
  const context = {
    age: ageFrom(patient.dateOfBirth),
    gender: patient.gender,
    conditions: [patient.conditions, ...input.conditions].filter(Boolean).join(", ") || null,
    allergies: patient.allergies,
  };

  let result: SymptomResult;
  let source: "ai" | "rules" = "rules";
  if (geminiConfigured()) {
    try {
      result = applySafetyFloor(input, await analyzeSymptomsWithGemini(input, context));
      source = "ai";
    } catch (err) {
      reportProblem("The symptom checker's AI failed, so basic rules answered", err);
      result = ruleBasedResult(input);
    }
  } else {
    result = ruleBasedResult(input);
  }

  await db.symptomCheck.create({
    data: { patientId: me.patientId, input, result, urgency: result.urgency },
  });
  return { ok: true, result, source };
}
