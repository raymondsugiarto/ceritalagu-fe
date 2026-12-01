import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import {
  captureReferral,
  clearReferral,
  pickPrefillCode,
  readReferral,
  shouldClearReferral,
} from "./referral";

const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-01T00:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("referral", () => {
  it("stores the uppercased code from ?kode=", () => {
    captureReferral(new URLSearchParams("kode=rina"));
    expect(readReferral()).toBe("RINA");
  });

  it("expires after 30 days", () => {
    captureReferral(new URLSearchParams("kode=rina"));
    vi.setSystemTime(Date.now() + 29 * DAY);
    expect(readReferral()).toBe("RINA");
    vi.setSystemTime(Date.now() + 2 * DAY);
    expect(readReferral()).toBeNull();
    expect(window.localStorage.getItem("cl_kode")).toBeNull();
  });

  it("ignores invalid codes", () => {
    for (const bad of ["<script>", "ab", "a".repeat(31), "ri na", ""]) {
      captureReferral(new URLSearchParams({ kode: bad }));
      expect(readReferral()).toBeNull();
    }
  });

  it("an invalid code does not overwrite a stored one", () => {
    captureReferral(new URLSearchParams("kode=rina"));
    captureReferral(new URLSearchParams("kode=<script>"));
    expect(readReferral()).toBe("RINA");
  });

  it("ignores a missing param and a corrupt entry", () => {
    captureReferral(new URLSearchParams(""));
    expect(readReferral()).toBeNull();
    window.localStorage.setItem("cl_kode", "{nope");
    expect(readReferral()).toBeNull();
  });

  it("clearReferral removes it", () => {
    captureReferral(new URLSearchParams("kode=rina"));
    clearReferral();
    expect(readReferral()).toBeNull();
  });
});

describe("pickPrefillCode", () => {
  it("the referral beats the promo code", () => {
    expect(pickPrefillCode("RINA", "PROMO")).toEqual({ code: "RINA", isReferral: true });
  });
  it("falls back to the promo, then to nothing", () => {
    expect(pickPrefillCode(null, "PROMO")).toEqual({ code: "PROMO", isReferral: false });
    expect(pickPrefillCode(null, null)).toBeNull();
  });
});

describe("shouldClearReferral", () => {
  const apiErr = (status: number, reason?: string) =>
    new ApiError(status, "BAD_REQUEST", "x", [], undefined, reason);
  it("clears when the voucher itself is rejected", () => {
    for (const reason of [
      "voucher_not_found",
      "voucher_inactive",
      "voucher_expired",
      "voucher_already_used",
      "voucher_quota_exhausted",
      "affiliate_self_use",
    ]) {
      expect(shouldClearReferral(apiErr(400, reason))).toBe(true);
    }
  });
  it("keeps on other 4xx that say nothing about the code", () => {
    expect(shouldClearReferral(apiErr(409, "song_already_unlocked"))).toBe(false);
    expect(shouldClearReferral(apiErr(400, "contact_details_missing"))).toBe(false);
    expect(shouldClearReferral(apiErr(404))).toBe(false);
    expect(shouldClearReferral(apiErr(401))).toBe(false);
    expect(shouldClearReferral(apiErr(403))).toBe(false);
    expect(shouldClearReferral(apiErr(400))).toBe(false);
  });
  it("keeps on 429, 5xx and network errors", () => {
    expect(shouldClearReferral(apiErr(429))).toBe(false);
    expect(shouldClearReferral(apiErr(500))).toBe(false);
    expect(shouldClearReferral(apiErr(503))).toBe(false);
    expect(shouldClearReferral(new ApiError(0, "NETWORK_ERROR", "x"))).toBe(false);
    expect(shouldClearReferral(new Error("boom"))).toBe(false);
  });
});
