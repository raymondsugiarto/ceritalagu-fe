/**
 * Affiliate share link: `/?kode=RINA` on any page. The code is kept in localStorage for 30 days and
 * pre-fills the voucher box on the unlock panel. There is no server-side tracking.
 */

import { ApiError } from "@/lib/api";

const KEY = "cl_kode";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_PATTERN = /^[A-Z0-9_-]{3,30}$/;

/** Stores `?kode=` (uppercased) when it looks like a code; anything else is ignored. */
export function captureReferral(search: URLSearchParams): void {
  const code = search.get("kode")?.trim().toUpperCase();
  if (!code || !CODE_PATTERN.test(code)) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ code, expires: Date.now() + TTL_MS }));
  } catch {
    // Storage blocked (private mode): the link simply does not pre-fill.
  }
}

/** The stored code, or null when there is none, it expired, or the entry is unreadable. */
export function readReferral(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { code?: unknown; expires?: unknown } | null;
    if (
      typeof v?.code === "string" &&
      typeof v.expires === "number" &&
      v.expires > Date.now() &&
      CODE_PATTERN.test(v.code)
    ) {
      return v.code;
    }
    window.localStorage.removeItem(KEY);
  } catch {
    // Corrupt entry or blocked storage.
  }
  return null;
}

export function clearReferral(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Which code the unlock panel pre-fills: the affiliate referral wins over a landing promo code. */
export function pickPrefillCode(
  referral: string | null,
  promo: string | null,
): { code: string; isReferral: boolean } | null {
  if (referral) return { code: referral, isReferral: true };
  if (promo) return { code: promo, isReferral: false };
  return null;
}

const VOUCHER_REJECTIONS = new Set([
  "voucher_not_found",
  "voucher_inactive",
  "voucher_expired",
  "voucher_already_used",
  "voucher_quota_exhausted",
  "affiliate_self_use",
]);

/**
 * True only when the server rejected the voucher itself (a voucher reason). Anything else, such as an
 * already unlocked song, missing contact details, an ownership 404, 401/403, 429, 5xx or a network
 * error, says nothing about the code, so the referral is kept.
 */
export function shouldClearReferral(err: unknown): boolean {
  return err instanceof ApiError && err.reason !== undefined && VOUCHER_REJECTIONS.has(err.reason);
}
