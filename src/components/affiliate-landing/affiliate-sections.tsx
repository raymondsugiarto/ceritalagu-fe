import { useTranslations } from "next-intl";
import {
  BadgePercentIcon,
  CoinsIcon,
  GiftIcon,
  HeadsetIcon,
  Music2Icon,
  Share2Icon,
  TargetIcon,
  UserPlusIcon,
  UsersIcon,
  VideoIcon,
} from "lucide-react";
import { SectionHeading } from "@/components/landing/how-it-works";
import type { ProgramValues } from "@/lib/affiliate-program";

interface ValuesProps {
  values: ProgramValues;
}

const STEPS = [
  { key: "signUp", icon: UserPlusIcon },
  { key: "share", icon: Share2Icon },
  { key: "earn", icon: CoinsIcon },
] as const;

/** Cara kerja: three numbered steps. */
export function AffiliateSteps({ values }: ValuesProps) {
  const t = useTranslations("affiliateLanding.steps");
  return (
    <section id="cara-kerja" className="scroll-mt-20 bg-muted/30 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.key} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="relative flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-highlight text-primary-foreground shadow-lg shadow-primary/25">
                <s.icon className="size-5" aria-hidden />
                <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border bg-background text-xs font-bold text-foreground">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-5 text-lg font-semibold">{t(`items.${s.key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t(`items.${s.key}.body`, values)}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const WHY = [
  { key: "commission", icon: BadgePercentIcon },
  { key: "support", icon: HeadsetIcon },
  { key: "flexible", icon: TargetIcon },
  { key: "free", icon: GiftIcon },
] as const;

/** Mengapa menjadi partner: four benefit cards. */
export function AffiliateWhy() {
  const t = useTranslations("affiliateLanding.why");
  return (
    <section id="keuntungan" className="scroll-mt-20 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w) => (
            <li key={w.key} className="rounded-2xl border bg-card p-6 shadow-sm">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-highlight text-primary-foreground shadow-lg shadow-primary/25">
                <w.icon className="size-5" aria-hidden />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{t(`items.${w.key}.title`)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t(`items.${w.key}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const AUDIENCE = [
  { key: "creators", icon: VideoIcon },
  { key: "vendors", icon: GiftIcon },
  { key: "community", icon: Music2Icon },
  { key: "friends", icon: UsersIcon },
] as const;

/** Cocok untuk: who the program suits. */
export function AffiliateAudience() {
  const t = useTranslations("affiliateLanding.audience");
  return (
    <section className="bg-muted/30 py-16 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
        <ul className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE.map((a) => (
            <li key={a.key} className="rounded-2xl border bg-card p-6 shadow-sm">
              <a.icon className="size-5 text-highlight" aria-hidden />
              <h3 className="mt-4 font-semibold">{t(`items.${a.key}.title`)}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t(`items.${a.key}.body`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
