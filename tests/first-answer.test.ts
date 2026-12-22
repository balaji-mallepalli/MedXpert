import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const limits = { patienceMs: 5_000, totalMs: 30_000 };
const hang = () => new Promise<string>(() => {});
let mod: typeof import("@/lib/first-answer");

beforeEach(async () => {
  vi.resetModules(); // forget which models were busy
  vi.useFakeTimers();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  mod = await import("@/lib/first-answer");
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("falling back between models", () => {
  it("asks only the first model when it answers", async () => {
    const run = vi.fn(async (m: string) => m);
    expect(await mod.firstToAnswer(["a", "b"], run, limits)).toBe("a");
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("moves on at once when a model is overloaded, and tries it last next time", async () => {
    const run = async (m: string) => {
      if (m === "a") throw new Error("503 high demand");
      return m;
    };
    expect(await mod.firstToAnswer(["a", "b"], run, limits)).toBe("b");
    expect(mod.byHealth(["a", "b"])).toEqual(["b", "a"]);
    vi.advanceTimersByTime(2 * 60_000 + 1);
    expect(mod.byHealth(["a", "b"])).toEqual(["a", "b"]);
  });

  it("brings in the next model when one hangs, and cancels the slow one", async () => {
    const signals: Record<string, AbortSignal> = {};
    const answer = mod.firstToAnswer(
      ["a", "b"],
      (m, c) => {
        signals[m] = c.signal;
        return m === "a" ? hang() : Promise.resolve(m);
      },
      limits,
    );
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await answer).toBe("b");
    expect(signals.a.aborted).toBe(true);
    expect(signals.b.aborted).toBe(false);
  });

  it("fails when every model fails, or none answers in time", async () => {
    await expect(mod.firstToAnswer(["a", "b"], () => Promise.reject(new Error("down")), limits)).rejects.toThrow("down");
    const slow = expect(mod.firstToAnswer(["a", "b"], hang, limits)).rejects.toThrow(/30 seconds/);
    await vi.advanceTimersByTimeAsync(30_000);
    await slow;
  });
});
