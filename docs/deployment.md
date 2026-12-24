# Deploying MedXpert

MedXpert runs on Vercel, with its database on Neon. These are the steps from an empty account to a working site.

## Steps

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
   - `SMTP_USER` and `SMTP_PASSWORD` (see [Email](#email)). Without email, new patients can't confirm their address, so they can't book.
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

## Email

**With Gmail (no domain needed).** Use an account made for MedXpert, not a personal one. Gmail allows roughly 500 emails a day.

1. In the Google Account, open **Security** and turn on 2-Step Verification.
2. Create an app password at https://myaccount.google.com/apppasswords.
3. Set `SMTP_USER` to the Gmail address and `SMTP_PASSWORD` to the app password, and redeploy. Changing the account's password cancels its app passwords, so you'd need a new one.

**With Resend (once you own a domain).** Remove the two `SMTP_` settings, then:

1. Create an account at https://resend.com and an API key with "Sending access". Put it in `RESEND_API_KEY`.
2. In Resend, open **Domains**, add your domain, and add the DNS records it shows at your domain registrar. Wait until it says Verified.
3. Set `EMAIL_FROM` to an address on that domain, such as `MedXpert <no-reply@yourdomain.in>`, and redeploy.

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

[Back to the README](../README.md)
