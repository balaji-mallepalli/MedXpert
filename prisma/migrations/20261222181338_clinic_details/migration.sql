-- AlterTable
ALTER TABLE "Doctor" ADD COLUMN     "city" TEXT,
ADD COLUMN     "clinicAddress" TEXT,
ADD COLUMN     "clinicName" TEXT;

-- CreateIndex
CREATE INDEX "Doctor_city_specialization_idx" ON "Doctor"("city", "specialization");
