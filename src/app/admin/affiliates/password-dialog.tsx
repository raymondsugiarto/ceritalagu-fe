"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { affiliateAdminApi, type AdminAffiliateOutput } from "@/lib/affiliate-api";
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

const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;

interface PasswordDialogProps {
  affiliate: AdminAffiliateOutput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Sets a new password for an affiliate who forgot theirs. Every session of theirs ends. */
export function PasswordDialog({ affiliate, open, onOpenChange }: PasswordDialogProps) {
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setPassword("");
    setConfirm("");
    setError(null);
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Password minimal ${MIN_PASSWORD} karakter`);
      return;
    }
    if (password.length > MAX_PASSWORD) {
      setError(`Password maksimal ${MAX_PASSWORD} karakter`);
      return;
    }
    if (password !== confirm) {
      setError("Password tidak sama");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await affiliateAdminApi.setPassword(affiliate.id, password);
      toast.success("Password diganti. Sesi lama afiliasi berakhir.");
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Password belum bisa diganti."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Atur password</DialogTitle>
          <DialogDescription>
            Password baru untuk {affiliate.name || affiliate.user_name}
            {affiliate.username && ` (${affiliate.username})`}. Semua sesi masuknya berakhir, lalu
            sampaikan password baru ini kepadanya.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="aff-new-password">Password baru</Label>
            <Input
              id="aff-new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              maxLength={MAX_PASSWORD}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!error}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aff-new-password-confirm">Ulangi password</Label>
            <Input
              id="aff-new-password-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              maxLength={MAX_PASSWORD}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={!!error}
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
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2Icon className="animate-spin" aria-hidden />}
              Simpan password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
