"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApiError } from "@/hooks/use-api-error";
import { useCustomer } from "@/hooks/use-customer";
import {
  cleanPassCodeInput,
  giftApi,
  isValidPassCode,
  passCodeProblem,
  type GiftOutput,
} from "@/lib/gift-api";
import { useGiftAnimations } from "@/lib/use-gift-animations";
import { AnimationPicker } from "@/components/gift/animation-picker";
import { WhatsAppShare } from "@/components/gift/whatsapp-share";

// Demo (sample preview): no API calls, so the admin can show the flow on a sample that is not a customer song.
const DEMO_GIFT: GiftOutput = {
  id: "demo",
  song_id: "demo",
  token: "demo",
  link_path: "/gift/demo-link",
  status: "active",
  has_pass_code: false,
  animation_code: "envelope",
  opened_count: 0,
};

/** Send this paid song as a gift: create the link, then set its pass code. Shown only once unlocked. */
export function GiftPanel({ songId, demo = false }: { songId: string; demo?: boolean }) {
  const t = useTranslations("gift.panel");
  const tCode = useTranslations("gift.passCodeError");
  const { errorText } = useApiError();
  const { state } = useCustomer();
  const [gift, setGift] = React.useState<GiftOutput | null>(null);
  const [code, setCode] = React.useState("");
  const animations = useGiftAnimations();
  const [animation, setAnimation] = React.useState("envelope");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  if (state.kind === "loading" && !demo) return null;
  if (state.kind === "signed-out" && !demo) {
    return (
      <div className="rounded-2xl border border-border/60 p-4 text-sm">
        <p className="mb-2 text-muted-foreground">{t("signInPrompt")}</p>
        <Link
          href={`/login?next=${encodeURIComponent(`/songs/${songId}`)}`}
          className="font-medium text-primary"
        >
          {t("signIn")}
        </Link>
      </div>
    );
  }

  async function run(action: () => Promise<GiftOutput>) {
    setBusy(true);
    setError(null);
    try {
      setGift(await action());
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const link = gift ? `${window.location.origin}${gift.link_path}` : "";

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/60 p-4">
      {!gift && (
        <Button
          disabled={busy}
          onClick={() => run(() => (demo ? Promise.resolve(DEMO_GIFT) : giftApi.create(songId)))}
        >
          {busy ? t("sending") : t("send")}
        </Button>
      )}

      {gift && !gift.has_pass_code && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isValidPassCode(code)) return;
            run(() =>
              demo
                ? Promise.resolve({ ...gift, has_pass_code: true })
                : giftApi.setPassCode(gift.id, code, animation),
            );
          }}
        >
          <h3 className="font-semibold">{t("setCodeTitle")}</h3>
          <p className="text-sm text-muted-foreground">{t("setCodeHint")}</p>
          <Input
            aria-label={t("codeLabel")}
            value={code}
            maxLength={5}
            autoComplete="off"
            className="font-mono text-lg tracking-[0.3em] uppercase"
            onChange={(e) => setCode(cleanPassCodeInput(e.target.value))}
          />
          {passCodeProblem(code) && (
            <p role="alert" className="text-sm text-destructive">
              {passCodeProblem(code) === "chars" ? tCode("chars") : tCode("length")}
            </p>
          )}
          <AnimationPicker
            label={t("animationLabel")}
            options={animations}
            value={animation}
            onChange={setAnimation}
            disabled={busy}
          />
          <Button type="submit" disabled={busy || !isValidPassCode(code)}>
            {t("saveCode")}
          </Button>
        </form>
      )}

      {gift?.has_pass_code && (
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">{t("linkTitle")}</h3>
          <p className="rounded-lg bg-muted px-3 py-2 font-mono text-sm break-all">{link}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={copyLink}>
              {copied ? t("copied") : t("copy")}
            </Button>
            <Link href="/lagu-saya" className="text-sm font-medium text-primary">
              {t("manage")}
            </Link>
          </div>
          <WhatsAppShare link={link} />
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
