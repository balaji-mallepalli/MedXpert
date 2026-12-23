import { afterEach, describe, expect, it, vi } from "vitest";

const put = vi.fn(async (pathname: string) => ({ pathname }));
const mkdir = vi.fn();
const writeFile = vi.fn();
vi.mock("@vercel/blob", () => ({ put, get: vi.fn(), del: vi.fn() }));
vi.mock("node:fs/promises", () => ({ mkdir, writeFile, readFile: vi.fn(), unlink: vi.fn() }));

const report = new File(["report"], "report.png", { type: "image/png" });

/** Storage is chosen when the module loads, so load it again for each set of settings. */
async function saveWith(env: Record<string, string>) {
  for (const name of ["VERCEL", "BLOB_STORE_ID", "BLOB_READ_WRITE_TOKEN"]) vi.stubEnv(name, env[name] ?? "");
  vi.resetModules();
  const { saveFile } = await import("@/lib/storage");
  await saveFile("p1", report);
}

describe("where uploads go", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it.each([
    ["a store connected by id, with a blank token", { VERCEL: "1", BLOB_STORE_ID: "store_x", BLOB_READ_WRITE_TOKEN: "" }],
    ["a store connected by token", { BLOB_READ_WRITE_TOKEN: "token" }],
    ["no store, on Vercel, where the disk is read-only", { VERCEL: "1" }],
  ])("private cloud storage for %s", async (_, env) => {
    await saveWith(env);
    expect(put).toHaveBeenCalledWith(expect.stringMatching(/^records\/p1\/.+\.png$/), expect.anything(), {
      access: "private",
      contentType: "image/png",
    });
    expect(writeFile).not.toHaveBeenCalled();
  });

  it("the local disk in development", async () => {
    await saveWith({});
    expect(writeFile).toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});
