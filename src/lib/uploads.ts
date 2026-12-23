/** Upload rules, shared by the form (which checks first) and the server (which decides). */
export const ALLOWED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
/** Vercel turns away requests over 4.5 MB before our code runs, so stay below that. */
export const MAX_BYTES = 4 * 1024 * 1024;

export function fileProblem(file: unknown) {
  if (!(file instanceof File) || file.size === 0) return "Choose a file to upload";
  if (!ALLOWED_TYPES[file.type]) return "Upload a PDF, JPG, PNG or WebP file";
  if (file.size > MAX_BYTES)
    return `This file is ${(file.size / 1024 / 1024).toFixed(1)} MB. Files can be up to 4 MB.`;
  return null;
}
