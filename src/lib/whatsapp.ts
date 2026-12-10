/**
 * Turns a phone number typed by an Indonesian customer into the international form WhatsApp expects
 * (country code 62, digits only). Returns null when it cannot be a mobile number. Nothing is stored.
 */
export function normalizeIdPhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = `62${digits.slice(1)}`;
  return /^62\d{8,13}$/.test(digits) ? digits : null;
}

/** Link that opens WhatsApp with the message ready. The phone is optional: without it the user picks the chat. */
export function buildWhatsAppUrl(text: string, phone?: string): string {
  const params = [`text=${encodeURIComponent(text)}`];
  if (phone) params.unshift(`phone=${phone}`);
  return `https://api.whatsapp.com/send?${params.join("&")}`;
}
