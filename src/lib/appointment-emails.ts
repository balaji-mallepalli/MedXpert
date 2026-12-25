import "server-only";
import { reportProblem } from "./alerts";
import { db } from "./db";
import { clinicLine } from "./doctor-search";
import { appUrl, layout, sendEmail, type Message } from "./email";
import { fmt } from "./time";

/*
 * None of these mention the reason for the visit or the doctor's specialty:
 * inboxes get shared, and either can give away a health problem.
 */

export type Visit = {
  startsAt: Date;
  patient: { user: { name: string; email: string } };
  doctor: {
    id: string;
    clinicName: string | null;
    clinicAddress: string | null;
    city: string | null;
    user: { name: string; email: string };
  };
};

export const VISIT_SELECT = {
  startsAt: true,
  patient: { select: { user: { select: { name: true, email: true } } } },
  doctor: {
    select: {
      id: true,
      clinicName: true,
      clinicAddress: true,
      city: true,
      user: { select: { name: true, email: true } },
    },
  },
} as const;

const when = (d: Date) => `${fmt.long(d)} at ${fmt.time(d)}`;
const short = (d: Date) => `${fmt.day(d)}, ${fmt.time(d)}`;

/** What the patient needs to turn up: when, who and where. */
function forPatient(v: Visit): [string, string][] {
  const place = clinicLine(v.doctor);
  return [
    ["When", when(v.startsAt)],
    ["Doctor", `Dr. ${v.doctor.user.name}`],
    ...(place ? [["Where", place] as [string, string]] : []),
  ];
}

export function bookedForPatient(v: Visit): Message {
  return {
    subject: `Booked: Dr. ${v.doctor.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: v.patient.user.name,
      intro: "Your appointment is booked.",
      details: forPatient(v),
      button: { label: "See my appointments", url: `${appUrl()}/patient/appointments` },
      note: "Can't make it? Cancel from your appointments so someone else can have the time.",
    }),
  };
}

export function bookedForDoctor(v: Visit): Message {
  return {
    subject: `New booking: ${v.patient.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: `Dr. ${v.doctor.user.name}`,
      intro: "A patient booked a visit with you.",
      details: [
        ["When", when(v.startsAt)],
        ["Patient", v.patient.user.name],
      ],
      button: { label: "See my appointments", url: `${appUrl()}/doctor/appointments` },
      note: "Sign in to see why they're coming and their records.",
    }),
  };
}

export function cancelledForPatient(v: Visit): Message {
  return {
    subject: `Cancelled: Dr. ${v.doctor.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: v.patient.user.name,
      intro: "Your doctor had to cancel this appointment, so please don't travel for it.",
      details: forPatient(v),
      button: { label: "Book another time", url: `${appUrl()}/patient/appointments/book?doctor=${v.doctor.id}` },
      note: "If you feel worse or can't wait, see another doctor. In an emergency, call 112.",
    }),
  };
}

/** The doctor deleted their account, so there's no other time to offer with them. */
export function doctorLeftForPatient(v: Visit): Message {
  return {
    subject: `Cancelled: Dr. ${v.doctor.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: v.patient.user.name,
      intro: "Your doctor has left MedXpert, so this appointment is cancelled. Please don't travel for it.",
      details: forPatient(v),
      button: { label: "Find another doctor", url: `${appUrl()}/patient/appointments/book` },
      note: "Your past visits, prescriptions and reports are still in your account. In an emergency, call 112.",
    }),
  };
}

export function cancelledForDoctor(v: Visit): Message {
  return {
    subject: `Cancelled: ${v.patient.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: `Dr. ${v.doctor.user.name}`,
      intro: "A patient cancelled their visit. The time is open for other patients again.",
      details: [
        ["When", when(v.startsAt)],
        ["Patient", v.patient.user.name],
      ],
      button: { label: "See my appointments", url: `${appUrl()}/doctor/appointments` },
      note: "You don't need to do anything.",
    }),
  };
}

export function reminderForPatient(v: Visit): Message {
  return {
    subject: `Reminder: Dr. ${v.doctor.user.name}, ${short(v.startsAt)}`,
    ...layout({
      name: v.patient.user.name,
      intro: "This is a reminder of your upcoming appointment.",
      details: forPatient(v),
      button: { label: "See my appointments", url: `${appUrl()}/patient/appointments` },
      note: "Bring any recent reports and the medicines you take. Can't make it? Please cancel so someone else can have the time.",
    }),
  };
}

/** Sends each email on its own, so one bad address doesn't stop the other. */
async function deliver(emails: [to: string, message: Message][]) {
  const results = await Promise.allSettled(emails.map(([to, message]) => sendEmail(to, message)));
  for (const r of results) if (r.status === "rejected") reportProblem("An appointment email failed", r.reason);
}

const findVisit = (id: string) => db.appointment.findUnique({ where: { id }, select: VISIT_SELECT });

export async function emailBooked(appointmentId: string) {
  const v = await findVisit(appointmentId);
  if (v)
    await deliver([
      [v.patient.user.email, bookedForPatient(v)],
      [v.doctor.user.email, bookedForDoctor(v)],
    ]);
}

/** Tells whoever didn't cancel. */
export async function emailCancelled(appointmentId: string, by: "PATIENT" | "DOCTOR") {
  const v = await findVisit(appointmentId);
  if (v) await emailVisitCancelled(v, by);
}

/** For visits already read, such as those of an account that's being deleted. */
export async function emailVisitCancelled(v: Visit, by: "PATIENT" | "DOCTOR") {
  await deliver([
    by === "PATIENT" ? [v.doctor.user.email, cancelledForDoctor(v)] : [v.patient.user.email, cancelledForPatient(v)],
  ]);
}

/** There can be many, so a few go at a time: enough to finish quickly without the mail service refusing. */
export async function emailDoctorLeft(visits: Visit[]) {
  for (let i = 0; i < visits.length; i += 5)
    await deliver(visits.slice(i, i + 5).map((v) => [v.patient.user.email, doctorLeftForPatient(v)]));
}
