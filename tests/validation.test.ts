import { describe, expect, it } from "vitest";
import {
  doctorProfileSchema,
  doctorSignupSchema,
  fieldErrors,
  patientSignupSchema,
  prescriptionItemSchema,
  rejectDoctorSchema,
  resetPasswordSchema,
} from "@/lib/validation";

const patient = {
  name: "Asha Verma",
  email: "  Asha@Example.com ",
  phone: "+91 98765 43210",
  dateOfBirth: "1990-05-02",
  gender: "FEMALE",
  password: "correct-horse-7",
  confirmPassword: "correct-horse-7",
  acceptTerms: "on",
  healthConsent: "on",
};

const errorsFor = (schema: { safeParse: (v: unknown) => { success: boolean; error?: unknown } }, value: unknown) => {
  const r = schema.safeParse(value);
  return r.success ? {} : fieldErrors(r.error as Parameters<typeof fieldErrors>[0]);
};

describe("patient sign-up", () => {
  it("accepts a valid sign-up and normalises the email", () => {
    const r = patientSignupSchema.safeParse(patient);
    expect(r.success).toBe(true);
    expect(r.data?.email).toBe("asha@example.com");
  });

  it("requires both consents", () => {
    const e = errorsFor(patientSignupSchema, { ...patient, acceptTerms: undefined, healthConsent: undefined });
    expect(e.acceptTerms).toBeDefined();
    expect(e.healthConsent).toBeDefined();
  });

  it("refuses under-18s", () => {
    const year = new Date().getUTCFullYear() - 17;
    expect(errorsFor(patientSignupSchema, { ...patient, dateOfBirth: `${year}-01-01` }).dateOfBirth).toMatch(/18/);
  });

  it("puts a password mismatch on the confirm field", () => {
    expect(errorsFor(patientSignupSchema, { ...patient, confirmPassword: "different-1" }).confirmPassword).toBe(
      "Passwords don't match",
    );
  });

  it("wants a letter and a number in the password", () => {
    const e = errorsFor(patientSignupSchema, { ...patient, password: "abcdefgh", confirmPassword: "abcdefgh" });
    expect(e.password).toMatch(/number/);
  });
});

describe("doctor sign-up", () => {
  const doctor = {
    name: "Kiran Das",
    email: "kiran@example.com",
    phone: "9876543210",
    specialization: "Cardiology",
    licenseNumber: "12345",
    registrationCouncil: "Karnataka Medical Council",
    registrationYear: "2010",
    experienceYears: "14",
    clinicName: "Lotus Clinic",
    clinicAddress: "12 Main Road",
    city: "hyderabad",
    password: "correct-horse-7",
    confirmPassword: "correct-horse-7",
    acceptTerms: "on",
  };

  it("accepts a valid registration", () => {
    const r = doctorSignupSchema.safeParse(doctor);
    expect(r.success).toBe(true);
    expect(r.data?.registrationYear).toBe(2010);
  });

  it("needs a clinic, and stores the city under its usual name", () => {
    const e = errorsFor(doctorSignupSchema, { ...doctor, clinicName: "", clinicAddress: "", city: "" });
    expect(Object.keys(e).sort()).toEqual(["city", "clinicAddress", "clinicName"]);
    expect(doctorSignupSchema.parse({ ...doctor, city: "bangalore" }).city).toBe("Bengaluru");
  });

  it("only accepts known councils", () => {
    expect(errorsFor(doctorSignupSchema, { ...doctor, registrationCouncil: "Mars Medical Council" }).registrationCouncil).toBeDefined();
  });

  it("rejects a registration year in the future", () => {
    const next = String(new Date().getFullYear() + 1);
    expect(errorsFor(doctorSignupSchema, { ...doctor, registrationYear: next }).registrationYear).toMatch(/future/);
  });
});

describe("doctor hours", () => {
  const hours = {
    name: "Kiran Das",
    phone: "9876543210",
    specialization: "Cardiology",
    experienceYears: "14",
    clinicName: "Lotus Clinic",
    clinicAddress: "12 Main Road",
    city: "hyderabad",
    bio: "",
    consultationFee: "",
    workDays: ["1", "2"],
    workStart: "09:00",
    workEnd: "17:00",
    slotMinutes: "30",
    acceptingNew: true,
  };

  it("treats an empty fee as no fee", () => {
    expect(doctorProfileSchema.parse(hours).consultationFee).toBeNull();
  });

  it("needs the day to end after it starts", () => {
    expect(errorsFor(doctorProfileSchema, { ...hours, workEnd: "08:00" }).workEnd).toBe("End time must be after start time");
  });

  it("takes a break only when it's complete and inside the hours", () => {
    const check = (breakStart: string, breakEnd: string) => errorsFor(doctorProfileSchema, { ...hours, workStart: "09:00", workEnd: "17:00", breakStart, breakEnd });
    expect(check("13:00", "14:00")).toEqual({});
    expect(check("", "")).toEqual({});
    expect(check("13:00", "").breakEnd).toBeDefined();
    expect(check("", "14:00").breakStart).toBeDefined();
    expect(check("14:00", "13:00").breakEnd).toBeDefined();
    expect(check("16:30", "17:30").breakStart).toBeDefined();
  });

  it("only allows the offered slot lengths", () => {
    expect(errorsFor(doctorProfileSchema, { ...hours, slotMinutes: "25" }).slotMinutes).toBeDefined();
  });
});

describe("prescriptions", () => {
  const item = { medication: "Amoxicillin", strength: "500 mg", morning: "1", afternoon: "0", night: "1", timing: "AFTER_FOOD", durationDays: "5", instructions: "" };

  it("accepts a 1-0-1 dose", () => {
    expect(prescriptionItemSchema.safeParse(item).success).toBe(true);
  });

  it("needs at least one dose in the day", () => {
    expect(errorsFor(prescriptionItemSchema, { ...item, morning: "0", night: "0" }).morning).toBe("Set at least one dose");
  });
});

describe("doctor review", () => {
  it("needs a real reason to reject", () => {
    expect(errorsFor(rejectDoctorSchema, { doctorId: "d1", note: "no" }).note).toBeDefined();
    expect(rejectDoctorSchema.safeParse({ doctorId: "d1", note: "Registration number not found on the IMR" }).success).toBe(true);
  });
});

describe("password reset", () => {
  it("needs matching, strong passwords and the link's token", () => {
    expect(resetPasswordSchema.safeParse({ token: "t", password: "new-pass-9", confirmPassword: "new-pass-9" }).success).toBe(true);
    expect(errorsFor(resetPasswordSchema, { token: "t", password: "new-pass-9", confirmPassword: "other-9" }).confirmPassword).toBeDefined();
    expect(errorsFor(resetPasswordSchema, { token: "", password: "new-pass-9", confirmPassword: "new-pass-9" }).token).toBeDefined();
  });
});
