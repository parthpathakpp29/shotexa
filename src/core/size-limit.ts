/** Decimal file-size units used across the utilities, as powers of ten. */
export const SIZE_UNITS = { KB: 3, MB: 6 } as const;
export type SizeUnit = keyof typeof SIZE_UNITS;

const DECIMAL = /^([+-]?)(?=\.?\d)(\d*)\.?(\d*)(?:e([+-]?\d{1,4}))?$/i;

/**
 * Turns an optional maximum-size entry into whole bytes. Only an empty entry means "no limit".
 * The decimal point is shifted in the text, so binary rounding can never raise the limit.
 * Fractions of a byte are dropped for the same reason.
 */
export function parseMaximumSize(raw: string, unit: SizeUnit): number | null {
  const text = raw.trim();
  if (!text) return null;
  const match = DECIMAL.exec(text);
  if (!match) throw new Error("Enter the maximum size as a number, such as 50 or 0.5. Leave it empty for no limit.");
  const [, sign, whole, fraction, exponent = "0"] = match;
  const digits = whole + fraction;
  if (sign === "-" || /^0+$/.test(digits)) throw new Error("The maximum size must be greater than zero. Leave it empty for no limit.");
  const point = whole.length + SIZE_UNITS[unit] + Number(exponent);
  const significant = digits.replace(/^0+/, "");
  const integerDigits = point - (digits.length - significant.length);
  if (integerDigits <= 0) throw new Error(`The maximum size must be at least 1 byte (${unit === "KB" ? "0.001 KB" : "0.000001 MB"}). Leave it empty for no limit.`);
  const bytes = integerDigits > 16 ? Infinity : Number(significant.slice(0, integerDigits).padEnd(integerDigits, "0"));
  if (!Number.isSafeInteger(bytes)) throw new Error("The maximum size is too large. Enter a smaller number or leave it empty for no limit.");
  return bytes;
}

export const formatSizeLimit = (bytes: number, unit: SizeUnit) => String(bytes / 10 ** SIZE_UNITS[unit]);

/** Re-expresses a valid entry in another unit and leaves anything else exactly as typed. */
export function convertSizeEntry(raw: string, from: SizeUnit, to: SizeUnit): string {
  try {
    const bytes = parseMaximumSize(raw, from);
    return bytes === null ? raw : formatSizeLimit(bytes, to);
  } catch {
    return raw;
  }
}
