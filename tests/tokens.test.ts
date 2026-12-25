import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const { tokenProblem, TOKEN_MINUTES } = await import("@/lib/tokens");
const { appUrl, emailSender, sendEmail } = await import("@/lib/email");

const now = new Date("2027-01-04T10:00:00Z");
const row = (over: object = {}) => ({
  purpose: "RESET_PASSWORD" as const,
  expiresAt: new Date("2027-01-04T10:30:00Z"),
  usedAt: null,
  ...over,
});

describe("emailed links", () => {
  it("accepts a fresh, unused link", () => {
    expect(tokenProblem(row(), "RESET_PASSWORD", now)).toBeNull();
  });

  it("rejects a link that doesn't exist", () => {
    expect(tokenProblem(null, "RESET_PASSWORD", now)).toBe("invalid");
  });

  it("won't let a confirmation link reset a password", () => {
    expect(tokenProblem(row({ purpose: "VERIFY_EMAIL" }), "RESET_PASSWORD", now)).toBe("invalid");
  });

  it("only lets a change-email link change the email", () => {
    expect(tokenProblem(row({ purpose: "CHANGE_EMAIL" }), "RESET_PASSWORD", now)).toBe("invalid");
    expect(tokenProblem(row({ purpose: "VERIFY_EMAIL" }), "CHANGE_EMAIL", now)).toBe("invalid");
    expect(tokenProblem(row({ purpose: "CHANGE_EMAIL" }), "CHANGE_EMAIL", now)).toBeNull();
  });

  it("works only once", () => {
    expect(tokenProblem(row({ usedAt: new Date("2027-01-04T09:59:00Z") }), "RESET_PASSWORD", now)).toBe("used");
  });

  it("expires", () => {
    expect(tokenProblem(row({ expiresAt: now }), "RESET_PASSWORD", now)).toBe("expired");
  });

  it("keeps reset links short-lived", () => {
    expect(TOKEN_MINUTES.RESET_PASSWORD).toBeLessThanOrEqual(60);
    expect(TOKEN_MINUTES.CHANGE_EMAIL).toBeLessThanOrEqual(60);
  });
});

describe("links in emails", () => {
  it("use APP_URL, without a trailing slash", () => {
    vi.stubEnv("APP_URL", "https://medxpert.in/");
    expect(appUrl()).toBe("https://medxpert.in");
    vi.unstubAllEnvs();
  });

  it("fall back to Vercel's production address", () => {
    vi.stubEnv("APP_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "medxpert-seven.vercel.app");
    expect(appUrl()).toBe("https://medxpert-seven.vercel.app");
    vi.unstubAllEnvs();
  });
});

describe("choosing how to send", () => {
  beforeEach(() => {
    for (const k of ["SMTP_USER", "SMTP_PASSWORD", "RESEND_API_KEY", "EMAIL_FROM"]) vi.stubEnv(k, "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses Gmail, named MedXpert, and drops the spaces Google shows in app passwords", () => {
    vi.stubEnv("SMTP_USER", "clinic@example.com");
    vi.stubEnv("SMTP_PASSWORD", "abcd efgh ijkl mnop");
    expect(emailSender()).toMatchObject({ via: "gmail", pass: "abcdefghijklmnop", from: "MedXpert <clinic@example.com>" });
  });

  it("ignores Gmail until the password is filled in", () => {
    vi.stubEnv("SMTP_USER", "clinic@example.com");
    expect(emailSender()).toBeNull();
    vi.stubEnv("RESEND_API_KEY", "key");
    expect(emailSender()?.via).toBe("resend");
  });

  it("fails loudly in production when nothing is set up", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(sendEmail("a@example.com", { subject: "s", text: "t", html: "h" })).rejects.toThrow(/No email service/);
  });
});
