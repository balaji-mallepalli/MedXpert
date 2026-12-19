import { describe, expect, it } from "vitest";
import type { SymptomInput, SymptomResult } from "@/lib/gemini";
import { applySafetyFloor, ruleBasedResult } from "@/lib/symptoms";

const input = (over: Partial<SymptomInput>): SymptomInput => ({
  symptoms: [],
  details: "",
  duration: "days",
  severity: 3,
  conditions: [],
  ...over,
});

const modelSaid = (urgency: SymptomResult["urgency"]): SymptomResult => ({
  urgency,
  summary: "Probably muscle strain.",
  possibleCauses: [],
  selfCare: [],
  seekCareIf: [],
  specialization: "General Medicine",
});

describe("safety floor", () => {
  it("overrides the model to emergency for chest pain with breathlessness", () => {
    const r = applySafetyFloor(input({ symptoms: ["Chest pain", "Shortness of breath"] }), modelSaid("routine"));
    expect(r.urgency).toBe("emergency");
    expect(r.summary).toMatch(/chest pain/i);
  });

  it("treats one-sided weakness as a possible stroke", () => {
    const r = applySafetyFloor(input({ symptoms: ["Sudden weakness on one side"] }), modelSaid("self_care"));
    expect(r.urgency).toBe("emergency");
  });

  it("treats severe breathlessness as an emergency", () => {
    expect(applySafetyFloor(input({ symptoms: ["Shortness of breath"], severity: 9 }), modelSaid("urgent")).urgency).toBe(
      "emergency",
    );
  });

  it("leaves the model's answer alone when there's no red flag", () => {
    const r = applySafetyFloor(input({ symptoms: ["Cough"] }), modelSaid("self_care"));
    expect(r).toEqual(modelSaid("self_care"));
  });
});

describe("rule-based fallback", () => {
  it("is never less urgent than the red flags", () => {
    expect(ruleBasedResult(input({ symptoms: ["Blood in stool or vomit"] })).urgency).toBe("emergency");
  });

  it("sends severe pain to a doctor within a day", () => {
    expect(ruleBasedResult(input({ symptoms: ["Back pain"], severity: 8 })).urgency).toBe("urgent");
  });

  it("books a routine visit for long-lasting symptoms", () => {
    expect(ruleBasedResult(input({ symptoms: ["Rash"], duration: "weeks" })).urgency).toBe("routine");
  });

  it("suggests the matching specialist", () => {
    expect(ruleBasedResult(input({ symptoms: ["Rash"] })).specialization).toBe("Dermatology");
    expect(ruleBasedResult(input({ symptoms: ["Wheezing"] })).specialization).toBe("Pulmonology");
  });

  it("gives no medicine doses", () => {
    const r = ruleBasedResult(input({ symptoms: ["Headache"] }));
    expect(JSON.stringify(r)).not.toMatch(/\d+\s?mg|paracetamol|ibuprofen/i);
  });
});
