"use client";
import Link from "next/link";
import { terisi, useDoa } from "./DoaBlock";

/** Tombol Tahlil hanya tampil jika teks tahlil sudah diisi. */
export function TahlilLink() {
  const { data } = useDoa();
  if (!data || !data.tahlil.bagian.some(terisi)) return null;
  return <Link className="btn btn-quiet" href="/tahlil">Tahlil</Link>;
}
