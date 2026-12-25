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

/** Where an Indian doctor's registration is held. Admins check it on the Indian Medical Register. */
export const MEDICAL_COUNCILS = [
  "National Medical Commission",
  "Andhra Pradesh Medical Council",
  "Arunachal Pradesh Medical Council",
  "Assam Medical Council",
  "Bihar Medical Council",
  "Chhattisgarh Medical Council",
  "Delhi Medical Council",
  "Goa Medical Council",
  "Gujarat Medical Council",
  "Haryana Medical Council",
  "Himachal Pradesh Medical Council",
  "Jammu and Kashmir Medical Council",
  "Jharkhand Medical Council",
  "Karnataka Medical Council",
  "Madhya Pradesh Medical Council",
  "Maharashtra Medical Council",
  "Manipur Medical Council",
  "Mizoram Medical Council",
  "Nagaland Medical Council",
  "Odisha Council of Medical Registration",
  "Punjab Medical Council",
  "Rajasthan Medical Council",
  "Sikkim Medical Council",
  "Tamil Nadu Medical Council",
  "Telangana State Medical Council",
  "Travancore Cochin Medical Council",
  "Tripura State Medical Council",
  "Uttar Pradesh Medical Council",
  "Uttarakhand Medical Council",
  "West Bengal Medical Council",
] as const;

/** Public search of registered doctors, run by the National Medical Commission */
export const MEDICAL_REGISTER_URL = "https://www.nmc.org.in/information-desk/indian-medical-register/";

/** Bump when the terms or privacy policy change in a way users must agree to again */
export const CONSENT_VERSION = "2026-12-25";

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

/** 1200 → "₹1,200", 150000 → "₹1,50,000" */
export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
