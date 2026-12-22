/**
 * Creates an admin account, who reviews doctor sign-ups. Admins can't see patient data.
 *
 *   $env:ADMIN_PASSWORD = "a long passphrase"
 *   npx tsx scripts/create-admin.ts you@example.com "Your Name"
 *
 * Uses DATABASE_URL from .env, so point it at production on purpose when you mean to.
 * The password comes from an environment variable so it never appears in shell history
 * as an argument; clear it afterwards with: Remove-Item Env:ADMIN_PASSWORD
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const [email, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(" ").trim();
const password = process.env.ADMIN_PASSWORD ?? "";

if (!email || !name) {
  console.error('Usage: npx tsx scripts/create-admin.ts <email> "<full name>"  (password in ADMIN_PASSWORD)');
  process.exit(1);
}
if (password.length < 12) {
  console.error("Set ADMIN_PASSWORD to at least 12 characters first.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }) });

async function main() {
  const existing = await db.user.findUnique({ where: { email: email.toLowerCase() }, select: { role: true } });
  if (existing) {
    console.error(`An account with ${email} already exists (${existing.role}). Use another email for the admin.`);
    process.exit(1);
  }
  await db.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      phone: "",
      role: "ADMIN",
      passwordHash: await bcrypt.hash(password, 12),
      consentVersion: "2026-12-18",
      consentedAt: new Date(),
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`Admin ${email} created. Sign in at /login.`);
}

main().finally(() => db.$disconnect());
