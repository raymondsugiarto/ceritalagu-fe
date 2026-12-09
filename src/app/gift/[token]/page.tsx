import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GiftView } from "./gift-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  // A gift is a private link to a song: never in search results.
  return { title: t("song"), robots: { index: false, follow: false } };
}

interface GiftPageProps {
  params: Promise<{ token: string }>;
}

export default async function GiftPage({ params }: GiftPageProps) {
  const { token } = await params;
  return <GiftView token={token} />;
}
