import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { ALLOWED_TYPES } from "./uploads";

/**
 * Medical files are private. In production they go to a private Vercel Blob
 * store; locally they're written to ./storage.
 * Either way they're only ever served through /api/files/[id], which checks access.
 */
// Vercel connects a store with BLOB_STORE_ID and a short-lived sign-in, or on older setups with
// a token. Its disk is read-only, so never fall back to it there: a missing store should say so.
const useBlob = Boolean(process.env.VERCEL || process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const LOCAL_ROOT = path.join(process.cwd(), "storage", "records");

export async function saveFile(patientId: string, file: File) {
  const ext = ALLOWED_TYPES[file.type];
  const key = `records/${patientId}/${randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  if (useBlob) {
    const blob = await put(key, bytes, { access: "private", contentType: file.type });
    return blob.pathname;
  }
  const target = path.join(LOCAL_ROOT, ...key.split("/").slice(1));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
  return key;
}

export async function readFileStream(key: string): Promise<ReadableStream<Uint8Array> | null> {
  if (useBlob) {
    const result = await get(key, { access: "private" });
    return result?.statusCode === 200 ? result.stream : null;
  }
  try {
    const bytes = await readFile(path.join(LOCAL_ROOT, ...key.split("/").slice(1)));
    return new Blob([new Uint8Array(bytes)]).stream();
  } catch {
    return null;
  }
}

export async function deleteFile(key: string) {
  if (useBlob) return del(key);
  await unlink(path.join(LOCAL_ROOT, ...key.split("/").slice(1))).catch(() => {});
}
