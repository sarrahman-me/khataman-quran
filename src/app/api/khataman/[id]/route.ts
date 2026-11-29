import { NextResponse } from "next/server";
import { getView, perform } from "@/lib/service";
import { badBody, failJson, limited, ok, readJson, tooMany } from "@/lib/http";
import { getStore } from "@/lib/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (await limited(req, "read", 240, 60)) return tooMany();
  const url = new URL(req.url);
  const have = Number(url.searchParams.get("rev"));
  const device = req.headers.get("x-device") ?? undefined;
  const admin = req.headers.get("x-admin") ?? undefined;
  // Hemat data: jika belum ada perubahan, cukup jawab singkat.
  if (Number.isFinite(have) && have > 0 && !admin) {
    try {
      if ((await getStore().getRev(id)) === have) return NextResponse.json({ unchanged: true, rev: have }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      /* lanjut ke jalur biasa */
    }
  }
  const r = await getView(id, device, admin);
  return r.ok ? ok(r.view) : failJson(r);
}

export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  if (await limited(req, "act", 120, 60)) return tooMany();
  const body = await readJson(req);
  if (!body) return badBody();
  const r = await perform(id, body);
  return r.ok ? ok(r.view) : failJson(r);
}
