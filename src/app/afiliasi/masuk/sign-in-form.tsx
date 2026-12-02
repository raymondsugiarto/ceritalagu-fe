"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { ApiError } from "@/lib/api";
import { affiliateApi } from "@/lib/affiliate-api";
import { useApiError } from "@/hooks/use-api-error";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type T = (key: string) => string;

function createSchema(t: T) {
  return z.object({
    username: z.string().trim().min(1, t("validation.usernameRequired")),
    password: z.string().min(1, t("validation.passwordRequired")).max(72),
  });
}

type Values = z.infer<ReturnType<typeof createSchema>>;

const CARD = "rounded-3xl border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8";

/** Username + password sign-in; success goes to the dashboard. */
export function SignInForm() {
  const t = useTranslations("affiliate");
  const router = useRouter();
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
    defaultValues: { username: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setServerError(null);
    try {
      await affiliateApi.signIn(values);
      router.replace("/afiliasi/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          setError(field as keyof Values, { message: fieldText(message, err.fieldReasons[field]) });
        }
        return;
      }
      setServerError(signInMessage(err));
    }
  }

  /** The API `reason` picks the wording; a rejected application also shows the admin's note. */
  function signInMessage(err: unknown): string {
    if (err instanceof ApiError) {
      if (err.reason === "affiliate_pending") return t("signIn.pending");
      if (err.reason === "affiliate_rejected") {
        const note = err.errors.find((e) => e.field === "note")?.message;
        return note ? `${t("signIn.rejected")}\n${note}` : t("signIn.rejected");
      }
      if (err.reason === "invalid_credentials") return t("signIn.invalid");
    }
    return errorText(err, { fallback: t("signIn.failed") });
  }

  return (
    <section className={CARD}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="aff-username">{t("signIn.username")}</Label>
          <Input
            id="aff-username"
            className="h-11 rounded-xl"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!!errors.username}
            aria-describedby={errors.username ? "aff-username-error" : undefined}
            {...register("username")}
          />
          <FieldError id="aff-username-error">{errors.username?.message}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="aff-password">{t("signIn.password")}</Label>
          <Input
            id="aff-password"
            type="password"
            className="h-11 rounded-xl"
            autoComplete="current-password"
            maxLength={72}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "aff-password-error" : undefined}
            {...register("password")}
          />
          <FieldError id="aff-password-error">{errors.password?.message}</FieldError>
        </div>

        <FieldError role="alert" className="whitespace-pre-line">
          {serverError}
        </FieldError>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-12 w-full rounded-full bg-linear-to-r from-primary to-highlight text-base shadow-lg shadow-primary/25 hover:opacity-95"
        >
          {isSubmitting && <Loader2Icon className="size-4 animate-spin" aria-hidden />}
          {isSubmitting ? t("signIn.submitting") : t("signIn.submit")}
        </Button>

        <p className="text-sm text-muted-foreground">{t("signIn.forgot")}</p>
        <p className="text-sm text-muted-foreground">
          {t("signIn.noAccount")}{" "}
          <Link href="/afiliasi/daftar" className="font-medium text-primary hover:underline">
            {t("signIn.signUpLink")}
          </Link>
        </p>
      </form>
    </section>
  );
}
