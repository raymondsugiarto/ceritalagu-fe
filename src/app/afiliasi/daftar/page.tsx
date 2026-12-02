import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AfiliasiShell, highlight } from "../afiliasi-shell";
import { SignUpForm } from "./sign-up-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata.affiliateSignUp");
  return {
    title: t("title"),
    description: t("description"),
    alternates: { canonical: "/afiliasi/daftar" },
  };
}

export default async function AffiliateSignUpPage() {
  const t = await getTranslations("affiliate.signUp");
  return (
    <AfiliasiShell eyebrow={t("eyebrow")} title={t.rich("title", { highlight })} intro={t("body")}>
      <SignUpForm />
    </AfiliasiShell>
  );
}
