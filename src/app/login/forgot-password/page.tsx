import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ForgotPasswordView } from "./forgot-password-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.forgot");
  return { title: t("title"), robots: { index: false, follow: false } };
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordView />;
}
