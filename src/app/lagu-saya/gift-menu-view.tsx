"use client";

import * as React from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { CustomerShell } from "@/components/customer/customer-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApiError } from "@/hooks/use-api-error";
import { useCustomer } from "@/hooks/use-customer";
import { useGiftAnimations } from "@/lib/use-gift-animations";
import { AnimationPicker } from "@/components/gift/animation-picker";
import { WhatsAppShare } from "@/components/gift/whatsapp-share";
import {
  cleanPassCodeInput,
  passCodeProblem,
  giftApi,
  isValidPassCode,
  toGiftRows,
  type GiftOutput,
  type GiftRow,
} from "@/lib/gift-api";

/** Gift Menu: every purchased song, with its gift link, pass code and status. */
export function GiftMenuView() {
  const t = useTranslations("gift.menu");
  const format = useFormatter();
  const { errorText } = useApiError();
  const { state } = useCustomer();
  const [rows, setRows] = React.useState<GiftRow[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (state.kind !== "signed-in") return;
    let cancelled = false;
    giftApi.list().then(
      (list) => !cancelled && setRows(toGiftRows(list)),
      (err: unknown) => !cancelled && setError(errorText(err)),
    );
    return () => {
      cancelled = true;
    };
  }, [state.kind, errorText]);

  // Replace one row's gift after a create, code change or revoke.
  function updateGift(songId: string, gift: GiftOutput) {
    setRows(
      (prev) =>
        prev?.map((r) =>
          r.songId === songId
            ? {
                ...r,
                hasGift: true,
                giftId: gift.id,
                linkPath: gift.link_path,
                status: gift.status,
                hasPassCode: gift.has_pass_code,
                openedCount: gift.opened_count,
              }
            : r,
        ) ?? prev,
    );
  }

  return (
    <CustomerShell width="xl">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("intro")}</p>
      </header>

      {state.kind === "signed-out" && (
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground">{t("signInPrompt")}</p>
          <Link href="/login?next=/lagu-saya" className="font-medium text-primary">
            {t("signIn")}
          </Link>
        </div>
      )}

      {state.kind === "signed-in" && rows && rows.length === 0 && (
        <p className="text-muted-foreground">{t("empty")}</p>
      )}

      {state.kind === "signed-in" && error && <p className="text-muted-foreground">{error}</p>}

      {state.kind === "signed-in" && rows && rows.length > 0 && (
        <ul className="grid gap-4">
          {rows.map((row) => (
            <GiftRowCard
              key={row.songId}
              row={row}
              paidOn={format.dateTime(new Date(row.paidAt), { dateStyle: "medium" })}
              onChange={(gift) => updateGift(row.songId, gift)}
            />
          ))}
        </ul>
      )}
    </CustomerShell>
  );
}

function GiftRowCard({
  row,
  paidOn,
  onChange,
}: {
  row: GiftRow;
  paidOn: string;
  onChange: (gift: GiftOutput) => void;
}) {
  const t = useTranslations("gift.menu");
  const tCode = useTranslations("gift.passCodeError");
  const { errorText } = useApiError();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const animations = useGiftAnimations();
  const [animation, setAnimation] = React.useState(row.animationCode || "envelope");
  const [copied, setCopied] = React.useState(false);
  const link = row.linkPath ? `${window.location.origin}${row.linkPath}` : "";
  const active = row.hasGift && row.status === "active";

  async function run(action: () => Promise<GiftOutput>) {
    setBusy(true);
    setError(null);
    try {
      onChange(await action());
      setCode("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function revoke() {
    if (!row.giftId || !window.confirm(t("revokeConfirm"))) return;
    run(() => giftApi.revoke(row.giftId!));
  }

  return (
    <li className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{row.title}</h2>
          <p className="text-sm text-muted-foreground">{t("paidOn", { date: paidOn })}</p>
        </div>
        <span className="text-sm font-medium">
          {!row.hasGift ? t("statusNone") : active ? t("statusActive") : t("statusRevoked")}
        </span>
      </div>

      {!row.hasGift && (
        <Button
          disabled={busy}
          onClick={() => run(() => giftApi.create(row.songId))}
          className="w-fit"
        >
          {t("create")}
        </Button>
      )}

      {active && (
        <div className="flex flex-col gap-3">
          {row.hasPassCode ? (
            <>
              <p className="rounded-lg bg-muted px-3 py-2 font-mono text-sm break-all">{link}</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(link);
                    setCopied(true);
                  }}
                >
                  {copied ? t("copied") : t("copy")}
                </Button>
                <p className="text-sm text-muted-foreground">
                  {t("openedCount", { count: row.openedCount })}
                </p>
              </div>
              <WhatsAppShare link={link} />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noCodeYet")}</p>
          )}

          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!row.giftId || !isValidPassCode(code)) return;
              run(() => giftApi.setPassCode(row.giftId!, code, animation));
            }}
          >
            <div className="basis-full">
              <AnimationPicker
                label={t("animationLabel")}
                options={animations}
                value={animation}
                onChange={setAnimation}
                disabled={busy}
              />
            </div>
            <label className="flex flex-col gap-1 text-sm">
              {t("codeLabel")}
              <Input
                value={code}
                maxLength={5}
                autoComplete="off"
                className="w-40 font-mono tracking-[0.3em] uppercase"
                onChange={(e) => setCode(cleanPassCodeInput(e.target.value))}
              />
            </label>
            {passCodeProblem(code) && (
              <p role="alert" className="basis-full text-sm text-destructive">
                {passCodeProblem(code) === "chars" ? tCode("chars") : tCode("length")}
              </p>
            )}
            <Button type="submit" variant="outline" disabled={busy || !isValidPassCode(code)}>
              {row.hasPassCode ? t("changeCode") : t("saveCode")}
            </Button>
            <Button type="button" variant="ghost" disabled={busy} onClick={revoke}>
              {t("revoke")}
            </Button>
          </form>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
