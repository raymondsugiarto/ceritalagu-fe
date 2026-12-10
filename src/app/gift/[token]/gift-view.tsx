"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CustomerShell } from "@/components/customer/customer-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApiError } from "@/hooks/use-api-error";
import { ApiError } from "@/lib/api";
import { cleanPassCodeInput, giftApi, isValidPassCode, passCodeProblem, type GiftSongOutput } from "@/lib/gift-api";
import { GiftReveal } from "./gift-reveal";

type Phase = "loading" | "code" | "reveal" | "ready" | "notFound";

/** Recipient page: enter the pass code, then play the full song and read its lyrics. */
export function GiftView({ token }: { token: string }) {
  const t = useTranslations("gift.recipient");
  const tCode = useTranslations("gift.passCodeError");
  const { errorText } = useApiError();
  const [phase, setPhase] = React.useState<Phase>("loading");
  const [song, setSong] = React.useState<GiftSongOutput | null>(null);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // Already unlocked on this device (cookie still valid) → show the song; otherwise ask for the code.
  // A 404 means the link is gone or revoked.
  React.useEffect(() => {
    let cancelled = false;
    giftApi.get(token).then(
      (s) => {
        if (cancelled) return;
        setSong(s);
        setPhase("ready");
      },
      (err: unknown) => {
        if (cancelled) return;
        setPhase(err instanceof ApiError && err.status === 404 ? "notFound" : "code");
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isValidPassCode(code)) {
      setError(t("codeFormat"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await giftApi.open(token, code);
      setSong(await giftApi.get(token));
      setPhase("reveal");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <CustomerShell width="md" centered actions={<span />}>
      {phase === "loading" && <p className="text-center text-muted-foreground">{t("loading")}</p>}

      {phase === "notFound" && (
        <p className="text-center text-muted-foreground">{t("notFound")}</p>
      )}

      {phase === "code" && (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-muted-foreground">{t("codeHint")}</p>
          <Input
            aria-label={t("codeLabel")}
            aria-invalid={error ? true : undefined}
            value={code}
            maxLength={5}
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="ABC23"
            className="font-mono text-lg tracking-[0.3em] uppercase"
            onChange={(e) => setCode(cleanPassCodeInput(e.target.value))}
          />
          {passCodeProblem(code) && (
            <p role="alert" className="text-sm text-destructive">
              {passCodeProblem(code) === "chars" ? tCode("chars") : tCode("length")}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy || code.length !== 5}>
            {busy ? t("opening") : t("open")}
          </Button>
        </form>
      )}

      {phase === "reveal" && song && (
        <GiftReveal animation={song.animation_code || "envelope"} onDone={() => setPhase("ready")} />
      )}

      {phase === "ready" && song && (
        <section className="flex flex-col gap-6">
          <h1 className="text-2xl font-semibold">{song.title}</h1>
          <audio controls preload="metadata" src={giftApi.audioUrl(token)} className="w-full" />
          <a
            href={giftApi.audioUrl(token, { download: true })}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("download")}
          </a>
          <div>
            <h2 className="mb-2 text-lg font-semibold">{t("lyrics")}</h2>
            <pre className="font-sans text-base leading-relaxed whitespace-pre-wrap">{song.lyrics}</pre>
          </div>
        </section>
      )}
    </CustomerShell>
  );
}
