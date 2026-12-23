# MedXpert

A clinic portal for patients and doctors.

**Patients** book a doctor at an open time, cancel visits, see their prescriptions as morning/afternoon/night dose grids, keep lab reports and scans in one place, run a symptom checker that suggests how urgent things are and which specialist to see, and ask a health assistant general questions.

**Doctors** see today's schedule, mark visits completed or no-show, keep visit notes, open a patient's chart (allergies first), write prescriptions, upload reports to a patient's file, and set their working days, hours, daily break, days off and slot length.

## Stack

- Next.js 16 (App Router, Cache Components) with React 19 and TypeScript
- Tailwind CSS v4
- PostgreSQL with Prisma 7 (`@prisma/adapter-pg`)
- Google Gemini (`@google/genai`) for the symptom checker and assistant
- Vercel Blob for uploaded files (local disk in development)
- Sessions stored in the database with httpOnly cookies, and passwords hashed with bcrypt

## Run it locally

Requirements: Node.js 22.15 or newer (you have 24).

```powershell
npm install
copy .env.example .env
npm run db:dev
```

`npm run db:dev` starts a local Postgres in the background (Prisma's `prisma dev`). Run `npx prisma dev ls` to see its connection strings.

1. In `.env`, set:
   - `DATABASE_URL` to the database URL it prints, with `?sslmode=disable`.
   - `SHADOW_DATABASE_URL` to the shadow URL, which is on the next port up.
   - `SESSION_SECRET` to any long random string.
   - `GEMINI_API_KEY` to your Gemini key.
2. Create the tables and add demo data:

```powershell
npm run db:migrate
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

Open http://localhost:3000.

### Demo accounts

The seed creates one patient, `priya.demo@medxpert.test`, five verified doctors (`ananya`, `rohan`, `sara`, `vikram` and `meera`, each `.demo@medxpert.test`), and an admin, `admin.demo@medxpert.test`, who reviews doctor sign-ups at `/admin`. Every demo account uses the password set in `prisma/seed.ts`.

The seed only runs against a localhost database, so demo accounts never reach production.

### Note for this machine

`npm run dev` starts Node with `--use-system-ca`. Without it, calls to Gemini fail with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, because Avast's Web/Mail Shield re-signs encrypted traffic with its own certificate. Vercel doesn't need the flag.

## Environment variables

| Name | What it's for |
| --- | --- |
| `DATABASE_URL` | Postgres connection the app uses. On Neon, the **pooled** string. |
| `DIRECT_DATABASE_URL` | Production only. Neon's **direct** string, used for migrations. |
| `SHADOW_DATABASE_URL` | Local only. Needed by `prisma migrate dev` with `prisma dev`. |
| `SESSION_SECRET` | Signs session tokens. Changing it signs everyone out. |
| `GEMINI_API_KEY` | From https://aistudio.google.com/apikey. Without it the symptom checker falls back to built-in rules and the assistant is turned off. |
| `GEMINI_MODEL` | The preferred model. Defaults to `gemini-3.8-flash`. If it's overloaded, lighter models listed in `src/lib/gemini.ts` answer instead. |
| `CLINIC_TIMEZONE` | The timezone appointment times are in, such as `Asia/Kolkata`. |
| `BLOB_STORE_ID` | Added by Vercel when you connect a Blob store. Locally, leave it out and uploads are saved in `./storage`. |
| `BLOB_READ_WRITE_TOKEN` | Only for older Blob setups that use a token instead. |
| `LEGAL_ENTITY_NAME`, `LEGAL_ENTITY_ADDRESS` | Who runs the service, named in the privacy policy and terms. |
| `SMTP_USER`, `SMTP_PASSWORD` | A Gmail address and its app password, for sending email-confirmation and password-reset links. |
| `RESEND_API_KEY` | The alternative to Gmail once you own a domain. If both are set, Gmail is used. With neither, local development prints emails in the terminal, and production can't send any. |
| `EMAIL_FROM` | Leave empty with Gmail. With Resend, a sender on your verified domain, such as `MedXpert <no-reply@yourdomain.in>`. |
| `ALERT_EMAIL` | Who gets an email when the live site breaks. If empty, `CONTACT_EMAIL` does. Setting it also turns alerts on outside production. |
| `CRON_SECRET` | Production only. A long random string that lets Vercel's daily job call `/api/cron/reminders`. Without it, no reminders are sent. |
| `APP_URL` | The site's address, used in email links. On Vercel it defaults to the production URL. |
| `GRIEVANCE_OFFICER_NAME`, `CONTACT_EMAIL` | Required by India's DPDP Act. Until these are set, `/privacy` and `/terms` show a "not ready to publish" warning. They're read at build time, so redeploy after changing them. |

## Deploy (Vercel + Neon)

1. **Database.** Create a project at https://neon.tech in a region near your users. If it isn't Singapore, change `regions` in `vercel.json` to the [Vercel region](https://vercel.com/docs/regions) nearest the database, or every page will be slow. From the dashboard, copy two connection strings:
   - the pooled one, whose host contains `-pooler`;
   - the direct one, with "Connection pooling" turned off.
2. **Code.** Push the repository to GitHub.
3. **Vercel project.** Import the repository at https://vercel.com/new. The defaults are right: the `build` script runs `prisma generate`, then `prisma migrate deploy`, then `next build`, so each deploy applies new migrations.
4. **Environment variables** (Project, then Settings, then Environment Variables):
   - `DATABASE_URL`: the pooled string
   - `DIRECT_DATABASE_URL`: the direct string
   - `SESSION_SECRET`: a new random value (`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`)
   - `GEMINI_API_KEY`, `GEMINI_MODEL` and `CLINIC_TIMEZONE`
   - `LEGAL_ENTITY_NAME`, `LEGAL_ENTITY_ADDRESS`, `GRIEVANCE_OFFICER_NAME` and `CONTACT_EMAIL`
   - `SMTP_USER` and `SMTP_PASSWORD` (see **Email** below). Without email, new patients can't confirm their address, so they can't book.
   - `CRON_SECRET`: another random value, for the daily reminders
5. **File storage.** In the Vercel project, open Storage, create a Blob store with **private** access, and connect it to the project. That adds `BLOB_STORE_ID`. Then redeploy.
6. **Admin.** Production starts empty. Create the first admin, who approves doctors, from your machine with `DATABASE_URL` in `.env` pointing at Neon's direct string:
   ```powershell
   $env:ADMIN_PASSWORD = "a long passphrase"
   npm run create-admin -- you@example.com "Your Name"
   Remove-Item Env:ADMIN_PASSWORD
   ```
   Then point `.env` back at your local database.
7. **Accounts.** Doctors sign up at `/register/doctor`. They can set their hours straight away, but patients can't find or book them until an admin approves them at `/admin` after checking the Indian Medical Register. Patients sign up at `/register/patient`.
8. **Before real users.** Have a health-tech lawyer review `/privacy` and `/terms` (they're drafts), including how long records must be kept after a patient deletes their account.

### Email

**With Gmail (no domain needed).** Use an account made for MedXpert, not a personal one. Gmail allows roughly 500 emails a day.

1. In the Google Account, open **Security** and turn on 2-Step Verification.
2. Create an app password at https://myaccount.google.com/apppasswords.
3. Set `SMTP_USER` to the Gmail address and `SMTP_PASSWORD` to the app password, and redeploy. Changing the account's password cancels its app passwords, so you'd need a new one.

**With Resend (once you own a domain).** Remove the two `SMTP_` settings, then:

1. Create an account at https://resend.com and an API key with "Sending access". Put it in `RESEND_API_KEY`.
2. In Resend, open **Domains**, add your domain, and add the DNS records it shows at your domain registrar. Wait until it says Verified.
3. Set `EMAIL_FROM` to an address on that domain, such as `MedXpert <no-reply@yourdomain.in>`, and redeploy.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Generate client, apply migrations, build |
| `npm run db:dev` | Start the local Postgres |
| `npm run db:migrate` | Create and apply a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Add demo data (localhost only) |
| `npm run db:studio` | Browse the database |
| `npm test` | Unit tests (slots, symptom safety rules, validation, sign-in limits) |
| `npm run typecheck` / `npm run lint` | Checks |
| `npm run create-admin -- <email> "<name>"` | Create an admin; password from `ADMIN_PASSWORD` |

## How it fits together

- `src/app/patient/*` and `src/app/doctor/*` hold the two portals. `src/proxy.ts` sends signed-out visitors to `/login`, and every page and action also checks the role on the server (`src/lib/auth.ts`).
- Changes go through server actions in `src/app/actions/`. Each one validates its input with zod (`src/lib/validation.ts`).
- Slots come from each doctor's hours, minus their break and days off (`src/lib/time.ts`, `src/lib/slots.ts`). A partial unique index in the first migration stops two bookings of the same doctor at the same time.
- Files are served only through `/api/files/[id]`. That route lets through the patient and doctors who have an appointment with them; everyone else gets a 404.
- The symptom checker (`src/lib/symptoms.ts`) has a rule-based safety floor: red-flag symptoms are always marked as an emergency, whatever the AI says. Neither AI feature gives medicine doses or tells people to change prescriptions (`src/lib/gemini.ts`), and both give up after 30 seconds.
- **Crash alerts.** Server errors nothing caught (`src/instrumentation.ts`), errors the site handles (`reportProblem`) and pages that crash in a signed-in person's browser are emailed by `src/lib/alerts.ts`: at most one every 3 hours per problem and 30 a day. Error messages can hold patient details, so emails only include what `src/lib/error-summary.ts` recognises as safe. Use `reportProblem` instead of `console.error` for new failures, with fixed wording. If email itself is down, alerts can't be sent.
- **Visit counts.** Vercel Web Analytics runs through `src/components/analytics.tsx`, which removes searches, codes and IDs from page addresses first (`src/lib/analytics-address.ts`).
- **Doctor verification.** New doctors start as pending. `src/lib/slots.ts` (`BOOKABLE_DOCTOR`) keeps unapproved doctors out of search and booking. Admins review them at `/admin`; admins can't see patient data.
- **Sign-in limits.** 5 failed attempts per email, or 30 per network address, in 15 minutes locks sign-in for that email or address (`src/lib/rate-limit.ts`). Counts live in Postgres.
- **Email.** Sign-up sends a confirmation link (`src/lib/tokens.ts`, `src/lib/email.ts`). Patients can't book, and admins can't approve a doctor, until the email is confirmed. "Forgot your password?" sends a link that works once, for an hour; using it signs the account out everywhere. Links store only an HMAC of their token, like sessions.
- **Appointment emails.** Bookings and cancellations email the people involved (`src/lib/appointment-emails.ts`). A daily Vercel job (`vercel.json`, in UTC: between 12:00 and 13:00, about 6 pm in India) reminds patients of the next day's visits (`src/lib/reminders.ts`). Emails never include the reason for the visit. Addresses ending in `.test` are printed in the terminal instead of sent.
- **Patients' rights.** Every time a doctor opens a chart or file it's logged (`src/lib/access-log.ts`) and shown on the patient's Records page. Patients can download everything as JSON (`/api/export`) and delete their account from Profile.

## Known limits

- Uploads are capped at 4 MB (Vercel's request size limit for functions). Larger scans would need direct-to-Blob uploads from the browser.
- Patients and doctors can't change their email address yet.
- Doctors can't delete their own accounts yet, and there's no screen for it; it needs a database change for now. An admin can suspend a doctor from `/admin`.
- No messaging between doctors and patients yet.
