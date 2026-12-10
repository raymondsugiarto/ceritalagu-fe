"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildWhatsAppUrl, normalizeIdPhone } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

/**
 * Shares the gift link on WhatsApp with the message ready. The phone number is optional and only builds
 * the link: it is never sent to our server or stored.
 */
export function WhatsAppShare({ link }: { link: string }) {
  const t = useTranslations("gift.panel");
  const [phone, setPhone] = React.useState("");
  const trimmed = phone.trim();
  const normalized = trimmed === "" ? undefined : normalizeIdPhone(trimmed);
  const invalid = trimmed !== "" && normalized === null;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="whatsapp-phone">{t("phoneLabel")}</Label>
      <Input
        id="whatsapp-phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder={t("phonePlaceholder")}
        value={phone}
        aria-invalid={invalid}
        aria-describedby={invalid ? "whatsapp-phone-error" : undefined}
        onChange={(e) => setPhone(e.target.value)}
      />
      {invalid && (
        <p id="whatsapp-phone-error" role="alert" className="text-sm text-destructive">
          {t("phoneInvalid")}
        </p>
      )}
      <a
        href={
          invalid ? undefined : buildWhatsAppUrl(t("shareText", { link }), normalized ?? undefined)
        }
        target="_blank"
        rel="noopener noreferrer"
        aria-disabled={invalid}
        className={cn(
          buttonVariants({ variant: "outline" }),
          invalid && "pointer-events-none opacity-50",
        )}
      >
        {t("whatsapp")}
      </a>
    </div>
  );
}
