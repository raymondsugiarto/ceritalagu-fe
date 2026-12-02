"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import {
  affiliateAdminApi,
  type AdminAffiliateOutput,
  type ProgramSettings,
} from "@/lib/affiliate-api";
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

// Blank percent / discount = use the program default.
const schema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9_-]{3,30}$/, "3–30 karakter: huruf, angka, - atau _")),
  commission_percent: z
    .string()
    .regex(/^(\d{1,3})?$/, "Isi angka 0–100")
    .refine((v) => v === "" || Number(v) <= 100, "Maksimal 100"),
  discount_amount: z.string().regex(/^\d*$/, "Isi potongan dalam Rupiah"),
  note: z.string().max(500, "Maksimal 500 karakter"),
});
type FormIn = z.input<typeof schema>;
type Values = z.output<typeof schema>;
type Field = keyof FormIn;
const FIELDS: readonly Field[] = ["code", "commission_percent", "discount_amount"];

interface ApproveDialogProps {
  affiliate: AdminAffiliateOutput | null;
  settings: ProgramSettings | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after approve or reject succeeded; the parent refetches. */
  onDone: () => void;
}

/** Review a pending affiliate: edit code / % / discount and approve, or reject with a note. */
export function ApproveDialog({
  affiliate,
  settings,
  open,
  onOpenChange,
  onDone,
}: ApproveDialogProps) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [rejecting, setRejecting] = React.useState(false);
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (!open) return;
    setServerError(null);
    setRejecting(false);
    reset({
      code: affiliate?.code ?? "",
      commission_percent: "",
      discount_amount: "",
      note: "",
    });
  }, [open, affiliate, reset]);

  async function onApprove(v: Values) {
    if (!affiliate) return;
    setServerError(null);
    try {
      await affiliateAdminApi.approve(affiliate.id, {
        code: v.code,
        commission_percent: v.commission_percent === "" ? undefined : Number(v.commission_percent),
        discount_amount: v.discount_amount === "" ? undefined : Number(v.discount_amount),
      });
      toast.success(`Afiliasi ${v.code} disetujui`);
      onOpenChange(false);
      onDone();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if ((FIELDS as readonly string[]).includes(field))
            setError(field as Field, { type: "server", message });
        }
      } else if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("code", { type: "server", message: err.message });
      } else {
        setServerError(errorMessage(err, "Afiliasi belum bisa disetujui."));
      }
    }
  }

  async function onReject() {
    if (!affiliate) return;
    setServerError(null);
    setRejecting(true);
    try {
      await affiliateAdminApi.reject(affiliate.id, getValues("note").trim());
      toast.success("Pendaftaran ditolak");
      onOpenChange(false);
      onDone();
    } catch (err) {
      setServerError(errorMessage(err, "Pendaftaran belum bisa ditolak."));
    } finally {
      setRejecting(false);
    }
  }

  const busy = isSubmitting || rejecting;
  const fieldProps = (name: Field) => ({
    id: `aff-approve-${name}`,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `aff-approve-${name}-error` : undefined,
  });
  const fieldError = (name: Field) => (
    <FieldError id={`aff-approve-${name}-error`}>{errors[name]?.message}</FieldError>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Tinjau pendaftaran {affiliate?.name || affiliate?.user_name}</DialogTitle>
          <DialogDescription>
            {affiliate?.email || affiliate?.user_email}
            {affiliate?.promo_channel && ` · Promosi: ${affiliate.promo_channel}`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onApprove)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="aff-approve-code">Kode voucher</Label>
            <Input
              {...fieldProps("code")}
              className="font-mono uppercase"
              spellCheck={false}
              {...register("code")}
            />
            {fieldError("code")}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="aff-approve-commission_percent">Komisi (%)</Label>
              <Input
                {...fieldProps("commission_percent")}
                inputMode="numeric"
                placeholder={
                  settings ? `Default ${settings.default_commission_percent}` : "Default"
                }
                {...register("commission_percent")}
              />
              {fieldError("commission_percent")}
            </div>
            <div className="space-y-2">
              <Label htmlFor="aff-approve-discount_amount">Potongan pembeli (Rp)</Label>
              <Input
                {...fieldProps("discount_amount")}
                inputMode="numeric"
                placeholder={
                  settings ? `Default ${formatIDR(settings.default_discount_amount)}` : "Default"
                }
                {...register("discount_amount")}
              />
              {fieldError("discount_amount")}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Kosongkan komisi atau potongan untuk memakai nilai default program.
          </p>
          <div className="space-y-2">
            <Label htmlFor="aff-approve-note">Catatan admin (dipakai saat menolak)</Label>
            <Input id="aff-approve-note" {...register("note")} />
          </div>
          <FieldError role="alert">{serverError}</FieldError>
          <DialogFooter>
            <Button type="button" variant="destructive" onClick={onReject} disabled={busy}>
              {rejecting && <Loader2Icon className="animate-spin" aria-hidden />}
              Tolak
            </Button>
            <Button type="submit" disabled={busy}>
              {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
              Setujui
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
