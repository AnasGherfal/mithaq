// Accept the digit sets used by Arabic and Persian keyboards without changing
// other characters or silently truncating a pasted phone number.
export function normalizeArabicDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit.charCodeAt(0) >= 0x06f0 ? 0x06f0 : 0x0660)),
  );
}

export function normalizeLibyanMobile(value: string): string | null {
  const compact = normalizeArabicDigits(value).replace(/[\s()-]/g, "");
  const match = compact.match(/^(?:(?:\+218|00218|218)?0?)?(9\d{8})$/);
  return match ? match[1] : null;
}

export function normalizeVerificationCode(value: string): string {
  return normalizeArabicDigits(value).replace(/\D/g, "").slice(0, 6);
}
