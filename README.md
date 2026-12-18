# MedXpert

A clinic portal for patients and doctors.

**Patients** book a doctor at an open time, cancel visits, see their prescriptions as morning/afternoon/night dose grids, keep lab reports and scans in one place, run a symptom checker that suggests how urgent things are and which specialist to see, and ask a health assistant general questions.

**Doctors** see today's schedule, mark visits completed or no-show, keep visit notes, open a patient's chart (allergies first), write prescriptions, upload reports to a patient's file, and set their working days, hours and slot length.

The original PHP/MySQL version is kept in `legacy/` for reference. It isn't used by the app.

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

The seed creates one patient, `priya.demo@medxpert.test`, and five doctors (`ananya`, `rohan`, `sara`, `vikram` and `meera`, each `.demo@medxpert.test`). Every demo account uses the password set in `prisma/seed.ts`.

The seed only runs against a localhost database, so demo accounts never reach production.

### Note for this machine

`npm run dev` starts Node with `--use-system-ca`. Without it, calls to Gemini fail with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, because something on this PC (often antivirus HTTPS scanning) re-signs HTTPS traffic with its own certificate. Vercel doesn't need the flag.

## Environment variables

| Name | What it's for |
| --- | --- |
| `DATABASE_URL` | Postgres connection the app uses. On Neon, the **pooled** string. |
| `DIRECT_DATABASE_URL` | Production only. Neon's **direct** string, used for migrations. |
| `SHADOW_DATABASE_URL` | Local only. Needed by `prisma migrate dev` with `prisma dev`. |
| `SESSION_SECRET` | Signs session tokens. Changing it signs everyone out. |
| `GEMINI_API_KEY` | From https://aistudio.google.com/apikey. Without it the symptom checker falls back to built-in rules and the assistant is turned off. |
| `GEMINI_MODEL` | Defaults to `gemini-3.8-flash`. |
| `CLINIC_TIMEZONE` | The timezone appointment times are in, such as `Asia/Kolkata`. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token. If empty, uploads are saved in `./storage`. |

## Deploy (Vercel + Neon)

1. **Database.** Create a project at https://neon.tech in a region near your users. From the dashboard, copy two connection strings:
   - the pooled one, whose host contains `-pooler`;
   - the direct one, with "Connection pooling" turned off.
2. **Code.** Push the repository to GitHub.
3. **Vercel project.** Import the repository at https://vercel.com/new. The defaults are right: the `build` script runs `prisma generate`, then `prisma migrate deploy`, then `next build`, so each deploy applies new migrations.
4. **Environment variables** (Project, then Settings, then Environment Variables):
   - `DATABASE_URL`: the pooled string
   - `DIRECT_DATABASE_URL`: the direct string
   - `SESSION_SECRET`: a new random value (`node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`)
   - `GEMINI_API_KEY`, `GEMINI_MODEL` and `CLINIC_TIMEZONE`
5. **File storage.** In the Vercel project, open Storage, create a Blob store with **private** access, and connect it to the project. That adds `BLOB_READ_WRITE_TOKEN`. Then redeploy.
6. **Accounts.** Production starts empty. Doctors sign up at `/register/doctor` and set their hours; patients sign up at `/register/patient`.

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Generate client, apply migrations, build |
| `npm run db:dev` | Start the local Postgres |
| `npm run db:migrate` | Create and apply a migration after editing `prisma/schema.prisma` |
| `npm run db:seed` | Add demo data (localhost only) |
| `npm run db:studio` | Browse the database |
| `npm run typecheck` / `npm run lint` | Checks |

## How it fits together

- `src/app/patient/*` and `src/app/doctor/*` hold the two portals. `src/proxy.ts` sends signed-out visitors to `/login`, and every page and action also checks the role on the server (`src/lib/auth.ts`).
- Changes go through server actions in `src/app/actions/`. Each one validates its input with zod (`src/lib/validation.ts`).
- Slots come from each doctor's hours (`src/lib/time.ts`, `src/lib/slots.ts`). A partial unique index in the first migration stops two bookings of the same doctor at the same time.
- Files are served only through `/api/files/[id]`. That route lets through the patient and doctors who have an appointment with them; everyone else gets a 404.
- The symptom checker (`src/lib/symptoms.ts`) has a rule-based safety floor: red-flag symptoms are always marked as an emergency, whatever the AI says.

## Known limits

- Uploads are capped at 4 MB (Vercel's request size limit for functions). Larger scans would need direct-to-Blob uploads from the browser.
- There's no rate limit on sign-in attempts yet, no email verification, and no admin check that a doctor's license number is real.
- No messaging between doctors and patients yet.
