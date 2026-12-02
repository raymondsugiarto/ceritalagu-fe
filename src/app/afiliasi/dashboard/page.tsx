import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AfiliasiShell, highlight } from "../afiliasi-shell";
import { AffiliateView } from "./affiliate-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("affiliateDashboard"),
    alternates: { canonical: "/afiliasi/dashboard" },
    robots: { index: false },
  };
}

export default async function AffiliateDashboardPage() {
  const t = await getTranslations("affiliate.dashboard");
  return (
    <AfiliasiShell eyebrow={t("eyebrow")} title={t.rich("title", { highlight })} intro={t("intro")}>
      <AffiliateView />
    </AfiliasiShell>
  );
}
