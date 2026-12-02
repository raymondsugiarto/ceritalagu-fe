import { api, unwrap } from "@/lib/api";

// Mirrors backend internal/module/affiliate/dto.go.

export type AffiliateStatus = "pending" | "active" | "rejected" | "suspended";
export type CommissionStatus = "unpaid" | "paid" | "void";

export interface Totals {
  /** Number of paid orders. */
  sales: number;
  sales_amount: number;
  unpaid: number;
  paid: number;
}

export interface AdminAffiliateOutput {
  id: string;
  /** The affiliate's own account (sign-up). */
  username: string;
  name: string;
  email: string;
  phone: string;
  /** A linked customer account from the old flow; empty for new sign-ups. */
  user_id: string;
  user_name: string;
  user_email: string;
  status: AffiliateStatus;
  code: string;
  /** `null`: the program default applies. */
  commission_percent: number | null;
  effective_percent: number;
  discount_amount: number;
  promo_channel: string;
  bank_name: string;
  bank_account_masked: string;
  bank_account_holder: string;
  bank_updated_at?: string;
  note: string;
  voucher_id?: string;
  approved_at?: string;
  created_at: string;
  totals?: Totals;
}

export interface AdminCommission {
  id: string;
  date: string;
  amount_paid: number;
  commission: number;
  percent: number;
  status: CommissionStatus;
  void_reason?: string;
  payout_id?: string;
  order_id: string;
  invoice_number?: string;
}

export interface AdminPayout {
  id: string;
  amount: number;
  transferred_at: string;
  reference: string;
  bank_name: string;
  bank_account_masked: string;
  bank_account_holder: string;
}

export interface AdminAffiliateDetail extends AdminAffiliateOutput {
  user_phone: string;
  last_payout_at?: string;
  commissions: AdminCommission[];
  payouts: AdminPayout[];
}

export interface ApproveInput {
  code?: string;
  commission_percent?: number;
  discount_amount?: number;
}

export interface UpdateAffiliateInput {
  commission_percent?: number;
  discount_amount?: number;
  note?: string;
}

export interface PayoutInput {
  /** Empty: pay every unpaid commission. */
  commission_ids?: string[];
  /** ISO 8601. */
  transferred_at?: string;
  reference?: string;
}

export interface PayoutOutput {
  id: string;
  affiliate_id: string;
  amount: number;
  commission_count: number;
  transferred_at: string;
  reference: string;
  bank_name: string;
  bank_account_masked: string;
  bank_account_holder: string;
  created_at: string;
}

export interface ProgramSettings {
  enabled: boolean;
  default_discount_amount: number;
  default_commission_percent: number;
}

/** Customer side: `GET /affiliate/me` and friends. Mirrors MeOutput in the same file. */
export interface MeCommission {
  date: string;
  amount_paid: number;
  commission: number;
  status: CommissionStatus;
}

export interface MePayout {
  date: string;
  amount: number;
  reference: string;
}

export interface MeOutput {
  id: string;
  username: string;
  name: string;
  status: AffiliateStatus;
  /** The voucher code once active, else the requested one. */
  code: string;
  link?: string;
  promo_channel: string;
  bank_name: string;
  bank_account_masked: string;
  bank_account_holder: string;
  bank_updated_at?: string;
  created_at: string;
  discount_amount?: number;
  commission_percent?: number;
  totals?: Totals;
  commissions: MeCommission[];
  payouts: MePayout[];
}

export interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  username: string;
  password: string;
  password_confirm: string;
  code: string;
  promo_channel: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
}

export interface SignInInput {
  username: string;
  password: string;
}

export interface UpdateBankInput {
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
}

const noToken = { token: null };
const base = (id: string) => `/admin/affiliates/${encodeURIComponent(id)}`;

export const affiliateAdminApi = {
  /** No status: every affiliate. */
  async list(status?: AffiliateStatus, signal?: AbortSignal): Promise<AdminAffiliateOutput[]> {
    return unwrap(
      await api.get<AdminAffiliateOutput[]>("/admin/affiliates", {
        query: { status },
        signal,
        ...noToken,
      }),
    );
  },

  async get(id: string, signal?: AbortSignal): Promise<AdminAffiliateDetail> {
    return unwrap(await api.get<AdminAffiliateDetail>(base(id), { signal, ...noToken }));
  },

  async approve(id: string, input: ApproveInput = {}): Promise<AdminAffiliateOutput> {
    return unwrap(await api.post<AdminAffiliateOutput>(`${base(id)}/approve`, input, noToken));
  },

  /** Returns the backend's message; refetch to see the new status. */
  async reject(id: string, note = ""): Promise<string> {
    return (await api.post(`${base(id)}/reject`, { note }, noToken)).message;
  },

  async suspend(id: string, note = ""): Promise<string> {
    return (await api.post(`${base(id)}/suspend`, { note }, noToken)).message;
  },

  async update(id: string, input: UpdateAffiliateInput): Promise<AdminAffiliateOutput> {
    return unwrap(await api.patch<AdminAffiliateOutput>(base(id), input, noToken));
  },

  async payout(id: string, input: PayoutInput = {}): Promise<PayoutOutput> {
    return unwrap(await api.post<PayoutOutput>(`${base(id)}/payouts`, input, noToken));
  },

  async voidCommission(id: string, reason: string): Promise<string> {
    return (
      await api.post(
        `/admin/affiliate-commissions/${encodeURIComponent(id)}/void`,
        { reason },
        noToken,
      )
    ).message;
  },

  /** The full account number. Audited server-side; keep it out of long-lived state. */
  async revealAccount(id: string): Promise<string> {
    const res = unwrap(
      await api.post<{ bank_account_number: string }>(
        `${base(id)}/reveal-account`,
        undefined,
        noToken,
      ),
    );
    return res.bank_account_number;
  },

  /** Admin resets a forgotten password. Ends every session of that affiliate. */
  async setPassword(id: string, password: string): Promise<string> {
    return (await api.post(`${base(id)}/password`, { password }, noToken)).message;
  },

  async getSettings(signal?: AbortSignal): Promise<ProgramSettings> {
    return unwrap(
      await api.get<ProgramSettings>("/admin/affiliate-settings", { signal, ...noToken }),
    );
  },

  async saveSettings(s: ProgramSettings): Promise<ProgramSettings> {
    return unwrap(await api.put<ProgramSettings>("/admin/affiliate-settings", s, noToken));
  },
};

export const affiliateApi = {
  /** Public: whether registration is open, and the defaults. */
  async program(signal?: AbortSignal): Promise<ProgramSettings> {
    return unwrap(await api.get<ProgramSettings>("/affiliate/program", { signal, ...noToken }));
  },

  /** 401 (`login_required`) when signed out. */
  async me(signal?: AbortSignal): Promise<MeOutput> {
    return unwrap(await api.get<MeOutput>("/affiliate/me", { signal, ...noToken }));
  },

  /** Public. The application waits for admin review; nothing is signed in yet. */
  async signUp(input: SignUpInput): Promise<{ status: AffiliateStatus }> {
    return unwrap(
      await api.post<{ status: AffiliateStatus }>("/affiliate/sign-up", input, noToken),
    );
  },

  /**
   * Sets the `affiliate_session` cookie. 403 with reason `affiliate_pending` or
   * `affiliate_rejected` (admin note in `errors[field=note]`), 401 `invalid_credentials`.
   */
  async signIn(input: SignInInput): Promise<MeOutput> {
    return unwrap(await api.post<MeOutput>("/affiliate/sign-in", input, noToken));
  },

  async signOut(): Promise<void> {
    await api.post("/affiliate/sign-out", undefined, noToken);
  },

  async updateBank(input: UpdateBankInput): Promise<MeOutput> {
    return unwrap(await api.put<MeOutput>("/affiliate/me/bank", input, noToken));
  },
};
