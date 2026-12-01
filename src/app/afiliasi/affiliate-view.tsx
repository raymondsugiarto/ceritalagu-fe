"use client";

import * as React from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { CheckIcon, CopyIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { affiliateApi, type CommissionStatus, type MeOutput } from "@/lib/affiliate-api";
import { IDR_FORMAT } from "@/lib/payment-api";
import { SITE } from "@/lib/site";
import { useApiError } from "@/hooks/use-api-error";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { RegisterForm } from "./register-form";

type State =
  | { kind: "loading" }
  | { kind: "signed-out" }
  | { kind: "unregistered" }
  | { kind: "ok"; me: MeOutput }
  | { kind: "error"; message: string };

const CARD = "rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8";

/** The `/afiliasi` page body; which card shows depends on the viewer's affiliate status. */
export function AffiliateView() {
  const t = useTranslations("affiliate");
  const { errorText } = useApiError();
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
        else if (err instanceof ApiError && err.status === 404) setState({ kind: "unregistered" });
        else setState({ kind: "error", message: errorText(err, { fallback: t("loadFailed") }) });
      });
    return () => ctrl.abort();
  }, [attempt]);

  switch (state.kind) {
    case "loading":
      return (
        <div className={cn(CARD, "flex items-center gap-2 text-muted-foreground")} role="status">
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          {t("loading")}
        </div>
      );
    case "signed-out":
      return (
        <section className={CARD}>
          <h2 className="text-xl font-semibold">{t("signedOut.title")}</h2>
          <p className="mt-2 text-muted-foreground">{t("signedOut.body")}</p>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>{t("how1")}</li>
            <li>{t("how2")}</li>
            <li>{t("how3")}</li>
          </ul>
          <Link
            href="/login?next=/afiliasi"
            className={cn(buttonVariants(), "mt-6 h-11 rounded-full px-6")}
          >
            {t("signedOut.cta")}
          </Link>
        </section>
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
    case "unregistered":
      return (
        <RegisterCard
          onRegistered={(me) => setState({ kind: "ok", me })}
          intro={<p className="text-sm text-muted-foreground">{t("register.body")}</p>}
        />
      );
    case "ok": {
      const { me } = state;
      if (me.status === "rejected") {
        return (
          <RegisterCard
            onRegistered={(next) => setState({ kind: "ok", me: next })}
            intro={
              <>
                <p className="font-medium">{t("register.rejectedTitle")}</p>
                <p className="text-sm text-muted-foreground">{t("register.rejectedBody")}</p>
              </>
            }
          />
        );
      }
      if (me.status === "pending") {
        return (
          <section className={CARD}>
            <h2 className="text-xl font-semibold">{t("pending.title")}</h2>
            <p className="mt-2 text-muted-foreground">{t("pending.body", { code: me.code })}</p>
          </section>
        );
      }
      return <Dashboard me={me} onChange={(next) => setState({ kind: "ok", me: next })} />;
    }
  }
}

function RegisterCard({
  onRegistered,
  intro,
}: {
  onRegistered: (me: MeOutput) => void;
  intro: React.ReactNode;
}) {
  const t = useTranslations("affiliate");
  const [open, setOpen] = React.useState<boolean | null>(null);

  // Registration can be switched off by the admin; the program endpoint is public.
  React.useEffect(() => {
    const ctrl = new AbortController();
    affiliateApi
      .program(ctrl.signal)
      .then((p) => !ctrl.signal.aborted && setOpen(p.enabled))
      // Unknown: show the form; the server still refuses if it is closed.
      .catch(() => !ctrl.signal.aborted && setOpen(true));
    return () => ctrl.abort();
  }, []);

  return (
    <section className={cn(CARD, "space-y-5")}>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{t("register.title")}</h2>
        {intro}
      </div>
      {open === false ? (
        <p className="text-muted-foreground">{t("closed")}</p>
      ) : (
        <RegisterForm onRegistered={onRegistered} />
      )}
    </section>
  );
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
  const [editingBank, setEditingBank] = React.useState(false);
  const idr = (n: number) => format.number(n, IDR_FORMAT);
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });
  const link = me.link ?? `${SITE.url}/?kode=${encodeURIComponent(me.code)}`;
  const totals = me.totals ?? { sales: 0, sales_amount: 0, unpaid: 0, paid: 0 };
  const statusLabel = (s: CommissionStatus) => t(`active.status.${s}`);

  const suspended = me.status === "suspended";

  return (
    <div className="space-y-6">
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
                discount: idr(me.discount_amount ?? 0),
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
        <p className="text-sm text-muted-foreground">
          {me.bank_name} · {me.bank_account_masked} · {me.bank_account_holder}
        </p>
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
          <Button variant="outline" onClick={() => setEditingBank(true)}>
            {t("bank.change")}
          </Button>
        )}
      </section>
    </div>
  );
}
