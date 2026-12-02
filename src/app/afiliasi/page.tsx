import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { alt as ogAlt, size as ogSize } from "@/app/opengraph-image";
import { AffiliateFaq } from "@/components/affiliate-landing/affiliate-faq";
import { AffiliateFinalCta } from "@/components/affiliate-landing/affiliate-final-cta";
import { AffiliateHero } from "@/components/affiliate-landing/affiliate-hero";
import {
  AffiliateAudience,
  AffiliateExample,
  AffiliatePayout,
  AffiliateSteps,
} from "@/components/affiliate-landing/affiliate-sections";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { AFFILIATE_FAQS, programValues } from "@/lib/affiliate-program";
import { IDR_FORMAT } from "@/lib/payment-api";
import { affiliateJsonLd, serializeJsonLd } from "@/lib/seo/json-ld";
import { getProgramFacts } from "@/lib/server-api";
import { SITE } from "@/lib/site";

// Rendered per request, never at build time (the build cannot reach the API and would freeze the
// fallback numbers). getProgramFacts' fetch is cached for an hour, but a failed fetch is not, so
// real numbers stay cached and fallback numbers are retried on the next request.
export const dynamic = "force-dynamic";

const PATH = "/afiliasi";

/** The site-wide share card from src/app/opengraph-image.tsx. */
const OG_IMAGE = {
  url: "/opengraph-image",
  width: ogSize.width,
  height: ogSize.height,
  alt: ogAlt,
};

/** Live facts + the translator and formatted values every part of the page uses. */
async function loadPage() {
  const [facts, t, format, locale] = await Promise.all([
    getProgramFacts(),
    getTranslations("affiliateLanding"),
    getFormatter(),
    getLocale(),
  ]);
  const host = SITE.url.replace(/^https?:\/\//, "");
  const values = programValues(
    facts,
    (n) => format.number(n, IDR_FORMAT),
    `${host}/?kode=${t("steps.linkCode")}`,
  );
  return { facts, t, values, locale };
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, values } = await loadPage();
  const title = t("metaTitle", values);
  const description = t("metaDescription", values);
  return {
    // Absolute: the brand is already in the title.
    title: { absolute: title },
    description,
    alternates: { canonical: PATH },
    openGraph: {
      title,
      description,
      url: PATH,
      type: "website",
      // Setting openGraph here replaces the root one, so point back at the root share image.
      images: [OG_IMAGE],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

export default async function AffiliateLandingPage() {
  const { facts, t, values, locale } = await loadPage();
  const faqs = AFFILIATE_FAQS.map((k) => ({
    q: t(`faq.items.${k}.q`),
    a: t(`faq.items.${k}.a`, values),
  }));
  const jsonLd = affiliateJsonLd({
    locale,
    path: PATH,
    name: t("breadcrumb"),
    title: t("metaTitle", values),
    description: t("metaDescription", values),
    homeLabel: t("breadcrumbHome"),
    faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        // Built from our own message files and numbers; serializeJsonLd escapes `<`.
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <SiteHeader />
      <main>
        <AffiliateHero values={values} enabled={facts.enabled} />
        <AffiliateSteps values={values} />
        <AffiliateExample values={values} />
        <AffiliateAudience />
        <AffiliatePayout />
        <AffiliateFaq faqs={faqs} />
        <AffiliateFinalCta enabled={facts.enabled} />
      </main>
      <SiteFooter />
    </>
  );
}
