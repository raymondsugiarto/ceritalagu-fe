import { describe, expect, it } from "vitest";
import { numberAtLeast } from "./server-api";

describe("numberAtLeast", () => {
  it("keeps a saved 0 when the minimum is 0 (a 0% commission is real)", () => {
    expect(numberAtLeast(0, 0, 20)).toBe(0);
  });

  it("falls back for missing, non-finite or too-small values", () => {
    expect(numberAtLeast(undefined, 0, 20)).toBe(20);
    expect(numberAtLeast(Number.NaN, 0, 20)).toBe(20);
    expect(numberAtLeast(-1, 0, 20)).toBe(20);
    expect(numberAtLeast(0, 1, 20)).toBe(20);
  });
});
