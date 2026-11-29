import { notFound } from "next/navigation";
import { Reader } from "@/components/Reader";
import { validId } from "@/lib/service";

export default async function Page({ params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const num = Number(n);
  if (!validId(id) || !Number.isInteger(num) || num < 1 || num > 30) notFound();
  return <Reader n={num} khatamanId={id} />;
}
