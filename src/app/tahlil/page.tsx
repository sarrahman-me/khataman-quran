import type { Metadata } from "next";
import { TahlilPage } from "@/components/DoaPages";
import { validId } from "@/lib/service";

export const metadata: Metadata = { title: "Tahlil" };
type Props = { searchParams: Promise<{ k?: string }> };

export default async function Page({ searchParams }: Props) {
  const { k } = await searchParams;
  return <TahlilPage khatamanId={validId(k) ? k : undefined} />;
}
