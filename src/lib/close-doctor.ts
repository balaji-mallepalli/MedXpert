import "server-only";
import { VISIT_SELECT, type Visit } from "./appointment-emails";
import { db } from "./db";

/**
 * Deletes a doctor's account without touching what belongs to their patients.
 * Visits, prescriptions and reports stay, with the doctor's name, specialty
 * and registration. Contact, clinic and sign-in details go. A doctor who never
 * had a patient is removed completely.
 *
 * Returns the upcoming visits it cancelled, so those patients can be told.
 */
export async function closeDoctorAccount(userId: string, doctorId: string): Promise<Visit[]> {
  return db.$transaction(async (tx) => {
    const now = new Date();
    // Waits for bookings being made right now, and makes later ones see that the account is closed.
    await tx.$queryRaw`SELECT "id" FROM "Doctor" WHERE "id" = ${doctorId} FOR UPDATE`;

    const visits = await tx.appointment.count({ where: { doctorId } });
    const prescriptions = await tx.prescription.count({ where: { doctorId } });
    const reports = await tx.medicalRecord.count({ where: { uploadedById: userId } });
    if (!visits && !prescriptions && !reports) {
      await tx.user.delete({ where: { id: userId } });
      return [];
    }

    const upcoming = { doctorId, status: "SCHEDULED", startsAt: { gt: now } } as const;
    const cancelled = await tx.appointment.findMany({ where: upcoming, orderBy: { startsAt: "asc" }, select: VISIT_SELECT });
    await tx.appointment.updateMany({ where: upcoming, data: { status: "CANCELLED", cancelledAt: now } });
    await tx.timeOff.deleteMany({ where: { doctorId } });
    await tx.doctor.update({
      where: { id: doctorId },
      data: {
        closedAt: now,
        acceptingNew: false,
        bio: null,
        consultationFee: null,
        clinicName: null,
        clinicAddress: null,
        city: null,
      },
    });
    await tx.user.update({
      where: { id: userId },
      data: {
        email: `closed-${userId}@medxpert.invalid`, // frees their address for a new account
        phone: "",
        passwordHash: "closed", // not a valid hash, so no password matches it
        emailVerifiedAt: null,
      },
    });
    await tx.session.deleteMany({ where: { userId } });
    await tx.emailToken.deleteMany({ where: { userId } });
    return cancelled;
  });
}
