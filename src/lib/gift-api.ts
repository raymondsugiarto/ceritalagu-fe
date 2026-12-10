import { API_BASE_URL, api, unwrap } from "@/lib/api";

// Mirrors backend internal/module/gift/dto.go.

export type GiftStatus = "active" | "revoked";

export interface GiftOutput {
  id: string;
  song_id: string;
  token: string;
  /** Relative page path for the recipient, e.g. "/gift/<token>". */
  link_path: string;
  status: GiftStatus;
  /** False until the buyer sets a pass code; the link does not open before that. */
  has_pass_code: boolean;
  opened_count: number;
  last_opened_at?: string;
}

export interface PurchasedSongOutput {
  song_id: string;
  title: string;
  paid_at: string;
  gift?: GiftOutput;
}

export interface GiftListOutput {
  songs: PurchasedSongOutput[];
}

/** The gifted song shown to the recipient after the code check. */
export interface GiftSongOutput {
  title: string;
  lyrics: string;
  duration_sec: number;
}

/** A Gift Menu row: one purchased song, with its gift when there is one. */
export interface GiftRow {
  songId: string;
  title: string;
  paidAt: string;
  hasGift: boolean;
  giftId?: string;
  linkPath?: string;
  status?: GiftStatus;
  hasPassCode: boolean;
  openedCount: number;
}

// The recipient has no account. Their requests must not carry a buyer's signed-in token.
const noToken = { token: null } as const;

export const giftApi = {
  // ---- Recipient (anonymous; gift_access cookie is set by open) ----

  get: async (token: string) =>
    unwrap(await api.get<GiftSongOutput>(`/gifts/${token}`, noToken)),

  open: async (token: string, passCode: string) =>
    unwrap(await api.post<{ opened: boolean }>(`/gifts/${token}/open`, { pass_code: passCode }, noToken)),

  /** Full audio URL for an <audio> element or a download link. */
  audioUrl: (token: string, opts: { download?: boolean } = {}) =>
    `${API_BASE_URL}/gifts/${token}/audio${opts.download ? "?download=1" : ""}`,

  // ---- Buyer (signed-in customer) ----

  list: async () => unwrap(await api.get<GiftListOutput>("/gifts")),

  create: async (songId: string) => unwrap(await api.post<GiftOutput>(`/songs/${songId}/gift`)),

  setPassCode: async (giftId: string, passCode: string) =>
    unwrap(await api.put<GiftOutput>(`/gifts/${giftId}/pass-code`, { pass_code: passCode })),

  revoke: async (giftId: string) => unwrap(await api.post<GiftOutput>(`/gifts/${giftId}/revoke`)),
};

/** One Gift Menu row per purchased song. */
export function toGiftRows(list: GiftListOutput): GiftRow[] {
  return list.songs.map((s) => ({
    songId: s.song_id,
    title: s.title,
    paidAt: s.paid_at,
    hasGift: s.gift !== undefined,
    giftId: s.gift?.id,
    linkPath: s.gift?.link_path,
    status: s.gift?.status,
    hasPassCode: s.gift?.has_pass_code ?? false,
    openedCount: s.gift?.opened_count ?? 0,
  }));
}

// Same alphabet as the server (no 0, O, 1, I).
const PASS_CODE_PATTERN = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/;

/** True when code is a valid pass code. Callers clean the input first. */
export function isValidPassCode(code: string): boolean {
  return PASS_CODE_PATTERN.test(code);
}

/**
 * Why a typed pass code cannot be saved, for the message under the input. Null when the code is empty
 * or valid. The input keeps O, I, 0 and 1 (they are letters and digits), so they are reported here.
 */
export function passCodeProblem(code: string): "chars" | "length" | null {
  if (code.length === 0 || isValidPassCode(code)) return null;
  return /[OI01]/.test(code) ? "chars" : "length";
}

/** Cleans typed input: uppercase, letters and digits only, at most 5 characters. */
export function cleanPassCodeInput(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);
}
