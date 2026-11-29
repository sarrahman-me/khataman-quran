// Gambar pratinjau link (Open Graph) untuk WhatsApp dan aplikasi lain. Dipakai oleh opengraph-image.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const dir = join(process.cwd(), "assets/og");
const [lora, atkinson, atkinsonBold] = await Promise.all([
  readFile(join(dir, "lora-latin-600-normal.woff")),
  readFile(join(dir, "atkinson-hyperlegible-latin-400-normal.woff")),
  readFile(join(dir, "atkinson-hyperlegible-latin-700-normal.woff")),
]);

export const OG_SIZE = { width: 1200, height: 630 };
export const ogFonts = [
  { name: "Lora", data: lora, weight: 600 as const, style: "normal" as const },
  { name: "Atkinson", data: atkinson, weight: 400 as const, style: "normal" as const },
  { name: "Atkinson", data: atkinsonBold, weight: 700 as const, style: "normal" as const },
];

const C = { bg: "#faf6ee", ink: "#2b2a26", muted: "#5c584d", green: "#2f5d50", gold: "#a07a1e", goldSoft: "#e8d7a6" };

/** Bintang delapan sudut (dua persegi bertumpuk), ornamen khas. */
function Star({ size, color, opacity = 1 }: { size: number; color: string; opacity?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity }}>
      <rect x="20" y="20" width="60" height="60" fill="none" stroke={color} strokeWidth="5" />
      <rect x="20" y="20" width="60" height="60" fill="none" stroke={color} strokeWidth="5" transform="rotate(45 50 50)" />
      <circle cx="50" cy="50" r="9" fill={color} />
    </svg>
  );
}

function Divider() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ width: 120, height: 2, background: C.goldSoft }} />
      <Star size={34} color={C.gold} />
      <div style={{ width: 120, height: 2, background: C.goldSoft }} />
    </div>
  );
}

function Dots() {
  return (
    <div style={{ display: "flex", gap: 9 }}>
      {Array.from({ length: 30 }, (_, i) => (
        <div key={i} style={{ width: 14, height: 14, borderRadius: 999, border: `2.5px solid ${C.green}`, background: "transparent" }} />
      ))}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const corner = (pos: Record<string, number>) => (
    <div style={{ position: "absolute", display: "flex", ...pos }}><Star size={70} color={C.gold} opacity={0.55} /></div>
  );
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: C.green, padding: 26 }}>
      <div style={{ position: "relative", flex: 1, display: "flex", background: C.bg, borderRadius: 26 }}>
        <div style={{ position: "absolute", top: 14, left: 14, right: 14, bottom: 14, border: `2px solid ${C.goldSoft}`, borderRadius: 18, display: "flex" }} />
        {corner({ top: 34, left: 34 })}
        {corner({ top: 34, right: 34 })}
        {corner({ bottom: 34, left: 34 })}
        {corner({ bottom: 34, right: 34 })}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 130px", textAlign: "center" }}>
          {children}
        </div>
      </div>
    </div>
  );
}

const Eyebrow = ({ text }: { text: string }) => (
  <div style={{ fontFamily: "Atkinson", fontWeight: 700, fontSize: 26, letterSpacing: 7, color: C.gold }}>{text}</div>
);

function nameSize(n: string) {
  const l = n.length;
  return l <= 14 ? 100 : l <= 20 ? 86 : l <= 28 ? 72 : l <= 40 ? 60 : 52;
}

/** Pratinjau untuk satu khataman. */
export function KhatamanOg({ gelar, nama, binLine }: { gelar: string; nama: string; binLine?: string }) {
  return (
    <Frame>
      <Eyebrow text="KHATAMAN AL-QUR'AN" />
      <div style={{ display: "flex", marginTop: 16 }}><Divider /></div>
      <div style={{ fontFamily: "Lora", fontWeight: 600, fontSize: 38, color: C.muted, marginTop: 22 }}>{`untuk ${gelar}`}</div>
      <div style={{ fontFamily: "Lora", fontWeight: 600, fontSize: nameSize(nama), color: C.ink, lineHeight: 1.08, marginTop: 4, maxWidth: 900, display: "flex", justifyContent: "center" }}>
        {nama}
      </div>
      {binLine && <div style={{ fontFamily: "Atkinson", fontSize: 34, color: C.muted, marginTop: 10 }}>{binLine}</div>}
      <div style={{ display: "flex", marginTop: 40 }}><Dots /></div>
      <div style={{ fontFamily: "Lora", fontWeight: 600, fontSize: 32, color: C.green, marginTop: 18 }}>Mari bersama mengkhatamkan 30 juz</div>
    </Frame>
  );
}

/** Pratinjau umum (halaman awal, atau khataman yang tidak ditemukan). */
export function UmumOg() {
  return (
    <Frame>
      <Eyebrow text="KHATAMAN AL-QUR'AN" />
      <div style={{ display: "flex", marginTop: 16 }}><Divider /></div>
      <div style={{ fontFamily: "Lora", fontWeight: 600, fontSize: 92, color: C.ink, marginTop: 22 }}>Khataman Keluarga</div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "Lora", fontWeight: 600, fontSize: 34, color: C.muted, marginTop: 14, lineHeight: 1.35 }}>
        <div>Bagi 30 juz untuk keluarga yang berpulang.</div>
        <div>Satu link untuk semua.</div>
      </div>
      <div style={{ display: "flex", marginTop: 40 }}><Dots /></div>
    </Frame>
  );
}
