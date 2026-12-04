import { describe, expect, it } from "vitest";
import { PROGRAM_FALLBACK, exampleEarnings } from "./affiliate-program";

describe("exampleEarnings", () => {
  it("works out the landing example from sale price, discount percent and commission percent", () => {
    expect(exampleEarnings(49000, 10, 20, 10000)).toEqual({
      paid: 44100,
      discountGiven: 4900,
      commission: 8820,
      tenSales: 88200,
    });
  });

  it("rounds the discount and the commission down to whole Rupiah, like the backend", () => {
    expect(exampleEarnings(49000, 30, 15)).toEqual({
      paid: 34300,
      discountGiven: 14700,
      commission: 5145,
      tenSales: 51450,
    });
    expect(exampleEarnings(49999, 0, 7).commission).toBe(3499);
  });

  it("never charges less than the minimum payable", () => {
    expect(exampleEarnings(49000, 100, 20, 10000)).toEqual({
      paid: 10000,
      discountGiven: 39000,
      commission: 2000,
      tenSales: 20000,
    });
  });

  it("charges the whole price when it is below the minimum payable", () => {
    expect(exampleEarnings(8000, 10, 20, 10000)).toEqual({
      paid: 8000,
      discountGiven: 0,
      commission: 1600,
      tenSales: 16000,
    });
  });
});

describe("PROGRAM_FALLBACK", () => {
  it("matches the owner's defaults", () => {
    expect(PROGRAM_FALLBACK).toEqual({
      enabled: true,
      commissionPercent: 20,
      discountPercent: 10,
      salePrice: 49000,
      minPayable: 10000,
    });
  });
});
