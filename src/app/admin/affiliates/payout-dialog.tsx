"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { affiliateAdminApi, type AdminAffiliateDetail } from "@/lib/affiliate-api";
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

const schema = z.object({
  transferred_at: z.string().min(1, "Isi tanggal transfer"),
  reference: z.string().trim().max(200, "Maksimal 200 karakter"),
});
type Values = z.infer<typeof schema>;
type Field = keyof Values;

/** Today as YYYY-MM-DD in the admin's time zone, for <input type="date">. */
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface PayoutDialogProps {
  affiliate: AdminAffiliateDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Records a manual bank transfer for all of the affiliate's unpaid commissions. */
export function PayoutDialog({ affiliate, open, onOpenChange, onSaved }: PayoutDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const unpaid = affiliate.commissions.filter((c) => c.status === "unpaid");
  const total = unpaid.reduce((sum, c) => sum + c.commission, 0);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (!open) return;
    setServerError(null);
    reset({ transferred_at: today(), reference: "" });
  }, [open, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      await affiliateAdminApi.payout(affiliate.id, {
        commission_ids: unpaid.map((c) => c.id),
        transferred_at: new Date(`${v.transferred_at}T00:00:00`).toISOString(),
        reference: v.reference,
      });
      toast.success(`Transfer ${formatIDR(total)} dicatat`);
      onOpenChange(false);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if (field === "reference" || field === "transferred_at")
            setError(field as Field, { type: "server", message });
        }
      } else {
        setServerError(errorMessage(err, "Transfer belum bisa dicatat."));
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Tandai sudah ditransfer</DialogTitle>
          <DialogDescription>
            Catat transfer manual ke {affiliate.bank_name} {affiliate.bank_account_masked} a.n.{" "}
            {affiliate.bank_account_holder}. Transfer dilakukan sendiri di luar aplikasi.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="rounded-md border bg-muted/50 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{unpaid.length} komisi belum dibayar</span>
              <span className="font-semibold tabular-nums">{formatIDR(total)}</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-payout-date">Tanggal transfer</Label>
            <Input
              id="aff-payout-date"
              type="date"
              aria-invalid={!!errors.transferred_at}
              aria-describedby={errors.transferred_at ? "aff-payout-date-error" : undefined}
              {...register("transferred_at")}
            />
            <FieldError id="aff-payout-date-error">{errors.transferred_at?.message}</FieldError>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-payout-reference">Referensi</Label>
            <Input
              id="aff-payout-reference"
              placeholder="mis. nomor referensi bank"
              aria-invalid={!!errors.reference}
              aria-describedby={errors.reference ? "aff-payout-reference-error" : undefined}
              {...register("reference")}
            />
            <FieldError id="aff-payout-reference-error">{errors.reference?.message}</FieldError>
          </div>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting || unpaid.length === 0}>
              {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
              Tandai {formatIDR(total)} ditransfer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
