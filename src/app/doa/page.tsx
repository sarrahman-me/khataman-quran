import type { Metadata } from "next";
import { DoaJenazahPage } from "@/components/DoaPages";
import { validId } from "@/lib/service";

export const metadata: Metadata = { title: "Doa untuk almarhum/almarhumah" };
type Props = { searchParams: Promise<{ k?: string; g?: string }> };

export default async function Page({ searchParams }: Props) {
  const { k, g } = await searchParams;
  return <DoaJenazahPage khatamanId={validId(k) ? k : undefined} gender={g === "L" || g === "P" ? g : undefined} />;
}
