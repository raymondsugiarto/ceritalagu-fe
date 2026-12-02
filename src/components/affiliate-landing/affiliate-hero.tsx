import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowRightIcon, ClockIcon, GiftIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { ProgramValues } from "@/lib/affiliate-program";
import { cn } from "@/lib/utils";

interface AffiliateHeroProps {
  values: ProgramValues;
  /** false: registration is closed, so the sign-up button is replaced by a notice. */
  enabled: boolean;
}

const FACTS = [
  { key: "free", icon: GiftIcon },
  { key: "review", icon: ClockIcon },
] as const;

/**
 * Breadcrumb, the page's only h1 and the CTAs, centred. No commission or discount
 * numbers here (owner request): those live in the FAQ.
 */
export function AffiliateHero({ values, enabled }: AffiliateHeroProps) {
  const t = useTranslations("affiliateLanding");
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute top-40 -right-24 size-72 rounded-full bg-highlight/20 blur-3xl" />
      </div>
      <div className="mx-auto max-w-6xl px-4 pt-6 pb-16 md:pb-24">
        <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-foreground">
                {t("breadcrumbHome")}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-foreground">
              {t("breadcrumb")}
            </li>
          </ol>
        </nav>

        <div className="mx-auto mt-10 flex max-w-3xl flex-col items-center text-center">
          <p className="text-sm font-semibold tracking-wide text-highlight uppercase">
            {t("hero.eyebrow")}
          </p>
          <h1 className="mt-3 text-4xl leading-tight font-bold tracking-tight text-balance md:text-5xl">
            {t.rich("hero.title", { ...values, highlight })}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">
            {t("hero.body", values)}
          </p>

          {!enabled && (
            <p
              role="status"
              className="mt-6 max-w-xl rounded-2xl border border-highlight/40 bg-highlight/10 px-4 py-3 text-sm"
            >
              {t("hero.closed")}
            </p>
          )}

          <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {enabled && (
              <Link
                href="/afiliasi/daftar"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 rounded-full px-7 text-base shadow-lg shadow-primary/25",
                )}
              >
                {t("hero.ctaSignUp")}
                <ArrowRightIcon aria-hidden />
              </Link>
            )}
            <Link
              href="/afiliasi/masuk"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 rounded-full px-7 text-base",
              )}
            >
              {t("hero.ctaSignIn")}
            </Link>
          </div>

          <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {FACTS.map((f) => (
              <li key={f.key} className="flex items-center gap-1.5">
                <f.icon className="size-4 text-success" aria-hidden />
                {t(`hero.facts.${f.key}`)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function highlight(chunks: React.ReactNode) {
  return (
    <span className="bg-linear-to-r from-primary via-highlight to-sunset bg-clip-text text-transparent">
      {chunks}
    </span>
  );
}
