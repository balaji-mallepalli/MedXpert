import { describe, expect, it, vi } from "vitest";

// isLimited is pure; the database and request headers are never touched.
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("next/headers", () => ({ headers: vi.fn() }));

const { isLimited, LOGIN_LIMITS } = await import("@/lib/rate-limit");

describe("sign-in rate limit", () => {
  it("allows attempts under both limits", () => {
    expect(isLimited(0, 0)).toBe(false);
    expect(isLimited(LOGIN_LIMITS.email - 1, LOGIN_LIMITS.ip - 1)).toBe(false);
  });

  it("locks one account after too many wrong passwords", () => {
    expect(isLimited(LOGIN_LIMITS.email, 0)).toBe(true);
  });

  it("locks one network address trying many accounts", () => {
    expect(isLimited(0, LOGIN_LIMITS.ip)).toBe(true);
  });
});
