import * as React from "react";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";

interface AfiliasiShellProps {
  eyebrow: string;
  /** Rendered inside the `<h1>`; wrap the accent words in a highlight span. */
  title: React.ReactNode;
  intro?: string;
  children: React.ReactNode;
}

/** Page frame shared by the affiliate pages: site header and footer, glow, heading. */
export function AfiliasiShell({ eyebrow, title, intro, children }: AfiliasiShellProps) {
  return (
    <>
      <SiteHeader />
      <main className="relative overflow-clip">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
        </div>
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 md:py-20">
          <header>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">{title}</h1>
            {intro && (
              <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{intro}</p>
            )}
          </header>
          {children}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/** The accent span used in affiliate headings (`<highlight>` in the messages). */
export function highlight(chunks: React.ReactNode) {
  return (
    <span className="bg-linear-to-r from-primary via-highlight to-sunset bg-clip-text text-transparent">
      {chunks}
    </span>
  );
}
