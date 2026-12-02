import { createTranslator } from "next-intl";
import { FAQS } from "@/components/landing/faq";
import { AFFILIATE_FAQS, programValues } from "@/lib/affiliate-program";
import { OCCASION_PAGES, occasionPath } from "@/lib/occasions";
import { formatIDR } from "@/lib/payment-api";
import { getProgramFactsWithSource } from "@/lib/server-api";
import { SITE } from "@/lib/site";
import id from "../../../messages/id.json";

// llms.txt (https://llmstxt.org): a plain summary AI assistants can read in one fetch, built from
// the same copy as the landing page so it never drifts from what visitors see.
// Rendered per request so a build without API access never freezes the fallback numbers; the API
// fetch itself is cached for an hour (failed fetches are not), and the response header below only
// allows downstream caching when the numbers are live.
export const dynamic = "force-dynamic";

/** "## Program Afiliasi": the same copy and live numbers as the /afiliasi landing page. */
async function affiliateSection(): Promise<{ text: string; live: boolean }> {
  const { facts, live } = await getProgramFactsWithSource();
  const t = createTranslator({ locale: "id", messages: id, namespace: "affiliateLanding" });
  const host = SITE.url.replace(/^https?:\/\//, "");
  const values = programValues(
    facts,
    (n) => formatIDR(n, "id-ID"),
    `${host}/?kode=${t("steps.linkCode")}`,
  );
  const steps = (["signUp", "share", "earn"] as const)
    .map(
      (k, i) => `${i + 1}. ${t(`steps.items.${k}.title`)}: ${t(`steps.items.${k}.body`, values)}`,
    )
    .join("\n");
  const faq = AFFILIATE_FAQS.map(
    (k) => `#### ${t(`faq.items.${k}.q`)}\n${t(`faq.items.${k}.a`, values)}`,
  ).join("\n\n");
  const why = (["commission", "support", "flexible", "free"] as const)
    .map((k) => `- ${t(`why.items.${k}.title`)}: ${t(`why.items.${k}.body`)}`)
    .join("\n");
  const status = facts.enabled ? "" : `\n\n${t("hero.closed")}`;

  const text = `## Program Afiliasi

${t("summary.body", values)}${status}

- [Program Afiliasi](${SITE.url}/afiliasi): penjelasan lengkap program afiliasi
- [Daftar Afiliasi](${SITE.url}/afiliasi/daftar): formulir pendaftaran afiliasi

### ${t("why.title")}

${why}

### ${t("steps.eyebrow")}

${steps}

### ${t("faq.title")}

${faq}`;
  return { text, live };
}

export async function GET() {
  const l = id.landing;
  const occasions = Object.values(l.marquee.occasions)
    .map((o) => o.replace(/^\P{L}+/u, "").trim())
    .join(", ");
  const steps = (["tell", "create", "listen"] as const)
    .map((k, i) => `${i + 1}. ${l.howItWorks.steps[k].title}: ${l.howItWorks.steps[k].body}`)
    .join("\n");
  const features = Object.values(l.features.items)
    .map((f) => `- ${f.title}: ${f.body}`)
    .join("\n");
  const occasionLinks = OCCASION_PAGES.map((o) => {
    const p = id.occasionPages.items[o.key];
    return `- [${p.name}](${SITE.url}${occasionPath(o.slug)}): ${p.metaDescription}`;
  }).join("\n");
  const faq = FAQS.map((k) => `### ${l.faq.items[k].q}\n${l.faq.items[k].a}`).join("\n\n");
  const { text: affiliate, live } = await affiliateSection();

  const body = `# ${SITE.name}

> ${id.metadata.description}

${SITE.name} (${SITE.url}) adalah layanan pembuatan lagu personal untuk pasar Indonesia. Pengguna menjawab 7 pertanyaan tentang orang tersayang, lalu menerima lagu utuh (lirik, aransemen, dan vokal) dalam genre pilihan. Preview bisa didengar gratis tanpa membuat akun; lagu versi penuh dibeli sekali per lagu dalam Rupiah. Lirik tersedia dalam Bahasa Indonesia dan Bahasa Inggris.

In English: ${SITE.name} turns answers to 7 questions about someone you love into a complete, original song in the genre you choose. Free preview without sign-up; the full song is a one-time purchase in Indonesian Rupiah.

## Cara kerja

${steps}

## Fitur

${features}

## Cocok untuk momen

${occasions}

## Halaman per momen

${occasionLinks}

## Pertanyaan umum

${faq}

${affiliate}

## Halaman penting

- [Buat lagu](${SITE.url}/create): mulai kuesioner 7 pertanyaan
- [Hubungi kami](${SITE.url}/kontak): ${SITE.supportEmail}
- [Syarat & Ketentuan](${SITE.url}/syarat-dan-ketentuan): harga, pembayaran (DOKU), pengembalian dana, data pribadi
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": live ? "public, max-age=3600" : "public, max-age=60",
    },
  });
}
