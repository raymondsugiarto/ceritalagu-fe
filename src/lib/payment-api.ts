import { api, unwrap } from "@/lib/api";

// Mirrors backend internal/module/payment/handler.go.

export type OrderStatus = "pending" | "paid" | "failed" | "expired";

export interface PricingOutput {
  /** Same as sale_price (kept for older code). */
  unlock_price: number;
  /** Shown struck through; equal to sale_price when there is no promo. */
  normal_price: number;
  /** What is charged without a voucher. */
  sale_price: number;
  /** Lowest total a checkout may charge; older servers omit it. */
  min_payable?: number;
  currency: string;
  /** false until DOKU is configured on the server. */
  enabled: boolean;
  /** The voucher promoted on the landing banner; absent when there is none to use. */
  promo?: PromoOutput;
}

/** The voucher the landing page advertises, with the discount it really gives. */
export interface PromoOutput {
  code: string;
  discount_amount: number;
  /** What the customer pays with this voucher. */
  total: number;
  normal_price: number;
  sale_price: number;
  currency: string;
  expires_at: string;
}

/** POST /songs/:id/voucher-check: what a checkout would charge. */
export interface QuoteOutput {
  normal_price: number;
  sale_price: number;
  voucher_code?: string;
  voucher_discount: number;
  total: number;
  currency: string;
}

export interface CheckoutOutput {
  order_id: string;
  invoice_number: string;
  amount: number;
  currency: string;
  voucher_code?: string;
  /** DOKU Checkout page; send the browser there. */
  payment_url: string;
  expires_at: string | null;
}

export interface OrderOutput {
  id: string;
  invoice_number: string;
  song_id: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  payment_method?: string;
  /** Only while pending, to resume paying. */
  payment_url?: string;
  expires_at: string | null;
  paid_at: string | null;
  created_at: string;
}

export const paymentApi = {
  async pricing(signal?: AbortSignal): Promise<PricingOutput> {
    return unwrap(await api.get<PricingOutput>("/payments/pricing", { signal }));
  },

  /** Checks a voucher code against the song's price; no order is created. */
  async quote(songId: string, voucherCode: string, signal?: AbortSignal): Promise<QuoteOutput> {
    return unwrap(
      await api.post<QuoteOutput>(
        `/songs/${encodeURIComponent(songId)}/voucher-check`,
        {
          voucher_code: voucherCode,
        },
        { signal },
      ),
    );
  },

  async checkout(songId: string, voucherCode?: string): Promise<CheckoutOutput> {
    return unwrap(
      await api.post<CheckoutOutput>(
        `/songs/${encodeURIComponent(songId)}/checkout`,
        voucherCode ? { voucher_code: voucherCode } : undefined,
      ),
    );
  },

  async getOrder(id: string, signal?: AbortSignal): Promise<OrderOutput> {
    return unwrap(
      await api.get<OrderOutput>(`/payment-orders/${encodeURIComponent(id)}`, { signal }),
    );
  },
};

/** IDR price options for Intl / next-intl `format.number` (no decimals). */
export const IDR_FORMAT = {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
} as const satisfies Intl.NumberFormatOptions;

/** "Rp 49.000" (id) / "IDR 49,000" (en). Customer screens use next-intl `useFormatter` instead. */
export function formatIDR(amount: number, locale = "id-ID"): string {
  return new Intl.NumberFormat(locale, IDR_FORMAT).format(amount);
}
