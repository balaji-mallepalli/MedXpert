-- Changing the sign-in email: the link goes to the new address
ALTER TYPE "TokenPurpose" ADD VALUE 'CHANGE_EMAIL';
ALTER TABLE "EmailToken" ADD COLUMN "newEmail" TEXT;

-- Doctors who delete their account stay on their patients' past visits
ALTER TABLE "Doctor" ADD COLUMN "closedAt" TIMESTAMP(3);

-- One open account per registration number, so a doctor who left can sign up again.
-- Written by hand: the Prisma schema doesn't show this index.
DROP INDEX "Doctor_licenseNumber_key";
CREATE UNIQUE INDEX "Doctor_licenseNumber_open_key" ON "Doctor"("licenseNumber") WHERE "closedAt" IS NULL;
