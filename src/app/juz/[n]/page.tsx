import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";

type Props = { params: Promise<{ n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Juz ${(await params).n}` };
}

export default async function Page({ params }: Props) {
  const num = Number((await params).n);
  if (!Number.isInteger(num) || num < 1 || num > 30) notFound();
  return <Reader n={num} />;
}
