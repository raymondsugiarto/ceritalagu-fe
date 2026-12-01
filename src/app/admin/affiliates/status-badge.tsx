import type { AffiliateStatus, CommissionStatus } from "@/lib/affiliate-api";
import { cn } from "@/lib/utils";

const AFFILIATE: Record<AffiliateStatus, { label: string; className: string }> = {
  pending: { label: "Menunggu", className: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  active: { label: "Aktif", className: "bg-primary/10 text-primary" },
  rejected: { label: "Ditolak", className: "bg-muted text-muted-foreground" },
  suspended: { label: "Nonaktif", className: "bg-destructive/10 text-destructive" },
};

const COMMISSION: Record<CommissionStatus, { label: string; className: string }> = {
  unpaid: {
    label: "Belum dibayar",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  paid: { label: "Sudah dibayar", className: "bg-primary/10 text-primary" },
  void: { label: "Dibatalkan", className: "bg-muted text-muted-foreground" },
};

function Pill({ label, className }: { label: string; className: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", className)}>
      {label}
    </span>
  );
}

export function AffiliateStatusBadge({ status }: { status: AffiliateStatus }) {
  return <Pill {...AFFILIATE[status]} />;
}

export function CommissionStatusBadge({ status }: { status: CommissionStatus }) {
  return <Pill {...COMMISSION[status]} />;
}
