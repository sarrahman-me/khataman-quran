import { createKhataman } from "@/lib/service";
import { badBody, failJson, limited, ok, readJson, tooMany } from "@/lib/http";

export async function POST(req: Request) {
  if (await limited(req, "create", 10, 600)) return tooMany();
  const body = await readJson(req);
  if (!body) return badBody();
  const r = await createKhataman(body, process.env.FAMILY_CODE);
  return r.ok ? ok({ id: r.id, adminToken: r.adminToken }) : failJson(r);
}
