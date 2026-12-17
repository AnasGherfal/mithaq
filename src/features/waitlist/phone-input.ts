export function normalizeArabicDigits(value: string): string {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) =>
    String(
      digit.charCodeAt(0) - (digit.charCodeAt(0) >= 0x06f0 ? 0x06f0 : 0x0660),
    ),
  );
}

export function normalizeWaitlistPhone(value: string): string | null {
  const compact = normalizeArabicDigits(value).replace(/[\s()-]/g, "");
  const libyan = compact.match(/^(?:(?:\+218|00218|218)?0?)?(9\d{8})$/);
  if (libyan?.[1]) return `+218${libyan[1]}`;

  const international = compact.startsWith("00")
    ? `+${compact.slice(2)}`
    : compact;
  if (international.startsWith("+218")) return null;
  return /^\+[1-9]\d{7,14}$/.test(international) ? international : null;
}

export function normalizeWaitlistCode(value: string): string {
  return normalizeArabicDigits(value).replace(/\D/g, "").slice(0, 6);
}
