"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon, EyeIcon, EyeOffIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import {
  affiliateAdminApi,
  type AdminAffiliateDetail,
  type AdminCommission,
  type ProgramSettings,
} from "@/lib/affiliate-api";
import { formatDateTime } from "@/lib/format";
import { formatIDR } from "@/lib/payment-api";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { ConfirmDialog, type ConfirmRequest } from "@/components/admin/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApproveDialog } from "./approve-dialog";
import { PasswordDialog } from "./password-dialog";
import { PayoutDialog } from "./payout-dialog";
import { AffiliateStatusBadge, CommissionStatusBadge } from "./status-badge";
import { TermsDialog } from "./terms-dialog";
import { VoidDialog } from "./void-dialog";

type DetailState =
  | { kind: "loading" }
  | { kind: "ok"; item: AdminAffiliateDetail }
  | { kind: "error"; message: string };

/** The account number stays on screen only this long after "Tampilkan". */
const REVEAL_MS = 30_000;

/** Bank details changed after the last transfer (or there was none yet): check before paying. */
function bankChangedSinceLastPayout(a: AdminAffiliateDetail): boolean {
  if (!a.bank_updated_at) return false;
  if (!a.last_payout_at) return true;
  return new Date(a.bank_updated_at) > new Date(a.last_payout_at);
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function BankAccount({ affiliateId, masked }: { affiliateId: string; masked: string }) {
  // The full number lives only in this component, is dropped after REVEAL_MS and on unmount.
  const [revealed, setRevealed] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (revealed === null) return;
    const t = setTimeout(() => setRevealed(null), REVEAL_MS);
    return () => clearTimeout(t);
  }, [revealed]);

  async function reveal() {
    setLoading(true);
    try {
      setRevealed(await affiliateAdminApi.revealAccount(affiliateId));
    } catch (err) {
      toast.error(errorMessage(err, "Nomor rekening belum bisa ditampilkan."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <span className="font-mono">{revealed ?? masked}</span>
      {revealed === null ? (
        <Button type="button" size="sm" variant="outline" onClick={reveal} disabled={loading}>
          {loading ? <Loader2Icon className="animate-spin" aria-hidden /> : <EyeIcon aria-hidden />}
          Tampilkan
        </Button>
      ) : (
        <Button type="button" size="sm" variant="ghost" onClick={() => setRevealed(null)}>
          <EyeOffIcon aria-hidden />
          Sembunyikan
        </Button>
      )}
    </span>
  );
}

export function AffiliateDetailView({ id }: { id: string }) {
  const { state: auth, refresh: refreshAuth } = useAdminAuth();
  const canEdit = auth.kind === "signed-in" && auth.admin.role === "super_admin";
  const [state, setState] = React.useState<DetailState>({ kind: "loading" });
  const [settings, setSettings] = React.useState<ProgramSettings | null>(null);
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [payoutOpen, setPayoutOpen] = React.useState(false);
  const [termsOpen, setTermsOpen] = React.useState(false);
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [voiding, setVoiding] = React.useState<AdminCommission | null>(null);
  const [voidOpen, setVoidOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState<ConfirmRequest | null>(null);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const handleError = React.useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) void refreshAuth();
      return errorMessage(err, fallback);
    },
    [refreshAuth],
  );

  const abortRef = React.useRef<AbortController | null>(null);
  const fetchDetail = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const item = await affiliateAdminApi.get(id, ctrl.signal);
      if (!ctrl.signal.aborted) setState({ kind: "ok", item });
    } catch (err) {
      if (!ctrl.signal.aborted)
        setState({ kind: "error", message: handleError(err, "Afiliasi belum bisa dimuat.") });
    }
  }, [id, handleError]);

  React.useEffect(() => {
    if (!canEdit) return;
    setState({ kind: "loading" });
    void fetchDetail();
    affiliateAdminApi.getSettings().then(setSettings, () => {});
    return () => abortRef.current?.abort();
  }, [canEdit, fetchDetail]);

  if (!canEdit) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <h1 className="text-2xl font-semibold">Afiliasi</h1>
        <Card>
          <CardHeader>
            <CardTitle>Tidak ada akses</CardTitle>
            <CardDescription>Hanya super admin yang bisa mengelola afiliasi.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  function askSuspend(a: AdminAffiliateDetail) {
    setConfirm({
      title: `Nonaktifkan afiliasi ${a.name || a.user_name}?`,
      description:
        "Kode voucher berhenti bisa dipakai di checkout. Komisi yang sudah tercatat tetap bisa dibayar atau dibatalkan.",
      confirmLabel: "Nonaktifkan",
      destructive: true,
      onConfirm: async () => {
        try {
          await affiliateAdminApi.suspend(a.id);
          toast.success(`${a.code} dinonaktifkan`);
        } catch (err) {
          toast.error(handleError(err, "Afiliasi belum bisa dinonaktifkan."));
        }
        await fetchDetail();
      },
    });
    setConfirmOpen(true);
  }

  const back = (
    <Link
      href="/admin/affiliates"
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeftIcon className="size-4" aria-hidden />
      Semua afiliasi
    </Link>
  );

  if (state.kind === "loading") {
    return (
      <div className="mx-auto max-w-5xl space-y-4" aria-busy>
        {back}
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        {back}
        <p className="py-6 text-center text-sm text-destructive">{state.message}</p>
      </div>
    );
  }

  const a = state.item;
  const totals = a.totals ?? { sales: 0, sales_amount: 0, unpaid: 0, paid: 0 };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{a.name || a.user_name}</h1>
          <AffiliateStatusBadge status={a.status} />
        </div>
        <div className="flex flex-wrap gap-2">
          {a.status === "pending" && <Button onClick={() => setReviewOpen(true)}>Tinjau</Button>}
          {(a.status === "active" || a.status === "suspended") && (
            <Button variant="outline" onClick={() => setTermsOpen(true)}>
              Ubah komisi & diskon
            </Button>
          )}
          {a.status === "active" && (
            <Button variant="outline" onClick={() => askSuspend(a)}>
              Nonaktifkan
            </Button>
          )}
          <Button variant="outline" onClick={() => setPasswordOpen(true)}>
            Atur password
          </Button>
          <Button
            onClick={() => setPayoutOpen(true)}
            disabled={totals.unpaid <= 0 || !a.bank_account_masked}
            title={a.bank_account_masked ? undefined : "Afiliasi belum mengisi rekening"}
          >
            Tandai sudah ditransfer
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Row label="Username">
                {a.username ? <span className="font-mono">{a.username}</span> : "-"}
              </Row>
              <Row label="Nama">{a.name || a.user_name || "-"}</Row>
              <Row label="Email">{a.email || a.user_email || "-"}</Row>
              <Row label="Telepon">{a.phone || a.user_phone || "-"}</Row>
              <Row label="Kode">
                <span className="font-mono">{a.code}</span>
              </Row>
              <Row label="Komisi">
                {a.effective_percent}%{a.commission_percent === null && " (default)"}
              </Row>
              <Row label="Potongan pembeli">
                {a.voucher_id ? formatIDR(a.discount_amount) : "-"}
              </Row>
              <Row label="Promosi">{a.promo_channel || "-"}</Row>
              <Row label="Daftar">{formatDateTime(a.created_at)}</Row>
              {a.note && <Row label="Catatan admin">{a.note}</Row>}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rekening</CardTitle>
            {bankChangedSinceLastPayout(a) && (
              <CardDescription className="text-amber-700 dark:text-amber-400">
                Rekening diubah {formatDateTime(a.bank_updated_at!)}. Periksa sebelum mentransfer.
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            {!a.bank_account_masked ? (
              <p className="text-sm text-muted-foreground">
                Belum diisi. Afiliasi mengisi rekening sendiri di dashboard afiliasi; transfer baru
                bisa dicatat setelah rekening diisi.
              </p>
            ) : (
              <dl className="divide-y">
                <Row label="Bank">{a.bank_name}</Row>
                <Row label="Nomor">
                  <BankAccount key={a.id} affiliateId={a.id} masked={a.bank_account_masked} />
                </Row>
                <Row label="Atas nama">{a.bank_account_holder}</Row>
                {bankChangedSinceLastPayout(a) && (
                  <Row label="Status">
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                      Rekening diubah {formatDateTime(a.bank_updated_at!)}
                    </span>
                  </Row>
                )}
              </dl>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Penjualan</CardDescription>
            <CardTitle className="tabular-nums">{totals.sales}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Belum dibayar</CardDescription>
            <CardTitle className="tabular-nums">{formatIDR(totals.unpaid)}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Sudah dibayar</CardDescription>
            <CardTitle className="tabular-nums">{formatIDR(totals.paid)}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Komisi</CardTitle>
        </CardHeader>
        <CardContent>
          {a.commissions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Belum ada komisi.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead className="text-right">Dibayar pembeli</TableHead>
                  <TableHead className="text-right">Komisi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {a.commissions.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm">{formatDateTime(c.date)}</TableCell>
                    <TableCell className="font-mono text-xs">{c.invoice_number || "-"}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatIDR(c.amount_paid)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatIDR(c.commission)}
                      <span className="ml-1 text-xs text-muted-foreground">({c.percent}%)</span>
                    </TableCell>
                    <TableCell>
                      <CommissionStatusBadge status={c.status} />
                      {c.void_reason && (
                        <div className="mt-1 text-xs text-muted-foreground">{c.void_reason}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {c.status === "unpaid" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setVoiding(c);
                            setVoidOpen(true);
                          }}
                        >
                          Batalkan
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat transfer</CardTitle>
        </CardHeader>
        <CardContent>
          {a.payouts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Belum ada transfer.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead>Referensi</TableHead>
                  <TableHead>Rekening saat itu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {a.payouts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm">{formatDateTime(p.transferred_at)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatIDR(p.amount)}</TableCell>
                    <TableCell>{p.reference || "-"}</TableCell>
                    <TableCell className="text-sm">
                      {p.bank_name} <span className="font-mono">{p.bank_account_masked}</span> a.n.{" "}
                      {p.bank_account_holder}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ApproveDialog
        affiliate={a}
        settings={settings}
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        onDone={() => void fetchDetail()}
      />
      <PayoutDialog
        affiliate={a}
        open={payoutOpen}
        onOpenChange={setPayoutOpen}
        onSaved={() => void fetchDetail()}
      />
      <PasswordDialog affiliate={a} open={passwordOpen} onOpenChange={setPasswordOpen} />
      <TermsDialog
        affiliate={a}
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onSaved={() => void fetchDetail()}
      />
      <VoidDialog
        commission={voiding}
        open={voidOpen}
        onOpenChange={setVoidOpen}
        onDone={() => void fetchDetail()}
      />
      <ConfirmDialog request={confirm} open={confirmOpen} onOpenChange={setConfirmOpen} />
    </div>
  );
}
