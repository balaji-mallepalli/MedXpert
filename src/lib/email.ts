import "server-only";
import nodemailer from "nodemailer";
import { OPERATOR } from "./operator";

/**
 * The site's public address, for links in emails. Never taken from the
 * request's Host header, which a visitor can fake to send reset links to
 * their own site.
 */
export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export type Message = { subject: string; text: string; html: string };

/** Which service sends email, from whichever settings are filled in. Gmail wins if both are. */
export function emailSender() {
  const { SMTP_USER: user, SMTP_PASSWORD, RESEND_API_KEY: key, EMAIL_FROM: from } = process.env;
  // Google shows app passwords as four groups of letters; the spaces aren't part of it.
  const pass = SMTP_PASSWORD?.replace(/\s/g, "");
  if (user && pass) return { via: "gmail", user, pass, from: from || `MedXpert <${user}>` } as const;
  if (key) return { via: "resend", key, from: from || "MedXpert <onboarding@resend.dev>" } as const;
  return null;
}

/**
 * Sends through a Gmail account or Resend, and throws if the email couldn't be
 * handed over. With neither set up, local development prints the email to the
 * terminal instead, so every flow still works.
 */
export async function sendEmail(to: string, message: Message) {
  // Demo accounts use .test addresses, which can't exist. Real sends to them would only bounce.
  const sender = /\.test$/i.test(to) ? null : emailSender();
  if (!sender) {
    if (process.env.NODE_ENV === "production")
      throw new Error("No email service is set up. Set SMTP_USER and SMTP_PASSWORD, or RESEND_API_KEY.");
    console.info(`\n──── Email to ${to} ────\nSubject: ${message.subject}\n\n${message.text}\n────────────────────────\n`);
    return;
  }

  if (sender.via === "gmail") {
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      requireTLS: true, // never fall back to an unencrypted connection
      auth: { user: sender.user, pass: sender.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    const sent = await transport.sendMail({ from: sender.from, to, ...message });
    logSent(to, message, `Gmail: ${sent.response}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${sender.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: sender.from, to: [to], ...message }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Resend refused the email (${res.status}): ${(await res.text()).slice(0, 300)}`);
  logSent(to, message, `Resend: ${res.status}`);
}

/** Leaves a trace for when someone says an email never came. Only the domain, so logs don't collect addresses. */
function logSent(to: string, message: Message, answer: string) {
  console.info(`Email sent: "${message.subject}" to an address at ${to.split("@").pop()} (${answer})`);
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Layout = {
  name: string;
  intro: string;
  /** Label and value lines, such as when and where a visit is. */
  details?: [string, string][];
  button?: { label: string; url: string };
  note: string;
};

/** One plain layout for every email: a greeting, a paragraph, any details, a button if there's something to do, a note. */
export function layout(o: Layout): Pick<Message, "text" | "html"> {
  const details = o.details ?? [];
  const text = [
    `Hi ${o.name},`,
    o.intro,
    ...(details.length ? [details.map(([k, v]) => `${k}: ${v}`).join("\n")] : []),
    ...(o.button ? [`${o.button.label}: ${o.button.url}`] : []),
    o.note,
    "MedXpert",
  ].join("\n\n");
  const detailRows = details
    .map(
      ([k, v]) =>
        `<tr><td style="padding:3px 16px 3px 0;color:#4d5d68;vertical-align:top">${escape(k)}</td><td style="padding:3px 0;font-weight:600">${escape(v)}</td></tr>`,
    )
    .join("");
  const detailTable = detailRows
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 22px;font-size:16px;line-height:1.45">${detailRows}</table>\n`
    : "";
  const button = o.button
    ? `<p style="margin:0 0 22px"><a href="${escape(o.button.url)}" style="display:inline-block;background:#0e7c7b;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">${escape(o.button.label)}</a></p>\n`
    : "";
  const fallback = o.button
    ? `<p style="margin:0 0 24px;font-size:13px;color:#4d5d68;word-break:break-all">If the button doesn't work, copy this link into your browser: ${escape(o.button.url)}</p>\n`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f6f8f7;font-family:Arial,Helvetica,sans-serif;color:#14212b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #dfe6e3;border-radius:12px">
<tr><td style="padding:28px 28px 8px;font-size:18px;font-weight:600;color:#0e7c7b">MedXpert</td></tr>
<tr><td style="padding:8px 28px;font-size:16px;line-height:1.55">
<p style="margin:0 0 14px">Hi ${escape(o.name)},</p>
<p style="margin:0 0 22px">${escape(o.intro)}</p>
${detailTable}${button}<p style="margin:0 0 8px;font-size:14px;color:#4d5d68">${escape(o.note)}</p>
${fallback}</td></tr></table></td></tr></table></body></html>`;
  return { text, html };
}

export function verifyEmailMessage(name: string, url: string): Message {
  return {
    subject: "Confirm your email for MedXpert",
    ...layout({
      name,
      intro: "Confirm this is your email address so you can book doctors and get messages about your appointments.",
      button: { label: "Confirm my email", url },
      note: "The link works for 24 hours. If you didn't create a MedXpert account, you can ignore this email.",
    }),
  };
}

export function resetPasswordMessage(name: string, url: string): Message {
  return {
    subject: "Reset your MedXpert password",
    ...layout({
      name,
      intro: "Someone asked to reset the password for your MedXpert account. If it was you, choose a new password here.",
      button: { label: "Choose a new password", url },
      note: "The link works for 1 hour and only once. If you didn't ask for this, ignore this email: your password stays the same.",
    }),
  };
}

/** Sent to the new address. */
export function changeEmailMessage(name: string, url: string): Message {
  return {
    subject: "Confirm your new email for MedXpert",
    ...layout({
      name,
      intro: "You asked to use this email address for your MedXpert account. Confirm it to finish the change.",
      button: { label: "Confirm new email", url },
      note: "The link works for 1 hour, and only while you're signed in to your account. If you didn't ask for this, you can ignore this email.",
    }),
  };
}

/** Sent to the old address, in case someone else made the change. */
export function emailChangedMessage(name: string): Message {
  const contact = OPERATOR.email ? `email us at ${OPERATOR.email}` : "reply to this email";
  return {
    subject: "Your MedXpert email was changed",
    ...layout({
      name,
      intro: "You now sign in to MedXpert with a different email address, and we won't send messages to this one any more.",
      note: `If you didn't make this change, someone else may know your password: ${contact} straight away.`,
    }),
  };
}
