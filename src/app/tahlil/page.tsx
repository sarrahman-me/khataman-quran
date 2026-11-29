import type { Metadata } from "next";
import { TahlilPage } from "@/components/DoaPages";
export const metadata: Metadata = { title: "Tahlil" };
export default function Page() {
  return <TahlilPage />;
}
