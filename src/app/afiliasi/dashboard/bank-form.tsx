"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import { affiliateApi, type MeOutput } from "@/lib/affiliate-api";
import { useApiError } from "@/hooks/use-api-error";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type T = (key: string) => string;

function createSchema(t: T) {
  return z.object({
    bank_name: z.string().trim().min(1, t("validation.bankNameRequired")).max(100),
    bank_account_holder: z.string().trim().min(1, t("validation.holderRequired")).max(150),
    bank_account_number: z
      .string()
      .trim()
      // Spaces and dashes are allowed when typing; the stripped digits are what gets sent.
      .refine((v) => /^[0-9]{5,20}$/.test(v.replace(/[\s-]/g, "")), t("validation.numberDigits"))
      .transform((v) => v.replace(/[\s-]/g, "")),
  });
}

type Values = z.infer<ReturnType<typeof createSchema>>;

interface BankFormProps {
  me: MeOutput;
  onSaved: (me: MeOutput) => void;
  onCancel: () => void;
}

/** Changes the payout account. The full number is never sent back, so it is always retyped. */
export function BankForm({ me, onSaved, onCancel }: BankFormProps) {
  const t = useTranslations("affiliate");
  const { errorText, fieldText } = useApiError();
  const schema = React.useMemo(() => createSchema((k) => t(k as never)), [t]);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      bank_name: me.bank_name,
      bank_account_holder: me.bank_account_holder,
      bank_account_number: "",
    },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      const updated = await affiliateApi.updateBank(values);
      toast.success(t("bank.saved"));
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          setError(field as keyof Values, { message: fieldText(message, err.fieldReasons[field]) });
        }
        return;
      }
      setServerError(errorText(err, { fallback: t("bank.failed") }));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="bank-name">{t("bank.name")}</Label>
          <Input
            id="bank-name"
            maxLength={100}
            aria-invalid={!!errors.bank_name}
            aria-describedby={errors.bank_name ? "bank-name-error" : undefined}
            {...register("bank_name")}
          />
          <FieldError id="bank-name-error">{errors.bank_name?.message}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bank-holder">{t("bank.holder")}</Label>
          <Input
            id="bank-holder"
            autoComplete="off"
            maxLength={150}
            aria-invalid={!!errors.bank_account_holder}
            aria-describedby={errors.bank_account_holder ? "bank-holder-error" : undefined}
            {...register("bank_account_holder")}
          />
          <FieldError id="bank-holder-error">{errors.bank_account_holder?.message}</FieldError>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="bank-number">
          {me.bank_account_masked ? t("bank.numberNew") : t("bank.number")}
        </Label>
        <Input
          id="bank-number"
          className="font-mono"
          inputMode="numeric"
          autoComplete="off"
          maxLength={20}
          aria-invalid={!!errors.bank_account_number}
          aria-describedby={errors.bank_account_number ? "bank-number-error" : undefined}
          {...register("bank_account_number")}
        />
        <FieldError id="bank-number-error">{errors.bank_account_number?.message}</FieldError>
      </div>
      <FieldError role="alert">{serverError}</FieldError>
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2Icon className="animate-spin" aria-hidden />}
          {isSubmitting ? t("bank.saving") : t("bank.save")}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          {t("bank.cancel")}
        </Button>
      </div>
    </form>
  );
}
