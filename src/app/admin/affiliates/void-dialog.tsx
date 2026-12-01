"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { affiliateAdminApi, type AdminCommission } from "@/lib/affiliate-api";
import { formatIDR } from "@/lib/payment-api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface VoidDialogProps {
  commission: AdminCommission | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
}

/** Cancels an unpaid commission; the backend requires a reason. */
export function VoidDialog({ commission, open, onOpenChange, onDone }: VoidDialogProps) {
  const [reason, setReason] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setReason("");
    setError(null);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!commission) return;
    if (!reason.trim()) {
      setError("Isi alasan pembatalan");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await affiliateAdminApi.voidCommission(commission.id, reason.trim());
      toast.success("Komisi dibatalkan");
      onOpenChange(false);
      onDone();
    } catch (err) {
      setError(errorMessage(err, "Komisi belum bisa dibatalkan."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Batalkan komisi?</DialogTitle>
          <DialogDescription>
            Komisi {commission ? formatIDR(commission.commission) : ""}
            {commission?.invoice_number && ` (${commission.invoice_number})`} tidak akan dibayarkan.
            Tindakan ini tidak bisa dibatalkan.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="aff-void-reason">Alasan</Label>
            <Input
              id="aff-void-reason"
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={!!error}
              placeholder="mis. penipuan, refund manual"
            />
          </div>
          <FieldError role="alert">{error}</FieldError>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={submitting}>
              {submitting && <Loader2Icon className="animate-spin" aria-hidden />}
              Batalkan komisi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
