"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { affiliateApi, type CommissionStatus, type MeOutput } from "@/lib/affiliate-api";
import { IDR_FORMAT } from "@/lib/payment-api";
import { SITE } from "@/lib/site";
import { useApiError } from "@/hooks/use-api-error";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { BankForm } from "./bank-form";

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "ok"; me: MeOutput }
  | { kind: "error"; message: string };

const CARD = "rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8";

/** The `/afiliasi/dashboard` body. Signed out (401) goes to the sign-in page. */
export function AffiliateView() {
  const t = useTranslations("affiliate");
  const { errorText } = useApiError();
  const router = useRouter();
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState({ kind: "loading" });
    affiliateApi
      .me(ctrl.signal)
      .then((me) => !ctrl.signal.aborted && setState({ kind: "ok", me }))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        if (err instanceof ApiError && err.status === 401) setState({ kind: "signed-out" });
        else setState({ kind: "error", message: errorText(err, { fallback: t("loadFailed") }) });
      });
    return () => ctrl.abort();
  }, [attempt]);

  React.useEffect(() => {
    if (state.kind === "signed-out") router.replace("/afiliasi/masuk");
  }, [state.kind, router]);

  switch (state.kind) {
    case "loading":
    // Signed out: the effect above is already redirecting to the sign-in page.
    case "signed-out":
      return (
        <div className={cn(CARD, "flex items-center gap-2 text-muted-foreground")} role="status">
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          {t("loading")}
        </div>
      );
    case "error":
      return (
        <section className={CARD}>
          <FieldError role="alert">{state.message}</FieldError>
          <Button variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>
            {t("retry")}
          </Button>
        </section>
      );
    case "ok":
      return <Dashboard me={state.me} onChange={(next) => setState({ kind: "ok", me: next })} />;
  }
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const t = useTranslations("affiliate.active");
  const [copied, setCopied] = React.useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <code className="rounded-lg bg-muted px-2.5 py-1 font-mono text-sm break-all">{value}</code>
      <Button type="button" variant="outline" size="sm" onClick={copy}>
        {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
        {copied ? t("copied") : t("copy")}
      </Button>
    </div>
  );
}

function Dashboard({ me, onChange }: { me: MeOutput; onChange: (me: MeOutput) => void }) {
  const t = useTranslations("affiliate");
  const format = useFormatter();
  const router = useRouter();
  const [editingBank, setEditingBank] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const idr = (n: number) => format.number(n, IDR_FORMAT);
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });
  const link = me.link ?? `${SITE.url}/?kode=${encodeURIComponent(me.code)}`;
  const totals = me.totals ?? { sales: 0, sales_amount: 0, unpaid: 0, paid: 0 };
  const statusLabel = (s: CommissionStatus) => t(`active.status.${s}`);

  const suspended = me.status === "suspended";

  async function signOut() {
    setSigningOut(true);
    try {
      await affiliateApi.signOut();
      router.replace("/afiliasi/masuk");
    } catch {
      toast.error(t("signOutFailed"));
      setSigningOut(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {me.name} · <span className="font-mono">{me.username}</span>
        </p>
        <Button type="button" variant="outline" size="sm" onClick={signOut} disabled={signingOut}>
          {signingOut && <Loader2Icon className="animate-spin" aria-hidden />}
          {t("signOut")}
        </Button>
      </div>
      {suspended && (
        <section className={CARD} role="status">
          <h2 className="text-xl font-semibold">{t("suspended.title")}</h2>
          <p className="mt-2 text-muted-foreground">{t("suspended.body")}</p>
        </section>
      )}
      <section className={cn(CARD, "space-y-4")}>
        {!suspended && (
          <>
            <CopyRow label={t("active.codeLabel")} value={me.code} />
            <CopyRow label={t("active.linkLabel")} value={link} />
            <p className="text-sm text-muted-foreground">
              {t("active.perks", {
                discount: `${me.discount_percent ?? 0}%`,
                percent: me.commission_percent ?? 0,
              })}
            </p>
          </>
        )}
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            { label: t("active.sales"), value: String(totals.sales) },
            { label: t("active.unpaid"), value: idr(totals.unpaid) },
            { label: t("active.paid"), value: idr(totals.paid) },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border bg-background/60 p-4">
              <dt className="text-xs text-muted-foreground">{item.label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={cn(CARD, "space-y-3")}>
        <h2 className="text-lg font-semibold">{t("active.commissionsTitle")}</h2>
        {me.commissions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("active.commissionsEmpty")}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("active.colDate")}</TableHead>
                <TableHead className="text-right">{t("active.colPaid")}</TableHead>
                <TableHead className="text-right">{t("active.colCommission")}</TableHead>
                <TableHead>{t("active.colStatus")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {me.commissions.map((c, i) => (
                <TableRow key={`${c.date}-${i}`}>
                  <TableCell>{date(c.date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{idr(c.amount_paid)}</TableCell>
                  <TableCell className="text-right tabular-nums">{idr(c.commission)}</TableCell>
                  <TableCell>{statusLabel(c.status)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <section className={cn(CARD, "space-y-3")}>
        <h2 className="text-lg font-semibold">{t("active.payoutsTitle")}</h2>
        {me.payouts.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("active.payoutsEmpty")}</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("active.colDate")}</TableHead>
                <TableHead className="text-right">{t("active.colAmount")}</TableHead>
                <TableHead>{t("active.colReference")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {me.payouts.map((p, i) => (
                <TableRow key={`${p.date}-${i}`}>
                  <TableCell>{date(p.date)}</TableCell>
                  <TableCell className="text-right tabular-nums">{idr(p.amount)}</TableCell>
                  <TableCell>{p.reference}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <section className={cn(CARD, "space-y-3")}>
        <h2 className="text-lg font-semibold">{t("bank.title")}</h2>
        {me.bank_account_masked ? (
          <p className="text-sm text-muted-foreground">
            {me.bank_name} · {me.bank_account_masked} · {me.bank_account_holder}
          </p>
        ) : (
          <p
            role="status"
            className="rounded-2xl border border-highlight/40 bg-highlight/10 px-4 py-3 text-sm"
          >
            {t("bank.empty")}
          </p>
        )}
        {editingBank ? (
          <BankForm
            me={me}
            onCancel={() => setEditingBank(false)}
            onSaved={(next) => {
              setEditingBank(false);
              // PUT returns no commissions/payouts; keep what is on screen.
              onChange({ ...me, ...next, commissions: me.commissions, payouts: me.payouts });
            }}
          />
        ) : (
          <Button
            variant={me.bank_account_masked ? "outline" : "default"}
            onClick={() => setEditingBank(true)}
          >
            {me.bank_account_masked ? t("bank.change") : t("bank.add")}
          </Button>
        )}
      </section>
    </div>
  );
}
