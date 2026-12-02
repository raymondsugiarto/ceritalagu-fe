"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { affiliateApi } from "@/lib/affiliate-api";
import { useApiError } from "@/hooks/use-api-error";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type T = (key: string) => string;

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;

function createSchema(t: T) {
  return z
    .object({
      name: z.string().trim().min(1, t("validation.nameRequired")).max(100),
      email: z
        .string()
        .trim()
        .max(254)
        .pipe(z.email(t("validation.emailValid"))),
      phone: z
        .string()
        .trim()
        .refine(
          (v) => /^\+?[0-9]{6,20}$/.test(v.replace(/[\s-]/g, "")),
          t("validation.phoneFormat"),
        ),
      username: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9._]{3,30}$/, t("validation.usernameFormat")),
      password: z
        .string()
        .min(MIN_PASSWORD, t("validation.passwordMin"))
        .max(MAX_PASSWORD, t("validation.passwordMax")),
      password_confirm: z.string(),
      code: z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9_-]{3,30}$/, t("validation.codeFormat")),
      promo_channel: z.string().trim().max(500),
      bank_name: z.string().trim().min(1, t("validation.bankNameRequired")).max(100),
      bank_account_number: z
        .string()
        .trim()
        // Spaces and dashes are allowed when typing; the stripped digits are what gets sent.
        .refine((v) => /^[0-9]{5,20}$/.test(v.replace(/[\s-]/g, "")), t("validation.numberDigits"))
        .transform((v) => v.replace(/[\s-]/g, "")),
      bank_account_holder: z.string().trim().min(1, t("validation.holderRequired")).max(150),
    })
    .refine((v) => v.password === v.password_confirm, {
      path: ["password_confirm"],
      message: t("validation.passwordMismatch"),
    });
}

type Values = z.infer<ReturnType<typeof createSchema>>;

const CARD = "rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8";

/** The public sign-up page body: closed notice, the application form, then the confirmation. */
export function SignUpForm() {
  const t = useTranslations("affiliate.signUp");
  const [open, setOpen] = React.useState<boolean | null>(null);
  const [sent, setSent] = React.useState(false);

  // Registration can be switched off by the admin; the program endpoint is public.
  React.useEffect(() => {
    const ctrl = new AbortController();
    affiliateApi
      .program(ctrl.signal)
      .then((p) => !ctrl.signal.aborted && setOpen(p.enabled))
      // Unknown: show the form; the server still refuses if it is closed.
      .catch(() => !ctrl.signal.aborted && setOpen(true));
    return () => ctrl.abort();
  }, []);

  if (sent) {
    return (
      <section className={cn(CARD, "space-y-4")} role="status">
        <h2 className="text-xl font-semibold">{t("sentTitle")}</h2>
        <p className="text-muted-foreground">{t("sentBody")}</p>
        <Link href="/afiliasi/masuk" className={cn(buttonVariants(), "h-11 rounded-full px-6")}>
          {t("sentCta")}
        </Link>
      </section>
    );
  }

  return (
    <section className={cn(CARD, "space-y-5")}>
      {open === false ? (
        <p className="text-muted-foreground">{t("closed")}</p>
      ) : (
        <>
          <ApplicationForm onSent={() => setSent(true)} />
          <p className="text-sm text-muted-foreground">
            {t("haveAccount")}{" "}
            <Link href="/afiliasi/masuk" className="font-medium text-primary hover:underline">
              {t("signInLink")}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

interface TextFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

function Field({ id, label, hint, error, children }: TextFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  );
}

function ApplicationForm({ onSent }: { onSent: () => void }) {
  const t = useTranslations("affiliate.signUp");
  const tv = useTranslations("affiliate");
  const { errorText, fieldText } = useApiError();
  const schema = React.useMemo(() => createSchema((k) => tv(k as never)), [tv]);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      username: "",
      password: "",
      password_confirm: "",
      code: "",
      promo_channel: "",
      bank_name: "",
      bank_account_number: "",
      bank_account_holder: "",
    },
  });

  /** Props that wire an input to its error and hint. */
  const a11y = (name: FieldPath<Values>, hint = false) => ({
    "aria-invalid": !!errors[name],
    "aria-describedby": errors[name] ? `aff-${name}-error` : hint ? `aff-${name}-hint` : undefined,
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      await affiliateApi.signUp({ ...values, code: values.code.toUpperCase() });
      onSent();
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          setError(field as FieldPath<Values>, {
            message: fieldText(message, err.fieldReasons[field]),
          });
        }
        return;
      }
      if (err instanceof ApiError && err.reason === "affiliate_username_taken") {
        setError("username", { message: errorText(err) });
        return;
      }
      if (err instanceof ApiError && err.reason === "affiliate_code_taken") {
        setError("code", { message: errorText(err) });
        return;
      }
      setServerError(errorText(err, { fallback: t("failed") }));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <Field id="aff-name" label={t("name")} error={errors.name?.message}>
        <Input
          id="aff-name"
          className="h-11 rounded-xl"
          autoComplete="name"
          maxLength={100}
          {...a11y("name")}
          {...register("name")}
        />
      </Field>
      <Field id="aff-email" label={t("email")} error={errors.email?.message}>
        <Input
          id="aff-email"
          type="email"
          className="h-11 rounded-xl"
          autoComplete="email"
          maxLength={254}
          {...a11y("email")}
          {...register("email")}
        />
      </Field>
      <Field id="aff-phone" label={t("phone")} error={errors.phone?.message}>
        <Input
          id="aff-phone"
          type="tel"
          className="h-11 rounded-xl"
          autoComplete="tel"
          placeholder={t("phonePlaceholder")}
          maxLength={30}
          {...a11y("phone")}
          {...register("phone")}
        />
      </Field>
      <Field
        id="aff-username"
        label={t("username")}
        hint={t("usernameHint")}
        error={errors.username?.message}
      >
        <Input
          id="aff-username"
          className="h-11 rounded-xl"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={t("usernamePlaceholder")}
          maxLength={30}
          {...a11y("username", true)}
          {...register("username")}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="aff-password"
          label={t("password")}
          hint={t("passwordHint")}
          error={errors.password?.message}
        >
          <Input
            id="aff-password"
            type="password"
            className="h-11 rounded-xl"
            autoComplete="new-password"
            maxLength={MAX_PASSWORD}
            {...a11y("password", true)}
            {...register("password")}
          />
        </Field>
        <Field
          id="aff-password_confirm"
          label={t("passwordConfirm")}
          error={errors.password_confirm?.message}
        >
          <Input
            id="aff-password_confirm"
            type="password"
            className="h-11 rounded-xl"
            autoComplete="new-password"
            maxLength={MAX_PASSWORD}
            {...a11y("password_confirm")}
            {...register("password_confirm")}
          />
        </Field>
      </div>
      <Field id="aff-code" label={t("code")} hint={t("codeHint")} error={errors.code?.message}>
        <Input
          id="aff-code"
          className="h-11 rounded-xl font-mono uppercase"
          placeholder={t("codePlaceholder")}
          maxLength={30}
          autoComplete="off"
          spellCheck={false}
          {...a11y("code", true)}
          {...register("code")}
        />
      </Field>
      <Field id="aff-promo_channel" label={t("channel")} error={errors.promo_channel?.message}>
        <Input
          id="aff-promo_channel"
          className="h-11 rounded-xl"
          placeholder={t("channelPlaceholder")}
          maxLength={500}
          {...a11y("promo_channel")}
          {...register("promo_channel")}
        />
      </Field>

      <fieldset className="space-y-5 rounded-2xl border p-4">
        <legend className="px-2 text-sm font-semibold">{t("bankTitle")}</legend>
        <Field id="aff-bank_name" label={t("bankName")} error={errors.bank_name?.message}>
          <Input
            id="aff-bank_name"
            className="h-11 rounded-xl"
            placeholder={t("bankNamePlaceholder")}
            maxLength={100}
            {...a11y("bank_name")}
            {...register("bank_name")}
          />
        </Field>
        <Field
          id="aff-bank_account_number"
          label={t("number")}
          hint={t("numberHint")}
          error={errors.bank_account_number?.message}
        >
          <Input
            id="aff-bank_account_number"
            className="h-11 rounded-xl font-mono"
            inputMode="numeric"
            autoComplete="off"
            maxLength={20}
            {...a11y("bank_account_number", true)}
            {...register("bank_account_number")}
          />
        </Field>
        <Field
          id="aff-bank_account_holder"
          label={t("holder")}
          error={errors.bank_account_holder?.message}
        >
          <Input
            id="aff-bank_account_holder"
            className="h-11 rounded-xl"
            autoComplete="off"
            maxLength={150}
            {...a11y("bank_account_holder")}
            {...register("bank_account_holder")}
          />
        </Field>
      </fieldset>

      <FieldError role="alert">{serverError}</FieldError>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="h-12 w-full rounded-full bg-linear-to-r from-primary to-highlight text-base shadow-lg shadow-primary/25 hover:opacity-95"
      >
        {isSubmitting && <Loader2Icon className="size-4 animate-spin" aria-hidden />}
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
