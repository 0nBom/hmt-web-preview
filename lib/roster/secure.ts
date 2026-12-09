import { post } from "@/lib/api/http";
import type { LocalRosterPreview, LocalRosterSaved } from "@/lib/api/types";

type Operation = "preview" | "commit" | "lookup";
type Files = { xlsx: File | null; pdf: File | null };
type Slot = { year: number; grade: number; classroom: number; number: number };
const utf8 = new TextEncoder();
export const ROSTER_TOTAL_MAX = 2 * 1024 * 1024;

function decode(value: unknown) {
  if (typeof value !== "string" || !value.length) throw new Error("Invalid secure roster response");
  return Uint8Array.from(atob(value), c => c.charCodeAt(0));
}

function encode(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  // Chunk on a multiple of three so only the final chunk needs base64 padding.
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 24576) {
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))));
  }
  return chunks.join("");
}

export async function loadPiKey() {
  const key = await crypto.subtle.importKey("spki", decode(process.env.NEXT_PUBLIC_HMT_ROSTER_PI_SPKI?.trim()),
    { name: "RSA-OAEP", hash: "SHA-256" }, false, ["wrapKey"]);
  const bits = (key.algorithm as RsaHashedKeyAlgorithm).modulusLength;
  if (bits < 2048 || bits > 4096) throw new Error("Invalid roster public key");
  return key;
}

async function exchange(op: Operation, piKey: CryptoKey, input: object, signal: AbortSignal): Promise<unknown> {
  signal.throwIfAborted();
  const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const aad = (direction: string) => utf8.encode(`hmt-roster:v1:${op}:${direction}`);
  const plain = utf8.encode(JSON.stringify(input));
  const encrypting = crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad("request") }, key, plain);
  plain.fill(0);
  const [ciphertext, wrapped] = await Promise.all([encrypting, crypto.subtle.wrapKey("raw", key, piKey, "RSA-OAEP")]);
  signal.throwIfAborted();
  const response = await post<{iv: string; ciphertext: string}>(`/api/secure-roster/${op}`, {
    wrapped_key: encode(wrapped), iv: encode(iv), ciphertext: encode(ciphertext),
  }, { signal });
  signal.throwIfAborted();
  const responseIV = decode(response?.iv);
  if (responseIV.length !== 12 || iv.every((v, i) => v === responseIV[i])) throw new Error("Invalid roster response IV");
  const bytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: responseIV, additionalData: aad("response") }, key, decode(response.ciphertext)));
  try {
    signal.throwIfAborted();
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } finally {
    bytes.fill(0);
  }
}

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const count = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const digest = (v: unknown) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
function isPreview(v: unknown): v is LocalRosterPreview {
  return record(v) && digest(v.review_id) && typeof v.can_commit === "boolean" && count(v.students) && count(v.photos) &&
    Array.isArray(v.rows) && v.rows.every(r => record(r) && count(r.grade) && count(r.classroom) && count(r.number) && typeof r.name === "string" && typeof r.has_photo === "boolean") &&
    Array.isArray(v.issues) && v.issues.every(i => record(i) && Array.isArray(i.slot) && i.slot.length === 3 && i.slot.every(count) && (i.code === "NOT_IN_PDF" || i.code === "NAME_MISMATCH"));
}

export function secureUpload(op: "preview", key: CryptoKey, year: number, files: Files, reviewId: undefined, signal: AbortSignal): Promise<LocalRosterPreview>;
export function secureUpload(op: "commit", key: CryptoKey, year: number, files: Files, reviewId: string, signal: AbortSignal): Promise<LocalRosterSaved>;
export async function secureUpload(op: "preview" | "commit", key: CryptoKey, year: number, files: Files, reviewId: string | undefined, signal: AbortSignal) {
  const total = (files.pdf?.size ?? 0) + (files.xlsx?.size ?? 0);
  if (!total || total > ROSTER_TOTAL_MAX) throw new Error("Invalid roster file size");
  const input: Record<string, number | string> = { year };
  if (op === "commit") {
    if (!reviewId || !digest(reviewId)) throw new Error("Invalid roster confirmation");
    input.review_id = reviewId;
  }
  for (const kind of ["pdf", "xlsx"] as const) {
    const file = files[kind];
    if (!file) continue;
    signal.throwIfAborted();
    const bytes = new Uint8Array(await file.arrayBuffer());
    try { signal.throwIfAborted(); input[kind] = encode(bytes); } finally { bytes.fill(0); }
  }
  const result = await exchange(op, key, input, signal);
  if (op === "preview" && isPreview(result)) return result;
  if (op === "commit" && record(result) && count(result.saved) && count(result.photos_imported)) {
    return {saved: result.saved, photos_imported: result.photos_imported};
  }
  throw new Error("Invalid secure roster response");
}

export async function secureLookup(key: CryptoKey, slot: Slot, signal: AbortSignal) {
  const result = await exchange("lookup", key, slot, signal);
  if (!record(result) || typeof result.name !== "string" || !(result.photo === null || (typeof result.photo === "string" && result.photo.startsWith("/9j/") && /^[A-Za-z0-9+/]+=*$/.test(result.photo)))) {
    throw new Error("Invalid secure roster response");
  }
  return { name: result.name, photo: result.photo };
}
