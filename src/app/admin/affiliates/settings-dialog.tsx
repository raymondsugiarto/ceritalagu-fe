"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { affiliateAdminApi, type ProgramSettings } from "@/lib/affiliate-api";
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

// Mirrors the backend rules; the server stays the source of truth.
const schema = z.object({
  enabled: z.boolean(),
  default_commission_percent: z
    .string()
    .regex(/^\d{1,3}$/, "Isi angka 0–30")
    .refine((v) => Number(v) <= 30, "Maksimal 30%"),
  default_discount_percent: z.string().regex(/^(100|[1-9]\d?)$/, "Isi potongan 1 sampai 100 persen"),
});
type Values = z.infer<typeof schema>;
type Field = keyof Values;
const FIELDS: readonly Field[] = ["default_commission_percent", "default_discount_percent"];

interface SettingsDialogProps {
  settings: ProgramSettings | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function SettingsDialog({ settings, open, onOpenChange, onSaved }: SettingsDialogProps) {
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
      enabled: settings?.enabled ?? true,
      default_commission_percent: String(settings?.default_commission_percent ?? 20),
      default_discount_percent: String(settings?.default_discount_percent ?? 10),
    });
  }, [open, settings, reset]);

  async function onSubmit(v: Values) {
    setServerError(null);
    try {
      await affiliateAdminApi.saveSettings({
        enabled: v.enabled,
        default_commission_percent: Number(v.default_commission_percent),
        default_discount_percent: Number(v.default_discount_percent),
      });
      toast.success("Pengaturan afiliasi disimpan");
      onOpenChange(false);
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if ((FIELDS as readonly string[]).includes(field))
            setError(field as Field, { type: "server", message });
        }
      } else {
        setServerError(errorMessage(err, "Pengaturan belum bisa disimpan."));
      }
    }
  }

  const fieldProps = (name: Field) => ({
    id: `aff-set-${name}`,
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `aff-set-${name}-error` : undefined,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Pengaturan program afiliasi</DialogTitle>
          <DialogDescription>
            Nilai default untuk afiliasi baru. Komisi yang sudah tercatat tidak berubah.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="aff-set-default_commission_percent">Komisi default (%)</Label>
              <Input
                {...fieldProps("default_commission_percent")}
                inputMode="numeric"
                {...register("default_commission_percent")}
              />
              <FieldError id="aff-set-default_commission_percent-error">
                {errors.default_commission_percent?.message}
              </FieldError>
            </div>
            <div className="space-y-2">
              <Label htmlFor="aff-set-default_discount_percent">Potongan pembeli (%)</Label>
              <Input
                {...fieldProps("default_discount_percent")}
                inputMode="numeric"
                {...register("default_discount_percent")}
              />
              <FieldError id="aff-set-default_discount_percent-error">
                {errors.default_discount_percent?.message}
              </FieldError>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" {...register("enabled")} />
            Pendaftaran afiliasi dibuka
          </label>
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
