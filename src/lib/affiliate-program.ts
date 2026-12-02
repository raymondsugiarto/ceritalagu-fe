/**
 * Pure helpers for the public affiliate landing page (/afiliasi). The live numbers come from
 * `GET /affiliate/program` and `GET /payments/pricing`; see lib/server-api.ts.
 */

/** The numbers the landing page, its JSON-LD and llms.txt quote. */
export interface ProgramFacts {
  /** false: registration is closed, sign-up CTAs are hidden. */
  enabled: boolean;
  commissionPercent: number;
  /** Rupiah off the song price for a buyer who uses an affiliate code. */
  discountAmount: number;
  /** Price of a full song without a voucher, in Rupiah. */
  salePrice: number;
  /** Lowest total a checkout may charge, in Rupiah (the processor cannot charge Rp0). */
  minPayable: number;
}

/** Owner defaults (spec Addendum 2), used when the API cannot be reached. */
export const PROGRAM_FALLBACK: ProgramFacts = {
  enabled: true,
  commissionPercent: 20,
  discountAmount: 15000,
  salePrice: 49000,
  minPayable: 10000,
};

export interface ExampleEarnings {
  /** What the buyer pays with the code: max(sale − discount, min(minPayable, sale)), as checkout does. */
  paid: number;
  /** The discount actually given: sale price − paid (can be less than the configured discount). */
  discountGiven: number;
  /** paid × percent, rounded down to whole Rupiah (as the backend records it). */
  commission: number;
  /** commission × 10 sales. */
  tenSales: number;
}

/** The worked example on the landing page. An illustration, never a promise. */
export function exampleEarnings(
  salePrice: number,
  discount: number,
  percent: number,
  minPayable: number = PROGRAM_FALLBACK.minPayable,
): ExampleEarnings {
  const paid = Math.max(salePrice - discount, Math.min(minPayable, salePrice));
  const commission = Math.floor((paid * percent) / 100);
  return { paid, discountGiven: salePrice - paid, commission, tenSales: commission * 10 };
}

/** ICU values for the `affiliateLanding` messages: amounts already formatted as currency. */
export interface ProgramValues {
  [key: string]: string | number;
  percent: number;
  discount: string;
  /** The discount the example really gives (sale − paid). */
  discountGiven: string;
  price: string;
  paid: string;
  commission: string;
  tenSales: string;
  /** Example share link, e.g. ceritalagu.com/?kode=KODEMU. */
  link: string;
}

/** Order of the landing FAQ (messages `affiliateLanding.faq.items`), shared with JSON-LD and llms.txt. */
export const AFFILIATE_FAQS = [
  "who",
  "review",
  "commission",
  "payout",
  "discount",
  "ownCode",
  "username",
  "cost",
] as const;

/** Order of the payout points (messages `affiliateLanding.payout.items`), shared with llms.txt. */
export const PAYOUT_POINTS = ["recorded", "transfer", "history", "bank"] as const;

/** The values every landing message, the JSON-LD and llms.txt are filled with. */
export function programValues(
  facts: ProgramFacts,
  formatIdr: (amount: number) => string,
  link: string,
): ProgramValues {
  const ex = exampleEarnings(
    facts.salePrice,
    facts.discountAmount,
    facts.commissionPercent,
    facts.minPayable,
  );
  return {
    percent: facts.commissionPercent,
    discount: formatIdr(facts.discountAmount),
    discountGiven: formatIdr(ex.discountGiven),
    price: formatIdr(facts.salePrice),
    paid: formatIdr(ex.paid),
    commission: formatIdr(ex.commission),
    tenSales: formatIdr(ex.tenSales),
    link,
  };
}
