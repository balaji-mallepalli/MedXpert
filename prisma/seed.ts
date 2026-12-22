/**
 * Demo data for local development: five doctors, one patient with a past
 * visit (with a prescription) and an upcoming one.
 *
 * Every demo account uses the password below. Sign in with:
 *   patient: priya.demo@medxpert.test
 *   doctors: ananya.demo@medxpert.test, rohan.demo@medxpert.test, ... (already verified)
 *   admin:   admin.demo@medxpert.test (reviews doctor sign-ups)
 *
 * Refuses to run against a non-local database unless SEED_ALLOW_REMOTE=1.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const DEMO_PASSWORD = "Demo-pass-2026";

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url) && process.env.SEED_ALLOW_REMOTE !== "1") {
  console.error("Refusing to seed a non-local database. Set SEED_ALLOW_REMOTE=1 to override.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
// Demo accounts count as having agreed to the terms and confirmed their email.
const CONSENT = { consentVersion: "2026-12-18", consentedAt: new Date(), emailVerifiedAt: new Date() };

const DOCTORS = [
  { name: "Ananya Rao", email: "ananya.demo@medxpert.test", specialization: "General Medicine", years: 12, fee: 500,
    clinicName: "Lotus Family Clinic", clinicAddress: "Road No. 12, Banjara Hills", city: "Hyderabad",
    bio: "Family physician. Fevers, infections, diabetes and blood pressure follow-ups." },
  { name: "Rohan Mehta", email: "rohan.demo@medxpert.test", specialization: "Cardiology", years: 18, fee: 1200,
    clinicName: "Deccan Heart Centre", clinicAddress: "Raj Bhavan Road, Somajiguda", city: "Hyderabad",
    bio: "Heart rhythm problems, chest pain evaluation and cholesterol management." },
  { name: "Sara Thomas", email: "sara.demo@medxpert.test", specialization: "Dermatology", years: 8, fee: 800,
    clinicName: "Clear Skin Clinic", clinicAddress: "100 Feet Road, Indiranagar", city: "Bengaluru",
    bio: "Acne, eczema, rashes and hair loss, for adults and children." },
  { name: "Vikram Iyer", email: "vikram.demo@medxpert.test", specialization: "Orthopedics", years: 15, fee: 900,
    clinicName: "Marina Bone and Joint", clinicAddress: "TTK Road, Alwarpet", city: "Chennai",
    bio: "Joint and back pain, sports injuries and fracture follow-ups." },
  { name: "Meera Nair", email: "meera.demo@medxpert.test", specialization: "Pediatrics", years: 10, fee: 600,
    clinicName: "Little Steps Children's Clinic", clinicAddress: "Panampilly Nagar", city: "Kochi",
    bio: "Child health from newborns to teens, vaccinations and growth checks." },
];

function atClinicTime(daysFromNow: number, hour: number, minute = 0) {
  // Good enough for demo data: whole hours in the server's local time.
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function nextWeekday(from: number) {
  for (let i = from; i < from + 7; i++) {
    const day = atClinicTime(i, 10).getDay();
    if (day >= 1 && day <= 5) return i;
  }
  return from;
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const doctors = [];
  const admin = await db.user.upsert({
    where: { email: "admin.demo@medxpert.test" },
    update: {},
    create: { email: "admin.demo@medxpert.test", name: "Demo Admin", phone: "+91 98000 99999", role: "ADMIN", passwordHash, ...CONSENT },
  });

  for (const [i, d] of DOCTORS.entries()) {
    const user = await db.user.upsert({
      where: { email: d.email },
      update: {},
      create: {
        email: d.email,
        name: d.name,
        phone: `+91 98000 0000${i}`,
        role: "DOCTOR",
        passwordHash,
        ...CONSENT,
        doctor: {
          create: {
            specialization: d.specialization,
            licenseNumber: `DEMO-${1000 + i}`,
            registrationCouncil: "National Medical Commission",
            registrationYear: 2026 - d.years,
            verification: "APPROVED",
            reviewedAt: new Date(),
            reviewedById: admin.id,
            experienceYears: d.years,
            consultationFee: d.fee,
            bio: d.bio,
            clinicName: d.clinicName,
            clinicAddress: d.clinicAddress,
            city: d.city,
          },
        },
      },
      include: { doctor: true },
    });
    // Demo doctors created before clinics existed get one too.
    if (!user.doctor!.city)
      await db.doctor.update({
        where: { id: user.doctor!.id },
        data: { clinicName: d.clinicName, clinicAddress: d.clinicAddress, city: d.city },
      });
    doctors.push(user.doctor!);
  }
  // Demo doctors are always verified, including ones created before verification existed.
  await db.doctor.updateMany({
    where: { licenseNumber: { startsWith: "DEMO-" }, verification: { not: "APPROVED" } },
    data: { verification: "APPROVED", registrationCouncil: "National Medical Commission", reviewedAt: new Date(), reviewedById: admin.id },
  });

  const priya = await db.user.upsert({
    where: { email: "priya.demo@medxpert.test" },
    update: { ...CONSENT, healthDataConsentAt: new Date() },
    create: {
      email: "priya.demo@medxpert.test",
      name: "Priya Sharma",
      phone: "+91 98111 22233",
      role: "PATIENT",
      passwordHash,
      ...CONSENT,
      healthDataConsentAt: new Date(),
      patient: {
        create: {
          dateOfBirth: new Date("1992-06-14T00:00:00Z"),
          gender: "FEMALE",
          bloodGroup: "B+",
          allergies: "Penicillin",
          conditions: "Mild asthma",
        },
      },
    },
    include: { patient: true },
  });
  const patientId = priya.patient!.id;

  if ((await db.appointment.count({ where: { patientId } })) === 0) {
    const gp = doctors[0];
    const pastStart = atClinicTime(-3, 10);
    const past = await db.appointment.create({
      data: {
        patientId,
        doctorId: gp.id,
        startsAt: pastStart,
        endsAt: new Date(pastStart.getTime() + 30 * 60_000),
        status: "COMPLETED",
        reason: "Sore throat and fever for three days",
        doctorNotes: "Viral pharyngitis. Fluids and rest. Return if fever lasts beyond 5 days.",
      },
    });
    const start = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");
    start.setUTCDate(start.getUTCDate() - 3);
    await db.prescription.create({
      data: {
        patientId,
        doctorId: gp.id,
        appointmentId: past.id,
        diagnosis: "Viral throat infection",
        advice: "Warm salt-water gargles three times a day. Drink plenty of fluids.",
        startDate: start,
        endDate: new Date(start.getTime() + 6 * 86_400_000),
        items: {
          create: [
            { medication: "Paracetamol", strength: "650 mg", morning: 1, afternoon: 1, night: 1, timing: "AFTER_FOOD", durationDays: 5, instructions: "Only if temperature is above 38 °C", position: 0 },
            { medication: "Cetirizine", strength: "10 mg", morning: 0, afternoon: 0, night: 1, timing: "ANY", durationDays: 7, position: 1 },
          ],
        },
      },
    });

    const upcomingStart = atClinicTime(nextWeekday(2), 11);
    await db.appointment.create({
      data: {
        patientId,
        doctorId: gp.id,
        startsAt: upcomingStart,
        endsAt: new Date(upcomingStart.getTime() + 30 * 60_000),
        reason: "Follow-up on throat infection",
      },
    });
    const cardioStart = atClinicTime(nextWeekday(5), 15, 30);
    await db.appointment.create({
      data: {
        patientId,
        doctorId: doctors[1].id,
        startsAt: cardioStart,
        endsAt: new Date(cardioStart.getTime() + 30 * 60_000),
        reason: "Occasional racing heartbeat",
      },
    });
  }

  console.log(`Seeded ${doctors.length} doctors and 1 patient. Demo password is in prisma/seed.ts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
