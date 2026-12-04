import type { ApiResponse } from "@/lib/api";
import { PROGRAM_FALLBACK, type ProgramFacts } from "@/lib/affiliate-program";
import type { ProgramSettings } from "@/lib/affiliate-api";
import type { PricingOutput } from "@/lib/payment-api";

/**
 * Server-only reads of public API data for pages rendered on the server (lib/api.ts is the
 * browser client: same-origin URL, bearer token from localStorage, no caching).
 *
 * The backend origin is the same one next.config.ts rewrites `/api` to. next.config.ts inlines
 * API_PROXY_TARGET at build time, so it also works in the Docker runner, which has no such env.
 * Never import this from a client component.
 */
const API_ORIGIN = (process.env.API_PROXY_TARGET ?? "http://localhost:8080").replace(/\/+$/, "");

/** Revalidate cached public data hourly; give up quickly so a slow API never stalls a page. */
const REVALIDATE_SECONDS = 3600;
const TIMEOUT_MS = 3000;

/** GET a public endpoint and return `data`, or null on any failure (network, status, envelope). */
export async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_ORIGIN}/api/v1${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as ApiResponse<T>;
    return body.code === "SUCCESS" && body.data !== undefined ? body.data : null;
  } catch {
    return null;
  }
}

export function numberAtLeast(n: unknown, min: number, fallback: number): number {
  return typeof n === "number" && Number.isFinite(n) && n >= min ? n : fallback;
}

/**
 * Live affiliate program numbers; each one falls back to the owner defaults on its own.
 * `live` is false when either request failed, so callers can avoid caching fallback numbers.
 */
export async function getProgramFactsWithSource(): Promise<{ facts: ProgramFacts; live: boolean }> {
  const [program, pricing] = await Promise.all([
    serverGet<ProgramSettings>("/affiliate/program"),
    serverGet<PricingOutput>("/payments/pricing"),
  ]);
  const facts: ProgramFacts = {
    enabled: typeof program?.enabled === "boolean" ? program.enabled : PROGRAM_FALLBACK.enabled,
    // An admin may save 0% commission, so 0 is a real value here.
    commissionPercent: numberAtLeast(
      program?.default_commission_percent,
      0,
      PROGRAM_FALLBACK.commissionPercent,
    ),
    // The buyer discount is a share of the price: an admin may not set 0%, so 1 is the floor.
    discountPercent: numberAtLeast(
      program?.default_discount_percent,
      1,
      PROGRAM_FALLBACK.discountPercent,
    ),
    salePrice: numberAtLeast(pricing?.sale_price, 1, PROGRAM_FALLBACK.salePrice),
    minPayable: numberAtLeast(pricing?.min_payable, 1, PROGRAM_FALLBACK.minPayable),
  };
  return { facts, live: program !== null && pricing !== null };
}

export async function getProgramFacts(): Promise<ProgramFacts> {
  return (await getProgramFactsWithSource()).facts;
}
