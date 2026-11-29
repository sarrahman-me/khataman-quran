// Penyimpanan. Produksi: Upstash Redis (dari Vercel Marketplace). Lokal: berkas .data/dev-store.json.
import { Redis } from "@upstash/redis";
import { promises as fs } from "node:fs";
import type { Entry, Meta } from "./core";

export interface Store {
  createMeta(meta: Meta): Promise<boolean>;
  getMeta(id: string): Promise<Meta | null>;
  putMeta(meta: Meta): Promise<void>;
  getJuz(id: string, round: number): Promise<Record<string, Entry>>;
  /** Atomik: hanya berhasil jika juz belum ada isinya. */
  claim(id: string, round: number, juz: number, e: Entry): Promise<boolean>;
  setJuz(id: string, round: number, juz: number, e: Entry): Promise<void>;
  delJuz(id: string, round: number, juz: number): Promise<void>;
  getRev(id: string): Promise<number>;
  bump(id: string): Promise<number>;
  /** Penghitung dengan jendela waktu (rate limit). */
  hit(key: string, windowSec: number): Promise<number>;
}

class RedisStore implements Store {
  constructor(private r: Redis) {}
  private k = (id: string) => `k:${id}`;
  private j = (id: string, round: number) => `k:${id}:j:${round}`;
  async createMeta(meta: Meta) {
    return (await this.r.set(this.k(meta.id), JSON.stringify(meta), { nx: true })) === "OK";
  }
  async getMeta(id: string) {
    const v = await this.r.get<string | Meta>(this.k(id));
    if (!v) return null;
    return typeof v === "string" ? (JSON.parse(v) as Meta) : v;
  }
  async putMeta(meta: Meta) {
    await this.r.set(this.k(meta.id), JSON.stringify(meta));
  }
  async getJuz(id: string, round: number) {
    const h = await this.r.hgetall<Record<string, Entry | string>>(this.j(id, round));
    const out: Record<string, Entry> = {};
    for (const [k, v] of Object.entries(h ?? {})) out[k] = typeof v === "string" ? (JSON.parse(v) as Entry) : v;
    return out;
  }
  async claim(id: string, round: number, juz: number, e: Entry) {
    return (await this.r.hsetnx(this.j(id, round), String(juz), JSON.stringify(e))) === 1;
  }
  async setJuz(id: string, round: number, juz: number, e: Entry) {
    await this.r.hset(this.j(id, round), { [String(juz)]: JSON.stringify(e) });
  }
  async delJuz(id: string, round: number, juz: number) {
    await this.r.hdel(this.j(id, round), String(juz));
  }
  async getRev(id: string) {
    return Number((await this.r.get<number>(`k:${id}:rev`)) ?? 0);
  }
  async bump(id: string) {
    return await this.r.incr(`k:${id}:rev`);
  }
  async hit(key: string, windowSec: number) {
    const n = await this.r.incr(`rl:${key}`);
    if (n === 1) await this.r.expire(`rl:${key}`, windowSec);
    return n;
  }
}

type Dump = { meta: Record<string, Meta>; juz: Record<string, Record<string, Entry>>; rev: Record<string, number> };
const FILE = ".data/dev-store.json";

/** Penyimpanan lokal untuk pengembangan dan test. Satu proses; tidak untuk produksi. */
export class FileStore implements Store {
  private d: Dump = { meta: {}, juz: {}, rev: {} };
  private rl = new Map<string, { n: number; until: number }>();
  private loaded = false;
  constructor(private persist: boolean) {}
  private async load() {
    if (this.loaded) return;
    this.loaded = true;
    if (!this.persist) return;
    try {
      this.d = JSON.parse(await fs.readFile(FILE, "utf8"));
    } catch {
      /* belum ada */
    }
  }
  private async save() {
    if (!this.persist) return;
    await fs.mkdir(".data", { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(this.d));
  }
  private jk = (id: string, round: number) => `${id}:${round}`;
  async createMeta(meta: Meta) {
    await this.load();
    if (this.d.meta[meta.id]) return false;
    this.d.meta[meta.id] = meta;
    await this.save();
    return true;
  }
  async getMeta(id: string) {
    await this.load();
    return this.d.meta[id] ?? null;
  }
  async putMeta(meta: Meta) {
    await this.load();
    this.d.meta[meta.id] = meta;
    await this.save();
  }
  async getJuz(id: string, round: number) {
    await this.load();
    return { ...(this.d.juz[this.jk(id, round)] ?? {}) };
  }
  // Tanpa await di antara cek dan tulis, jadi atomik dalam satu proses.
  async claim(id: string, round: number, juz: number, e: Entry) {
    await this.load();
    const key = this.jk(id, round);
    const h = (this.d.juz[key] ??= {});
    if (h[String(juz)]) return false;
    h[String(juz)] = e;
    await this.save();
    return true;
  }
  async setJuz(id: string, round: number, juz: number, e: Entry) {
    await this.load();
    (this.d.juz[this.jk(id, round)] ??= {})[String(juz)] = e;
    await this.save();
  }
  async delJuz(id: string, round: number, juz: number) {
    await this.load();
    delete this.d.juz[this.jk(id, round)]?.[String(juz)];
    await this.save();
  }
  async getRev(id: string) {
    await this.load();
    return this.d.rev[id] ?? 0;
  }
  async bump(id: string) {
    await this.load();
    this.d.rev[id] = (this.d.rev[id] ?? 0) + 1;
    await this.save();
    return this.d.rev[id]!;
  }
  async hit(key: string, windowSec: number) {
    const now = Date.now();
    const cur = this.rl.get(key);
    if (!cur || cur.until < now) {
      this.rl.set(key, { n: 1, until: now + windowSec * 1000 });
      return 1;
    }
    return ++cur.n;
  }
}

/** Mencari kredensial Upstash, termasuk yang diberi awalan (mis. STORAGE_KV_REST_API_URL) saat dipasang dari Vercel. */
function redisEnv(): { url?: string; token?: string } {
  const env = process.env;
  const find = (suffixes: string[]) => {
    const key = Object.keys(env).find((k) => suffixes.some((x) => k === x || k.endsWith("_" + x)) && env[k]);
    return key ? env[key] : undefined;
  };
  return {
    url: find(["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"]),
    token: find(["UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_TOKEN"]),
  };
}

const g = globalThis as unknown as { __store?: Store };

export function getStore(): Store {
  if (g.__store) return g.__store;
  const { url, token } = redisEnv();
  if (url && token) g.__store = new RedisStore(new Redis({ url, token }));
  else if (process.env.NODE_ENV === "production" && !process.env.KK_ALLOW_FILE_STORE)
    throw new Error("Penyimpanan belum dipasang. Tambahkan Upstash Redis dari Vercel Marketplace (lihat README).");
  else g.__store = new FileStore(process.env.NODE_ENV !== "test");
  return g.__store;
}

export function setStoreForTest(s: Store) {
  g.__store = s;
}
