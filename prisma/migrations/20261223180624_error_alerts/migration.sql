-- CreateTable
CREATE TABLE "ErrorAlert" (
    "key" TEXT NOT NULL,
    "emailedAt" TIMESTAMP(3) NOT NULL,
    "repeats" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ErrorAlert_pkey" PRIMARY KEY ("key")
);
