import type { Metadata } from "next";
import { Yasin } from "@/components/Yasin";
import { validId } from "@/lib/service";

export const metadata: Metadata = { title: "Surah Yasin" };
type Props = { searchParams: Promise<{ k?: string }> };

export default async function Page({ searchParams }: Props) {
  const { k } = await searchParams;
  return <Yasin khatamanId={validId(k) ? k : undefined} />;
}
