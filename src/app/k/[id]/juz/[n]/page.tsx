import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { validId } from "@/lib/service";

type Props = { params: Promise<{ id: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Juz ${(await params).n}` };
}

export default async function Page({ params }: Props) {
  const { id, n } = await params;
  const num = Number(n);
  if (!validId(id) || !Number.isInteger(num) || num < 1 || num > 30) notFound();
  return <Reader n={num} khatamanId={id} />;
}
