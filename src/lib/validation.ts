import { z } from "zod";
import { normalizeCity } from "./cities";
import { BLOOD_GROUPS, MEDICAL_COUNCILS, SPECIALIZATIONS } from "./constants";

const name = z.string().trim().min(2, "Enter your full name").max(100);
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(120);
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a phone number with 7 to 15 digits");
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

const passwordPair = { password, confirmPassword: z.string() };
const passwordsMatch = <T extends { password: string; confirmPassword: string }>(d: T) => d.password === d.confirmPassword;
const mismatch = { message: "Passwords don't match", path: ["confirmPassword"] };

// Unchecked checkboxes aren't sent at all, so "missing" means "not agreed".
const agreed = (message: string) => z.literal("on", { message });
const acceptTerms = agreed("Agree to the terms and privacy policy to continue");

export const registrationSchema = z.object({
  licenseNumber: z.string().trim().min(4, "Enter your registration number").max(50),
  registrationCouncil: z.enum(MEDICAL_COUNCILS, { message: "Choose the council you're registered with" }),
  registrationYear: z.coerce
    .number({ message: "Enter the year" })
    .int("Enter the year")
    .min(1950, "Enter the year you registered")
    .refine((y) => y <= new Date().getFullYear(), "That year is in the future"),
});

/** Where patients go for the visit. Shown in search and on their appointments. */
const clinicFields = {
  clinicName: z.string().trim().min(2, "Enter the clinic or hospital's name").max(120),
  clinicAddress: z.string().trim().min(5, "Enter the street and area").max(200),
  city: z.string().trim().min(2, "Enter the city or town").max(60).transform(normalizeCity),
};

export const forgotPasswordSchema = z.object({ email });

export const changeEmailSchema = z.object({ newEmail: email, currentPassword: z.string().min(1, "Enter your password") });

export const resetPasswordSchema = z
  .object({ token: z.string().min(1, "This link is incomplete. Ask for a new one."), ...passwordPair })
  .refine(passwordsMatch, mismatch);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

const dob = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth")
  .refine((v) => {
    const d = new Date(v);
    return d < new Date() && d > new Date("1900-01-01");
  }, "Enter a real date of birth");

/** Under the DPDP Act, children's data needs verified parental consent, which MedXpert doesn't support yet. */
const adultDob = dob.refine((v) => {
  const d = new Date(v); // "YYYY-MM-DD" parses as UTC midnight
  return Date.UTC(d.getUTCFullYear() + 18, d.getUTCMonth(), d.getUTCDate()) <= Date.now();
}, "You must be 18 or older to create an account");

export const patientSignupSchema = z
  .object({
    name,
    email,
    phone,
    dateOfBirth: adultDob,
    gender: z.enum(["MALE", "FEMALE", "OTHER"], { message: "Choose an option" }),
    ...passwordPair,
    acceptTerms,
    healthConsent: agreed("MedXpert can't store your health information without this"),
  })
  .refine(passwordsMatch, mismatch);

export const doctorSignupSchema = z
  .object({
    name,
    email,
    phone,
    specialization: z.enum(SPECIALIZATIONS, { message: "Choose a specialization" }),
    ...registrationSchema.shape,
    ...clinicFields,
    experienceYears: z.coerce.number({ message: "Enter a number" }).int().min(0).max(70),
    ...passwordPair,
    acceptTerms,
  })
  .refine(passwordsMatch, mismatch);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

export const patientProfileSchema = z.object({
  name,
  phone,
  dateOfBirth: dob,
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  bloodGroup: z.union([z.enum(BLOOD_GROUPS), z.literal("")]).transform((v) => v || null),
  allergies: optionalText(500),
  conditions: optionalText(500),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:00");
const optionalHhmm = z
  .string()
  .default("")
  .transform((v) => v || null)
  .pipe(hhmm.nullable());

export const doctorProfileSchema = z
  .object({
    name,
    phone,
    specialization: z.enum(SPECIALIZATIONS),
    experienceYears: z.coerce.number().int().min(0).max(70),
    bio: optionalText(800),
    ...clinicFields,
    consultationFee: z
      .string()
      .trim()
      .transform((v) => (v === "" ? null : Number(v)))
      .pipe(z.number().int().min(0).max(1_000_000).nullable()),
    workDays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Pick at least one day"),
    workStart: hhmm,
    workEnd: hhmm,
    breakStart: optionalHhmm,
    breakEnd: optionalHhmm,
    slotMinutes: z.coerce.number().refine((n) => [15, 20, 30, 45, 60].includes(n), "Choose a slot length"),
    acceptingNew: z.boolean(),
  })
  .refine((d) => d.workStart < d.workEnd, { message: "End time must be after start time", path: ["workEnd"] })
  .refine((d) => !d.breakEnd || d.breakStart, { message: "Add when the break starts, or clear both", path: ["breakStart"] })
  .refine((d) => !d.breakStart || d.breakEnd, { message: "Add when the break ends, or clear both", path: ["breakEnd"] })
  .refine((d) => !d.breakStart || !d.breakEnd || d.breakStart < d.breakEnd, {
    message: "The break must end after it starts",
    path: ["breakEnd"],
  })
  .refine((d) => !d.breakStart || !d.breakEnd || (d.workStart < d.breakStart && d.breakEnd < d.workEnd), {
    message: "The break must be inside your working hours",
    path: ["breakStart"],
  });

export const bookingSchema = z.object({
  doctorId: z.string().min(1),
  startsAt: z.string().datetime({ offset: true }),
  reason: optionalText(500),
});

export const prescriptionItemSchema = z
  .object({
    medication: z.string().trim().min(2, "Enter the medicine").max(120),
    strength: optionalText(40),
    morning: z.coerce.number().int().min(0).max(4),
    afternoon: z.coerce.number().int().min(0).max(4),
    night: z.coerce.number().int().min(0).max(4),
    timing: z.enum(["BEFORE_FOOD", "AFTER_FOOD", "ANY"]),
    durationDays: z.coerce.number().int().min(1, "At least 1 day").max(365),
    instructions: optionalText(200),
  })
  .refine((i) => i.morning + i.afternoon + i.night > 0, { message: "Set at least one dose", path: ["morning"] });

export const prescriptionSchema = z.object({
  patientId: z.string().min(1),
  appointmentId: z.string().optional().transform((v) => v || null),
  diagnosis: optionalText(300),
  advice: optionalText(1000),
  items: z.array(prescriptionItemSchema).min(1, "Add at least one medicine").max(15),
});

/** First error message per field, for showing under inputs. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const rejectDoctorSchema = z.object({
  doctorId: z.string().min(1),
  note: z.string().trim().min(10, "Tell the doctor what to fix, in a sentence or two").max(500),
});
