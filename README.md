<p align="center">
  <a href="https://medxpert-health.vercel.app">
    <img src="docs/images/banner.webp" alt="MedXpert: your doctor visits, medicines and reports, kept together. The patient overview on a computer and a prescription on a phone.">
  </a>
</p>

<p align="center">
  <a href="https://medxpert-health.vercel.app"><b>Open the live site</b></a>
  &nbsp;&nbsp;&nbsp;
  <a href="#run-it-locally">Run it locally</a>
  &nbsp;&nbsp;&nbsp;
  <a href="docs/deployment.md">Deploy it</a>
  &nbsp;&nbsp;&nbsp;
  <a href="docs/architecture.md">How it's built</a>
</p>

<p align="center">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0a5f5e?style=flat-square&labelColor=14212b&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-0a5f5e?style=flat-square&labelColor=14212b&logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-0a5f5e?style=flat-square&labelColor=14212b&logo=typescript&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Neon-0a5f5e?style=flat-square&labelColor=14212b&logo=postgresql&logoColor=white">
  <img alt="Prisma 7" src="https://img.shields.io/badge/Prisma-7-0a5f5e?style=flat-square&labelColor=14212b&logo=prisma&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-0a5f5e?style=flat-square&labelColor=14212b&logo=tailwindcss&logoColor=white">
</p>

MedXpert is a clinic portal for patients and doctors. Patients book visits, follow their prescriptions and keep their reports in one account. Doctors run their day from a schedule, open a patient's chart with allergies at the top, and write prescriptions patients can follow.

## For patients

<p>
  <img src="docs/images/book-a-doctor.webp" width="49%" alt="Booking page listing doctors with their clinic, fee and working hours, and filters for city and specialty">
  <img src="docs/images/symptom-checker.webp" width="49%" alt="Symptom checker result recommending a regular appointment with a General Medicine doctor">
</p>

- **Book a doctor.** Search by name, clinic, city or specialty, then pick an open time. Cancel from the same place.
- **Know what to take, and when.** Each medicine shows its morning, afternoon and night doses, with food instructions.
- **Keep reports together.** Upload lab results and scans once, and the doctors you book with can open them.
- **Check symptoms.** Find out how urgent something is and which kind of doctor to see.
- **Ask the health assistant.** Get plain answers to general health questions.
- **Get reminders.** Emails confirm bookings and cancellations, and a reminder arrives the day before a visit.

## For doctors

<p>
  <img src="docs/images/doctor-today.webp" width="49%" alt="A doctor's schedule for the day, with each visit's time, patient, reason and status">
  <img src="docs/images/patient-chart.webp" width="49%" alt="A patient's chart with allergies at the top, visit notes, past visits and records">
</p>

- **See the day at a glance.** Today's visits, who is still to come, and why they booked.
- **Open the chart.** Allergies come first, followed by notes, past visits and reports.
- **Write clear prescriptions.** Set doses for each time of day, and the patient sees the same grid.
- **Set your own hours.** Choose working days, visit length, a daily break and days off. Patients can only book the times left.

## Privacy and safety

<img align="right" width="46%" src="docs/images/records.webp" alt="Medical records page with a list of who has opened the patient's records">

- **Patients see who looked.** Every time a doctor opens a chart or file, it's logged and shown to the patient.
- **Doctors are checked first.** Nobody can find or book a doctor until an admin has verified their registration.
- **Records stay private.** Only the patient and doctors they have an appointment with can open a file.
- **Emergencies aren't left to AI.** Red-flag symptoms are always marked as an emergency, whatever the AI says.
- **AI never prescribes.** It doesn't give doses or tell people to change their medicines.
- **Patients own their data.** They can download everything or delete their account themselves.

<br clear="right">

> [!IMPORTANT]
> The symptom checker and assistant give general health information, not a diagnosis. In an emergency, call your local emergency number or go to the nearest emergency department.

## How it's built

```mermaid
flowchart LR
    user["Patients, doctors<br>and admins"] --> app["Next.js app<br>on Vercel"]
    cron["Daily reminder job"] --> app
    app --> db[("PostgreSQL<br>on Neon")]
    app --> blob["Private file storage<br>Vercel Blob"]
    app --> ai["Google Gemini"]
    app --> mail["Email<br>Gmail or Resend"]
```

| Part | Built with |
| --- | --- |
| Interface | Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4 |
| Data | PostgreSQL and Prisma 7, with input checked by zod |
| Sign-in | Sessions in the database, httpOnly cookies and bcrypt password hashes |
| AI | Google Gemini, with built-in rules when it's unavailable |
| Files | Vercel Blob, or a local folder during development |
| Tests | Vitest |

[How MedXpert fits together](docs/architecture.md) explains booking, file access, verification, emails and crash alerts in detail.

## Run it locally

You need Node.js 22.15 or newer. The database runs on your computer, so there's nothing else to install.

**1. Install and start the database**

```powershell
npm install
copy .env.example .env
npm run db:dev
```

**2. Fill in `.env`**

Run `npx prisma dev ls` to see the database address, then set:

| Setting | Value |
| --- | --- |
| `DATABASE_URL` | The database address, ending in `?sslmode=disable` |
| `SHADOW_DATABASE_URL` | The shadow address, which is on the next port up |
| `SESSION_SECRET` | Any long random string |
| `GEMINI_API_KEY` | Optional. A key from [Google AI Studio](https://aistudio.google.com/apikey). Without it, the symptom checker uses built-in rules and the assistant is off. |

**3. Create the tables, add demo data and start**

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000 and sign in with a demo account. The password for all of them is in [`prisma/seed.ts`](prisma/seed.ts).

| Role | Email |
| --- | --- |
| Patient | `priya.demo@medxpert.test` |
| Doctor | `ananya.demo@medxpert.test` |
| Admin | `admin.demo@medxpert.test` |

The demo data only goes into a database on your own computer, so these accounts don't exist on the live site.

<details>
<summary><b>All commands</b></summary>
<br>

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Generate the database client, apply migrations and build |
| `npm test` | Run the unit tests |
| `npm run typecheck` | Check types |
| `npm run lint` | Check code style |
| `npm run db:dev` | Start the local database |
| `npm run db:migrate` | Create and apply a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Add demo data (localhost only) |
| `npm run db:studio` | Browse the database |
| `npm run create-admin -- <email> "<name>"` | Create an admin, with the password from `ADMIN_PASSWORD` |

</details>

<details>
<summary><b>Gemini fails with <code>UNABLE_TO_VERIFY_LEAF_SIGNATURE</code></b></summary>
<br>

Some antivirus programs, such as Avast, re-sign encrypted traffic with their own certificate. `npm run dev` already handles this by starting Node with `--use-system-ca`. If you start Node another way, add that flag. Vercel doesn't need it.

</details>

## Deploy

MedXpert runs on Vercel with a Neon database. The [deployment guide](docs/deployment.md) covers the database, file storage, email, the first admin account and every environment variable.

## Known limits

- Uploads are limited to 4 MB. Large photos are made smaller automatically, but large PDFs are refused.
- Patients and doctors can't change their email address yet.
- Doctors can't delete their own account yet. An admin can suspend one.
- Patients and doctors can't message each other yet.
