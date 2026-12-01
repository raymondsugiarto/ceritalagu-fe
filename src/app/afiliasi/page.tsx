import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { AffiliateView } from "./affiliate-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.affiliate");
  return {
    title: t("title"),
    description: t("description"),
    alternates: { canonical: "/afiliasi" },
  };
}

export default function AffiliatePage() {
  const t = useTranslations("affiliate");
  return (
    <>
      <SiteHeader />
      <main className="relative overflow-clip">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
        </div>
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 md:py-20">
          <header>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">
              {t("eyebrow")}
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
              {t.rich("title", {
                highlight: (chunks) => (
                  <span className="bg-linear-to-r from-primary via-highlight to-sunset bg-clip-text text-transparent">
                    {chunks}
                  </span>
                ),
              })}
            </h1>
            <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{t("intro")}</p>
          </header>
          <AffiliateView />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
