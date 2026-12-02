import { useTranslations } from "next-intl";
import { ChevronDownIcon } from "lucide-react";
import { SectionHeading } from "@/components/landing/how-it-works";

interface AffiliateFaqProps {
  /** Already filled with the live numbers; the same list feeds the FAQPage JSON-LD. */
  faqs: { q: string; a: string }[];
}

/** FAQ as native <details>, so answers stay in the HTML for crawlers. */
export function AffiliateFaq({ faqs }: AffiliateFaqProps) {
  const t = useTranslations("affiliateLanding.faq");
  return (
    <section id="faq" className="scroll-mt-20 bg-muted/30 py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
        <div className="mt-10 divide-y rounded-2xl border bg-card shadow-sm">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                <h3>{f.q}</h3>
                <ChevronDownIcon
                  className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
