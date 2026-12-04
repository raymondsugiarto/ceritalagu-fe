"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { affiliateAdminApi, type AdminAffiliateDetail } from "@/lib/affiliate-api";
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
  commission_percent: z
    .string()
    .regex(/^\d{1,3}$/, "Isi angka 0–30")
    .refine((v) => Number(v) <= 30, "Maksimal 30%"),
  discount_percent: z.string().regex(/^(100|[1-9]\d?)$/, "Isi potongan 1 sampai 100 persen"),
  note: z.string().max(500, "Maksimal 500 karakter"),
});
type Values = z.infer<typeof schema>;
type Field = keyof Values;

interface TermsDialogProps {
  affiliate: AdminAffiliateDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Edit commission %, buyer discount and the admin note. Past commissions keep their % snapshot. */
export function TermsDialog({ affiliate, open, onOpenChange, onSaved }: TermsDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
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
    reset({
      commission_percent: String(affiliate.effective_percent),
      discount_percent: String(affiliate.discount_percent),
      note: affiliate.note,
    });
  }, [open, affiliate, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      await affiliateAdminApi.update(affiliate.id, {
        commission_percent: Number(v.commission_percent),
        // A discount only exists once a voucher does (after approval).
        discount_percent: affiliate.voucher_id ? Number(v.discount_percent) : undefined,
        note: v.note.trim(),
      });
      toast.success("Perubahan disimpan");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if (field in schema.shape) setError(field as Field, { type: "server", message });
        }
      } else {
        setServerError(errorMessage(err, "Perubahan belum bisa disimpan."));
      }
    }
  }

  const fieldProps = (name: Field) => ({
    id: `aff-terms-${name}`,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `aff-terms-${name}-error` : undefined,
  });
  const fieldError = (name: Field) => (
    <FieldError id={`aff-terms-${name}-error`}>{errors[name]?.message}</FieldError>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ubah ketentuan {affiliate.code}</DialogTitle>
          <DialogDescription>
            Komisi baru hanya berlaku untuk penjualan berikutnya. Komisi yang sudah tercatat tidak
            berubah.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="aff-terms-commission_percent">Komisi (%)</Label>
              <Input
                {...fieldProps("commission_percent")}
                inputMode="numeric"
                {...register("commission_percent")}
              />
              {fieldError("commission_percent")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="aff-terms-discount_percent">Potongan pembeli (%)</Label>
              <Input
                {...fieldProps("discount_percent")}
                inputMode="numeric"
                disabled={!affiliate.voucher_id}
                {...register("discount_percent")}
              />
              {fieldError("discount_percent")}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-terms-note">Catatan admin</Label>
            <Input {...fieldProps("note")} {...register("note")} />
            {fieldError("note")}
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
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
