"use client";

import * as React from "react";
import Link from "next/link";
import { SettingsIcon } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import {
  affiliateAdminApi,
  type AdminAffiliateOutput,
  type AffiliateStatus,
  type ProgramSettings,
} from "@/lib/affiliate-api";
import { formatIDR } from "@/lib/payment-api";
import { cn } from "@/lib/utils";
import { useAdminAuth } from "@/components/admin/admin-auth-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { SettingsDialog } from "./settings-dialog";
import { AffiliateStatusBadge } from "./status-badge";

type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: AdminAffiliateOutput[] }
  | { kind: "error"; message: string };

type TabKey = "pending" | "active" | "closed";

const TABS: { key: TabKey; label: string; statuses: AffiliateStatus[] }[] = [
  { key: "pending", label: "Menunggu", statuses: ["pending"] },
  { key: "active", label: "Aktif", statuses: ["active"] },
  { key: "closed", label: "Ditolak/Nonaktif", statuses: ["rejected", "suspended"] },
];

export function AffiliatesView() {
  const { state: auth, refresh: refreshAuth } = useAdminAuth();
  const canEdit = auth.kind === "signed-in" && auth.admin.role === "super_admin";
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [settings, setSettings] = React.useState<ProgramSettings | null>(null);
  const [tab, setTab] = React.useState<TabKey>("pending");
  const [reviewing, setReviewing] = React.useState<AdminAffiliateOutput | null>(null);
  const [reviewOpen, setReviewOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const handleError = React.useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) void refreshAuth();
      return errorMessage(err, fallback);
    },
    [refreshAuth],
  );

  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      // One request for every status: the tabs filter it and the "Menunggu" count comes free.
      const items = await affiliateAdminApi.list(undefined, ctrl.signal);
      if (!ctrl.signal.aborted) setState({ kind: "ok", items });
    } catch (err) {
      if (!ctrl.signal.aborted)
        setState({ kind: "error", message: handleError(err, "Afiliasi belum bisa dimuat.") });
    }
  }, [handleError]);

  const fetchSettings = React.useCallback(() => {
    affiliateAdminApi.getSettings().then(setSettings, () => {});
  }, []);

  React.useEffect(() => {
    if (!canEdit) return;
    setState({ kind: "loading" });
    void fetchList();
    fetchSettings();
    return () => abortRef.current?.abort();
  }, [canEdit, fetchList, fetchSettings]);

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

  const all = state.kind === "ok" ? state.items : [];
  const current = TABS.find((t) => t.key === tab)!;
  const items = all.filter((a) => current.statuses.includes(a.status));
  const pendingCount = all.filter((a) => a.status === "pending").length;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Afiliasi</h1>
        <p className="text-sm text-muted-foreground">
          {settings
            ? `Pengaturan: komisi default ${settings.default_commission_percent}% · diskon ${formatIDR(settings.default_discount_amount)} · pendaftaran ${settings.enabled ? "dibuka" : "ditutup"}`
            : "Setujui pendaftar, atur komisi, dan catat transfer manual."}
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar afiliasi</CardTitle>
            <CardDescription>Penjualan = order lunas yang memakai kode afiliasi.</CardDescription>
          </div>
          <CardAction>
            <Button variant="outline" onClick={() => setSettingsOpen(true)}>
              <SettingsIcon aria-hidden />
              Pengaturan
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <div role="tablist" aria-label="Status afiliasi" className="flex gap-1 border-b">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  tab === t.key
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
                {t.key === "pending" && state.kind === "ok" && ` (${pendingCount})`}
              </button>
            ))}
          </div>

          {state.kind === "loading" && (
            <div className="space-y-2" aria-busy>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          )}
          {state.kind === "error" && (
            <p className="py-6 text-center text-sm text-destructive">{state.message}</p>
          )}
          {state.kind === "ok" && items.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Tidak ada afiliasi di tab ini.
            </p>
          )}
          {state.kind === "ok" && items.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Kode</TableHead>
                  <TableHead className="text-right">Penjualan</TableHead>
                  <TableHead className="text-right">Belum dibayar</TableHead>
                  <TableHead className="text-right">Sudah dibayar</TableHead>
                  <TableHead className="text-right">Komisi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell>
                      <div className="font-medium">{a.name || a.user_name}</div>
                      <div className="text-xs text-muted-foreground">{a.email || a.user_email}</div>
                      {tab === "closed" && (
                        <div className="mt-1">
                          <AffiliateStatusBadge status={a.status} />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono">{a.code}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {a.totals?.sales ?? 0}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatIDR(a.totals?.unpaid ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatIDR(a.totals?.paid ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {a.effective_percent}%
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {a.status === "pending" && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setReviewing(a);
                              setReviewOpen(true);
                            }}
                          >
                            Tinjau
                          </Button>
                        )}
                        <Link
                          href={`/admin/affiliates/${a.id}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          Detail
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ApproveDialog
        affiliate={reviewing}
        settings={settings}
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        onDone={() => void fetchList()}
      />
      <SettingsDialog
        settings={settings}
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onSaved={fetchSettings}
      />
    </div>
  );
}
