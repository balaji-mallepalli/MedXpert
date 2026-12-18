import type { SymptomInput, SymptomResult, Urgency } from "./gemini";

export const SYMPTOM_GROUPS = {
  "Whole body": [
    ["Fever", "Temperature above 38 °C (100.4 °F)"],
    ["Fatigue", "Tired even after rest"],
    ["Chills", "Feeling cold and shivering"],
    ["Night sweats", "Soaking sweat during sleep"],
    ["Unexplained weight loss", "Losing weight without trying"],
    ["Loss of appetite", "Not wanting to eat"],
    ["Rash", "New spots, redness or itching on the skin"],
  ],
  "Head and throat": [
    ["Headache", "Pain in the head or face"],
    ["Dizziness", "Lightheaded or unsteady"],
    ["Blurred vision", "Trouble seeing clearly"],
    ["Sore throat", "Pain when swallowing"],
    ["Ear pain", "Pain in or around the ear"],
    ["Blocked or runny nose", "Congestion or discharge"],
    ["Confusion", "Trouble thinking clearly or staying alert"],
  ],
  "Chest and breathing": [
    ["Chest pain", "Pain, pressure or squeezing in the chest"],
    ["Shortness of breath", "Hard to catch your breath"],
    ["Cough", "Dry or with phlegm"],
    ["Racing heartbeat", "Fast, pounding or irregular heartbeat"],
    ["Wheezing", "Whistling sound when breathing"],
  ],
  "Stomach": [
    ["Abdominal pain", "Pain in the stomach area"],
    ["Nausea", "Feeling like you might be sick"],
    ["Vomiting", "Being sick"],
    ["Diarrhoea", "Loose or watery stools"],
    ["Constipation", "Hard or infrequent stools"],
    ["Blood in stool or vomit", "Red or black blood"],
  ],
  "Muscles and joints": [
    ["Joint pain", "Pain in knees, hips, wrists or other joints"],
    ["Back pain", "Pain in the upper or lower back"],
    ["Muscle aches", "Soreness in the muscles"],
    ["Swelling", "Puffy or enlarged area"],
    ["Numbness or tingling", "Pins and needles, loss of feeling"],
    ["Sudden weakness on one side", "Face, arm or leg on one side"],
  ],
} as const satisfies Record<string, readonly (readonly [string, string])[]>;

export const ALL_SYMPTOMS: string[] = Object.values(SYMPTOM_GROUPS).flatMap((g) => g.map(([name]) => name));

export const DURATIONS = {
  hours: "A few hours",
  days: "A few days",
  weeks: "A few weeks",
  months: "Months or longer",
} as const;

export const COMMON_CONDITIONS = ["Diabetes", "High blood pressure", "Heart disease", "Asthma", "Pregnancy"] as const;

/** Combinations that always mean "get help now", whatever the model says. */
function redFlag(input: SymptomInput): string | null {
  const has = (s: string) => input.symptoms.includes(s);
  if (has("Sudden weakness on one side") || (has("Confusion") && has("Headache")))
    return "Sudden one-sided weakness, confusion or a severe headache can be signs of a stroke.";
  if (has("Chest pain") && (has("Shortness of breath") || has("Racing heartbeat") || input.severity >= 7))
    return "Chest pain with breathlessness or a racing heart needs checking right away.";
  if (has("Blood in stool or vomit")) return "Blood in vomit or stool needs prompt medical attention.";
  if (has("Shortness of breath") && input.severity >= 8) return "Severe breathlessness needs emergency care.";
  return null;
}

/** Applies the red-flag floor to a model result. */
export function applySafetyFloor(input: SymptomInput, result: SymptomResult): SymptomResult {
  const flag = redFlag(input);
  if (!flag || result.urgency === "emergency") return result;
  return { ...result, urgency: "emergency", summary: `${flag} ${result.summary}` };
}

/** Used when Gemini isn't configured or fails: conservative, rule-based guidance. */
export function ruleBasedResult(input: SymptomInput): SymptomResult {
  const flag = redFlag(input);
  let urgency: Urgency = "self_care";
  if (flag) urgency = "emergency";
  else if (input.severity >= 7 || input.symptoms.includes("Chest pain")) urgency = "urgent";
  else if (input.severity >= 4 || input.duration === "weeks" || input.duration === "months" || input.conditions.length)
    urgency = "routine";

  const has = (s: string) => input.symptoms.includes(s);
  const specialization: SymptomResult["specialization"] =
    has("Chest pain") || has("Racing heartbeat") ? "Cardiology"
    : has("Rash") ? "Dermatology"
    : has("Ear pain") || has("Sore throat") ? "ENT"
    : has("Abdominal pain") || has("Diarrhoea") || has("Vomiting") ? "Gastroenterology"
    : has("Joint pain") || has("Back pain") ? "Orthopedics"
    : has("Wheezing") || has("Cough") ? "Pulmonology"
    : "General Medicine";

  return {
    urgency,
    summary:
      flag ??
      (urgency === "self_care"
        ? "Your symptoms sound mild. Rest, keep an eye on them, and book a visit if they don't settle."
        : "Based on how long this has lasted and how severe it feels, a doctor should take a look."),
    possibleCauses: [],
    selfCare: urgency === "emergency" ? [] : ["Rest and drink plenty of fluids.", "Note when symptoms start and what makes them better or worse."],
    seekCareIf: ["Symptoms get suddenly worse.", "You develop a high fever, trouble breathing or chest pain."],
    specialization,
  };
}

export const URGENCY_COPY: Record<Urgency, { title: string; action: string }> = {
  emergency: { title: "Get emergency help now", action: "Call your local emergency number or go to the nearest emergency department." },
  urgent: { title: "See a doctor within 24 hours", action: "Book the earliest slot available, or visit urgent care." },
  routine: { title: "Book a regular appointment", action: "A doctor should check this, but it isn't urgent." },
  self_care: { title: "You can likely manage this at home", action: "Keep an eye on it and book a visit if it doesn't improve." },
};
