import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AfiliasiShell, highlight } from "../afiliasi-shell";
import { SignInForm } from "./sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t("affiliateSignIn"),
    alternates: { canonical: "/afiliasi/masuk" },
    robots: { index: false },
  };
}

export default async function AffiliateSignInPage() {
  const t = await getTranslations("affiliate.signIn");
  return (
    <AfiliasiShell eyebrow={t("eyebrow")} title={t.rich("title", { highlight })} intro={t("body")}>
      <SignInForm />
    </AfiliasiShell>
  );
}
