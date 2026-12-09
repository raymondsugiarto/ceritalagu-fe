import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GiftMenuView } from "./gift-menu-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  // A customer's private list of songs and gift links: never in search results.
  return { title: t("song"), robots: { index: false, follow: false } };
}

export default function GiftMenuPage() {
  return <GiftMenuView />;
}
