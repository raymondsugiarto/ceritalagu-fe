import { describe, expect, it } from "vitest";
import { buildWhatsAppUrl, normalizeIdPhone } from "./whatsapp";

describe("normalizeIdPhone", () => {
  it("turns local and international Indonesian numbers into 62 + digits", () => {
    expect(normalizeIdPhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeIdPhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizeIdPhone("006281234567890")).toBe("6281234567890");
  });

  it("rejects numbers that cannot be mobile numbers", () => {
    expect(normalizeIdPhone("")).toBeNull();
    expect(normalizeIdPhone("12345")).toBeNull();
    expect(normalizeIdPhone("abc")).toBeNull();
  });
});

describe("buildWhatsAppUrl", () => {
  it("encodes the message and adds the phone only when given", () => {
    const text = "Buka kado: https://ceritalagu.com/gift/x?a=1 & semangat";
    expect(buildWhatsAppUrl(text)).toBe(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`,
    );
    expect(buildWhatsAppUrl(text, "6281234567890")).toBe(
      `https://api.whatsapp.com/send?phone=6281234567890&text=${encodeURIComponent(text)}`,
    );
  });
});
