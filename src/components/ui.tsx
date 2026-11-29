"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";

type IconProps = { className?: string; size?: number };
const svg = (size: number, className: string, children: ReactNode, sw = 2.2) => (
  <svg aria-hidden className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export const IconAvailable = ({ className = "", size = 22 }: IconProps) => svg(size, className, <circle cx="12" cy="12" r="8.5" />);
export const IconReading = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5Z" /><path d="M12 6.5V19.5" /></>);
export const IconDone = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><circle cx="12" cy="12" r="9" /><path d="m7.8 12.4 3 3 5.4-6" /></>, 2.6);
export const IconClose = ({ className = "", size = 24 }: IconProps) => svg(size, className, <path d="M6 6l12 12M18 6 6 18" />, 2.4);
export const IconBack = ({ className = "", size = 22 }: IconProps) => svg(size, className, <path d="M15 5l-7 7 7 7" />, 2.6);
export const IconNext = ({ className = "", size = 22 }: IconProps) => svg(size, className, <path d="M9 5l7 7-7 7" />, 2.6);
export const IconShare = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><path d="M12 3v12" /><path d="m7 8 5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></>);
export const IconCopy = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>);
export const IconSun = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const IconMoon = ({ className = "", size = 22 }: IconProps) => svg(size, className, <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />);
export const IconChat = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <path d="M4 20l1.3-3.9A8 8 0 1 1 8 19l-4 1Z" />);
export const IconPlus = ({ className = "", size = 22 }: IconProps) => svg(size, className, <path d="M12 5v14M5 12h14" />, 2.6);
export const IconUser = ({ className = "", size = 20 }: IconProps) =>
  svg(size, className, <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
export const IconShield = ({ className = "", size = 20 }: IconProps) => svg(size, className, <path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6l-8-3Z" />);
export const IconText = ({ className = "", size = 22 }: IconProps) =>
  svg(size, className, <><path d="M3 19 8 6l5 13" /><path d="M4.8 14.5h6.4" /><path d="M14 19l3.5-8 3.5 8" /><path d="M15.2 16.5h4.6" /></>);

export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const hid = useId();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "Tab" && ref.current) {
        // Fokus tetap di dalam lembar.
        const f = Array.from(ref.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input,select,textarea,summary,[tabindex]:not([tabindex='-1'])"));
        if (f.length === 0) return;
        const first = f[0]!;
        const last = f[f.length - 1]!;
        if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, []);
  return (
    <div className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" style={{ background: "rgb(20 20 18 / .55)" }} onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hid}
        onClick={(e) => e.stopPropagation()}
        className="sheet-panel card w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-b-none px-5 pt-3 outline-none sm:rounded-b-[18px]"
      >
        <div aria-hidden className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-line sm:hidden" />
        <div className="mb-3 flex items-start justify-between gap-2">
          <h2 id={hid} className="pt-2 font-serif text-[1.4rem] font-semibold leading-tight">{title}</h2>
          <button type="button" className="icon-btn -mr-2" aria-label="Tutup" onClick={onClose}><IconClose /></button>
        </div>
        {children}
        {footer}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children, live = true }: { tone?: "info" | "warn" | "error"; children: ReactNode; live?: boolean }) {
  const c = tone === "error" ? "bg-danger-soft text-danger" : tone === "warn" ? "bg-gold-soft text-gold" : "bg-green-soft text-green";
  const role = !live ? undefined : tone === "error" ? "alert" : "status";
  return (
    <div role={role} className={`rounded-xl px-4 py-3 font-bold ${c}`}>
      {children}
    </div>
  );
}

export function Page({ children, wide = false, className = "" }: { children: ReactNode; wide?: boolean; className?: string }) {
  return <main id="isi" className={`mx-auto w-full ${wide ? "max-w-3xl" : "max-w-xl"} px-4 pb-28 pt-4 ${className}`}>{children}</main>;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skel ${className}`} />;
}

export type ToastData = { text: string; undo?: () => Promise<unknown>; action?: { label: string; href: string } } | null;

export function Toast({ toast, onClose, raised = false }: { toast: ToastData; onClose: () => void; raised?: boolean }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => closeRef.current(), toast.undo ? 10000 : 6000);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <div aria-live="polite" className={`pointer-events-none fixed inset-x-0 z-40 px-3 ${raised ? "bottom-24" : "bottom-4"}`} style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
      {toast && (
        <div className="toast pointer-events-auto mx-auto flex max-w-md items-center gap-2 rounded-2xl py-2 pl-4 pr-2 shadow-lg" style={{ background: "var(--ink)", color: "var(--bg)" }}>
          <span className="flex-1 py-1 font-bold">{toast.text}</span>
          {toast.undo && (
            <button className="min-h-12 rounded-xl px-3 font-bold underline underline-offset-4" onClick={async () => { const u = toast.undo!; onClose(); await u(); }}>Urungkan</button>
          )}
          {toast.action && (
            <a className="min-h-12 rounded-xl px-3 font-bold underline underline-offset-4 inline-flex items-center" href={toast.action.href}>{toast.action.label}</a>
          )}
          <button className="icon-btn" style={{ color: "var(--bg)" }} aria-label="Tutup pesan" onClick={onClose}><IconClose size={20} /></button>
        </div>
      )}
    </div>
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export const waLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

/**
 * Bagikan lewat menu berbagi bawaan HP bila ada; jika tidak, buka WhatsApp.
 * Mengembalikan "shared" | "wa" | "cancel".
 */
export async function shareText(text: string, title?: string): Promise<"shared" | "wa" | "cancel"> {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }) : null;
  const mobile = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  if (nav?.share && mobile) {
    try {
      await nav.share({ text, title });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "cancel";
    }
  }
  window.open(waLink(text), "_blank", "noopener,noreferrer");
  return "wa";
}
