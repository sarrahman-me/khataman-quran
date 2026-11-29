import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { getStore } from "./store";
import type { Fail } from "./service";

export function clientKey(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16); // IP mentah tidak disimpan
}

export async function limited(req: Request, name: string, max: number, windowSec: number): Promise<boolean> {
  try {
    return (await getStore().hit(`${name}:${clientKey(req)}`, windowSec)) > max;
  } catch {
    return false;
  }
}

const noStore = { "Cache-Control": "no-store" };
export const ok = (body: unknown) => NextResponse.json(body, { headers: noStore });
export const failJson = (f: Fail) =>
  NextResponse.json({ error: f.code, message: f.message, view: f.view }, { status: f.status, headers: noStore });
export const tooMany = () =>
  NextResponse.json({ error: "rate", message: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429, headers: noStore });
export const badBody = () => NextResponse.json({ error: "body", message: "Permintaan tidak valid." }, { status: 400, headers: noStore });

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 4000) return null;
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
