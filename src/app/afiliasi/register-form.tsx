"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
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
    code: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9_-]{3,30}$/, t("validation.codeFormat")),
    promo_channel: z.string().trim().max(500),
    bank_name: z.string().trim().min(1, t("validation.bankNameRequired")).max(100),
    bank_account_holder: z.string().trim().min(1, t("validation.holderRequired")).max(150),
    bank_account_number: z
      .string()
      .trim()
      .regex(/^[0-9]{5,20}$/, t("validation.numberDigits")),
  });
}

type Values = z.infer<ReturnType<typeof createSchema>>;

interface RegisterFormProps {
  onRegistered: (me: MeOutput) => void;
}

/** Application form for a signed-in customer without an affiliate row (or a rejected one). */
export function RegisterForm({ onRegistered }: RegisterFormProps) {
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
      code: "",
      promo_channel: "",
      bank_name: "",
      bank_account_holder: "",
      bank_account_number: "",
    },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      onRegistered(await affiliateApi.register({ ...values, code: values.code.toUpperCase() }));
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          setError(field as keyof Values, { message: fieldText(message, err.fieldReasons[field]) });
        }
        return;
      }
      if (err instanceof ApiError && err.reason === "affiliate_code_taken") {
        setError("code", { message: errorText(err) });
        return;
      }
      setServerError(errorText(err, { fallback: t("register.failed") }));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="aff-code">{t("register.code")}</Label>
        <Input
          id="aff-code"
          className="h-11 rounded-xl font-mono uppercase"
          placeholder={t("register.codePlaceholder")}
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={!!errors.code}
          aria-describedby={errors.code ? "aff-code-error" : "aff-code-hint"}
          {...register("code")}
        />
        <p id="aff-code-hint" className="text-xs text-muted-foreground">
          {t("register.codeHint")}
        </p>
        <FieldError id="aff-code-error">{errors.code?.message}</FieldError>
      </div>

      <div className="space-y-2">
        <Label htmlFor="aff-channel">{t("register.channel")}</Label>
        <Input
          id="aff-channel"
          className="h-11 rounded-xl"
          placeholder={t("register.channelPlaceholder")}
          maxLength={500}
          aria-invalid={!!errors.promo_channel}
          aria-describedby={errors.promo_channel ? "aff-channel-error" : undefined}
          {...register("promo_channel")}
        />
        <FieldError id="aff-channel-error">{errors.promo_channel?.message}</FieldError>
      </div>

      <fieldset className="space-y-5 rounded-2xl border p-4">
        <legend className="px-2 text-sm font-semibold">{t("register.bankTitle")}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="aff-bank">{t("register.bankName")}</Label>
            <Input
              id="aff-bank"
              className="h-11 rounded-xl"
              placeholder={t("register.bankNamePlaceholder")}
              maxLength={100}
              aria-invalid={!!errors.bank_name}
              aria-describedby={errors.bank_name ? "aff-bank-error" : undefined}
              {...register("bank_name")}
            />
            <FieldError id="aff-bank-error">{errors.bank_name?.message}</FieldError>
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-holder">{t("register.holder")}</Label>
            <Input
              id="aff-holder"
              className="h-11 rounded-xl"
              autoComplete="off"
              maxLength={150}
              aria-invalid={!!errors.bank_account_holder}
              aria-describedby={errors.bank_account_holder ? "aff-holder-error" : undefined}
              {...register("bank_account_holder")}
            />
            <FieldError id="aff-holder-error">{errors.bank_account_holder?.message}</FieldError>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="aff-number">{t("register.number")}</Label>
          <Input
            id="aff-number"
            className="h-11 rounded-xl font-mono"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            aria-invalid={!!errors.bank_account_number}
            aria-describedby={errors.bank_account_number ? "aff-number-error" : "aff-number-hint"}
            {...register("bank_account_number")}
          />
          <p id="aff-number-hint" className="text-xs text-muted-foreground">
            {t("register.numberHint")}
          </p>
          <FieldError id="aff-number-error">{errors.bank_account_number?.message}</FieldError>
        </div>
      </fieldset>

      <FieldError role="alert">{serverError}</FieldError>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-12 w-full rounded-full bg-linear-to-r from-primary to-highlight text-base shadow-lg shadow-primary/25 hover:opacity-95"
      >
        {isSubmitting && <Loader2Icon className="size-4 animate-spin" aria-hidden />}
        {isSubmitting ? t("register.submitting") : t("register.submit")}
      </Button>
    </form>
  );
}
