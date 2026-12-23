import { describe, expect, it } from "vitest";
import { MAX_BYTES, fileProblem } from "@/lib/uploads";

const file = (size: number, type: string) => new File([new Uint8Array(size)], "report", { type });

describe("fileProblem", () => {
  it("accepts a PDF or photo within the limit", () => {
    expect(fileProblem(file(1000, "application/pdf"))).toBeNull();
    expect(fileProblem(file(MAX_BYTES, "image/jpeg"))).toBeNull();
  });
  it("explains what's wrong with anything else", () => {
    expect(fileProblem(null)).toMatch(/Choose a file/);
    expect(fileProblem(file(0, "application/pdf"))).toMatch(/Choose a file/);
    expect(fileProblem(file(10, "text/html"))).toMatch(/PDF, JPG/);
    expect(fileProblem(file(5.5 * 1024 * 1024, "application/pdf"))).toContain("5.5 MB");
  });
});
