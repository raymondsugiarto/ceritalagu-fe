"use client";

import * as React from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2Icon, Loader2Icon, MailIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CustomerShell } from "@/components/customer/customer-shell";
import { OtpInput } from "@/app/login/otp-input";
import { useApiError } from "@/hooks/use-api-error";
import { authApi } from "@/lib/auth-api";

const MIN_PASSWORD = 8;

type Stage =
  | { kind: "email" }
  | { kind: "code"; email: string }
  | { kind: "password"; email: string; resetToken: string }
  | { kind: "done" };

/** Reset a forgotten password: email → 6-digit code → new password. */
export function ForgotPasswordView() {
  const t = useTranslations("auth.forgot");
  const { errorText } = useApiError();
  const [stage, setStage] = React.useState<Stage>({ kind: "email" });
  const [serverError, setServerError] = React.useState<string | null>(null);

  return (
    <CustomerShell width="md" centered>
      <div className="rounded-3xl border bg-card/80 p-6 shadow-xl shadow-primary/5 backdrop-blur sm:p-8">
        <div className="mb-6 space-y-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-highlight text-primary-foreground shadow-lg shadow-primary/25">
            <MailIcon className="size-6" aria-hidden />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="text-pretty text-muted-foreground">{t("hint")}</p>
        </div>

        {stage.kind === "email" && (
          <EmailStep
            onSent={(email) => {
              setServerError(null);
              setStage({ kind: "code", email });
            }}
            onError={setServerError}
            errorText={errorText}
            serverError={serverError}
          />
        )}
        {stage.kind === "code" && (
          <CodeStep
            email={stage.email}
            serverError={serverError}
            onError={setServerError}
            errorText={errorText}
            onChangeEmail={() => {
              setServerError(null);
              setStage({ kind: "email" });
            }}
            onVerified={(resetToken) => {
              setServerError(null);
              setStage({ kind: "password", email: stage.email, resetToken });
            }}
          />
        )}
        {stage.kind === "password" && (
          <PasswordStep
            resetToken={stage.resetToken}
            serverError={serverError}
            onError={setServerError}
            errorText={errorText}
            onSaved={() => setStage({ kind: "done" })}
          />
        )}
        {stage.kind === "done" && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-foreground">
              <CheckCircle2Icon className="size-6 text-primary" aria-hidden />
              <span className="font-semibold">{t("doneTitle")}</span>
            </div>
            <p className="text-muted-foreground">{t("doneHint")}</p>
            <Link href="/login" className={buttonVariants({ className: "h-12 w-full rounded-xl" })}>
              {t("backToSignIn")}
            </Link>
          </div>
        )}
      </div>
    </CustomerShell>
  );
}

type ErrorText = ReturnType<typeof useApiError>["errorText"];

function EmailStep({
  onSent,
  onError,
  errorText,
  serverError,
}: {
  onSent: (email: string) => void;
  onError: (message: string | null) => void;
  errorText: ErrorText;
  serverError: string | null;
}) {
  const t = useTranslations("auth.forgot");
  const schema = React.useMemo(
    () => z.object({ email: z.string().trim().email(t("emailInvalid")) }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  async function onSubmit({ email }: Values) {
    onError(null);
    try {
      const sent = await authApi.forgotPassword(email);
      onSent(sent.email);
    } catch (err) {
      onError(errorText(err, { fallback: t("failedSend") }));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          startAdornment={<MailIcon />}
          className="h-12 rounded-xl"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        <FieldError id="email-error">{errors.email?.message}</FieldError>
      </div>
      <FieldError role="alert">{serverError}</FieldError>
      <SubmitBusy busy={isSubmitting}>{t("sendCode")}</SubmitBusy>
      <p className="text-xs text-muted-foreground">{t("sentNote")}</p>
    </form>
  );
}

function CodeStep({
  email,
  serverError,
  onError,
  errorText,
  onChangeEmail,
  onVerified,
}: {
  email: string;
  serverError: string | null;
  onError: (message: string | null) => void;
  errorText: ErrorText;
  onChangeEmail: () => void;
  onVerified: (resetToken: string) => void;
}) {
  const t = useTranslations("auth.forgot");
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function verify(value: string) {
    if (value.length !== 6 || busy) return;
    setBusy(true);
    onError(null);
    try {
      const out = await authApi.verifyResetCode(email, value);
      onVerified(out.reset_token);
    } catch (err) {
      onError(errorText(err, { fallback: t("failedVerify") }));
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">{t("codeHint", { email })}</p>
        <button
          type="button"
          onClick={onChangeEmail}
          className="self-start text-xs font-medium text-primary hover:underline"
        >
          {t("changeEmail")}
        </button>
      </div>
      <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} />
      <FieldError role="alert">{serverError}</FieldError>
      <SubmitBusy busy={busy} onClick={() => void verify(code)} disabled={code.length !== 6}>
        {t("verify")}
      </SubmitBusy>
    </div>
  );
}

function PasswordStep({
  resetToken,
  serverError,
  onError,
  errorText,
  onSaved,
}: {
  resetToken: string;
  serverError: string | null;
  onError: (message: string | null) => void;
  errorText: ErrorText;
  onSaved: () => void;
}) {
  const t = useTranslations("auth.forgot");
  const schema = React.useMemo(
    () =>
      z
        .object({
          password: z.string().min(MIN_PASSWORD, t("hint8")).max(72),
          confirm: z.string(),
        })
        .refine((v) => v.password === v.confirm, {
          path: ["confirm"],
          message: t("passwordMismatch"),
        }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });

  async function onSubmit({ password }: Values) {
    onError(null);
    try {
      await authApi.resetPassword(resetToken, password);
      onSaved();
    } catch (err) {
      onError(errorText(err, { fallback: t("failedSave") }));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="new-password">{t("newPassword")}</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          className="h-12 rounded-xl"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "new-password-error" : undefined}
          {...register("password")}
        />
        <p className="text-xs text-muted-foreground">{t("hint8")}</p>
        <FieldError id="new-password-error">{errors.password?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">{t("confirm")}</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          className="h-12 rounded-xl"
          aria-invalid={!!errors.confirm}
          aria-describedby={errors.confirm ? "confirm-error" : undefined}
          {...register("confirm")}
        />
        <FieldError id="confirm-error">{errors.confirm?.message}</FieldError>
      </div>
      <FieldError role="alert">{serverError}</FieldError>
      <SubmitBusy busy={isSubmitting}>{t("save")}</SubmitBusy>
    </form>
  );
}

function SubmitBusy({
  busy,
  children,
  onClick,
  disabled,
}: {
  busy: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      type={onClick ? "button" : "submit"}
      onClick={onClick}
      disabled={busy || disabled}
      className="h-12 w-full rounded-xl"
    >
      {busy && <Loader2Icon className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}
