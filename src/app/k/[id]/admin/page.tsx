import type { Metadata } from "next";
import { KhatamanView } from "@/components/KhatamanView";

export const metadata: Metadata = { title: "Admin khataman", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <KhatamanView id={id} adminMode />;
}
