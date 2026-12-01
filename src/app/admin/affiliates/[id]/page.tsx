import type { Metadata } from "next";
import { AffiliateDetailView } from "../affiliate-detail-view";

export const metadata: Metadata = { title: "Detail afiliasi" };

export default async function AffiliateDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AffiliateDetailView id={id} />;
}
