import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";

export default async function Page({ params }: { params: Promise<{ n: string }> }) {
  const num = Number((await params).n);
  if (!Number.isInteger(num) || num < 1 || num > 30) notFound();
  return <Reader n={num} />;
}
