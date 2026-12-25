# How MedXpert fits together

## Portals and access

`src/app/patient/*` and `src/app/doctor/*` hold the two portals. `src/proxy.ts` sends signed-out visitors to `/login`, and every page and action also checks the role on the server (`src/lib/auth.ts`).

## Changes to data

Changes go through server actions in `src/app/actions/`. Each one validates its input with zod (`src/lib/validation.ts`).

## Open times

Slots come from each doctor's hours, minus their break and days off (`src/lib/time.ts`, `src/lib/slots.ts`). A partial unique index in the first migration stops two bookings of the same doctor at the same time.

## Files

Files are served only through `/api/files/[id]`. That route lets through the patient and doctors who have an appointment with them; everyone else gets a 404.

## AI and its safety rules

The symptom checker (`src/lib/symptoms.ts`) has a rule-based safety floor: red-flag symptoms are always marked as an emergency, whatever the AI says. Neither AI feature gives medicine doses or tells people to change prescriptions (`src/lib/gemini.ts`), and both give up after 30 seconds.

## Crash alerts

Server errors nothing caught (`src/instrumentation.ts`), errors the site handles (`reportProblem`) and pages that crash in a signed-in person's browser are emailed by `src/lib/alerts.ts`: at most one every 3 hours per problem and 30 a day. Error messages can hold patient details, so emails only include what `src/lib/error-summary.ts` recognises as safe. Use `reportProblem` instead of `console.error` for new failures, with fixed wording. If email itself is down, alerts can't be sent.

## Visit counts

Vercel Web Analytics runs through `src/components/analytics.tsx`, which removes searches, codes and IDs from page addresses first (`src/lib/analytics-address.ts`).

## Doctor verification

New doctors start as pending. `src/lib/slots.ts` (`BOOKABLE_DOCTOR`) keeps unapproved doctors out of search and booking. Admins review them at `/admin`; admins can't see patient data.

## Sign-in limits

5 failed attempts per email, or 30 per network address, in 15 minutes locks sign-in for that email or address (`src/lib/rate-limit.ts`). Counts live in Postgres.

## Email

Sign-up sends a confirmation link (`src/lib/tokens.ts`, `src/lib/email.ts`). Patients can't book, and admins can't approve a doctor, until the email is confirmed. "Forgot your password?" sends a link that works once, for an hour; using it signs the account out everywhere. Links store only an HMAC of their token, like sessions.

## Appointment emails

Bookings and cancellations email the people involved (`src/lib/appointment-emails.ts`). A daily Vercel job (`vercel.json`, in UTC: between 12:00 and 13:00, about 6 pm in India) reminds patients of the next day's visits (`src/lib/reminders.ts`). Emails never include the reason for the visit. Addresses ending in `.test` are printed in the terminal instead of sent.

## Patients' rights

Every time a doctor opens a chart or file it's logged (`src/lib/access-log.ts`) and shown on the patient's Records page. Patients can download everything as JSON (`/api/export`) and delete their account from Profile.

A doctor who deletes their account is closed, not removed (`src/lib/close-doctor.ts`), because their visits and prescriptions are part of patients' records. Contact, clinic and sign-in details are cleared, upcoming visits are cancelled, and `Doctor.closedAt` hides them from search, booking and admin. Bookings lock the doctor's row first, so none can slip in while an account closes.

To change a sign-in email, the link goes to the new address and works only for someone signed in to that account, so a mistyped address can't be used to take it over.

[Back to the README](../README.md)
