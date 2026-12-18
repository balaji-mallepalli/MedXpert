export const SPECIALIZATIONS = [
  "General Medicine",
  "Cardiology",
  "Dermatology",
  "ENT",
  "Gastroenterology",
  "Gynecology",
  "Neurology",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Pulmonology",
] as const;

export const RECORD_TYPES = {
  LAB_REPORT: "Lab report",
  IMAGING: "Scan or X-ray",
  PRESCRIPTION: "Prescription",
  DISCHARGE_SUMMARY: "Discharge summary",
  OTHER: "Other",
} as const;

export const MEAL_TIMING = {
  BEFORE_FOOD: "Before food",
  AFTER_FOOD: "After food",
  ANY: "With or without food",
} as const;

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

/** The disclaimer shown wherever AI output appears. */
export const AI_DISCLAIMER =
  "This is general health information, not a diagnosis. A doctor who examines you can tell you what's actually going on.";
