/**
 * Normalizes and validates Kyrgyzstan (+996) and international phone numbers.
 * Accepts: +996 555 123 456, 0555 123 456, 996555123456, +996(700)12-34-56
 * Returns canonical +996XXXXXXXXX format, or throws/returns null if invalid.
 */
export function normalizeKyrgyzPhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Allow only digits, +, spaces, hyphens, parentheses
  if (!/^[+\d\s\-()]+$/.test(trimmed)) {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');

  // Local 0XXXXXXXXX (10 digits starting with 0) -> +996XXXXXXXXX
  if (digits.length === 10 && digits.startsWith('0')) {
    return `+996${digits.slice(1)}`;
  }

  // 9 digits without leading 0 or country code (e.g. 555123456) -> +996555123456
  if (digits.length === 9 && /^[2-9]/.test(digits)) {
    return `+996${digits}`;
  }

  // Full +996XXXXXXXXX (12 digits starting with 996)
  if (digits.length === 12 && digits.startsWith('996')) {
    return `+${digits}`;
  }

  return null;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function formatKyrgyzPhoneDisplay(phone: string | null | undefined): string {
  if (!phone) return '';
  const m = phone.match(/^\+996(\d{3})(\d{3})(\d{3})$/);
  if (!m) return phone;
  return `+996 ${m[1]} ${m[2]} ${m[3]}`;
}
