const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅐': 1 / 7,
  '⅑': 1 / 9,
  '⅒': 0.1,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅕': 0.2,
  '⅖': 0.4,
  '⅗': 0.6,
  '⅘': 0.8,
  '⅙': 1 / 6,
  '⅚': 5 / 6,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

const CLEAN_FRACTION_TABLE: Array<{ value: number; symbol: string }> = [
  { value: 1 / 8, symbol: '⅛' },
  { value: 1 / 6, symbol: '⅙' },
  { value: 1 / 4, symbol: '¼' },
  { value: 1 / 3, symbol: '⅓' },
  { value: 3 / 8, symbol: '⅜' },
  { value: 1 / 2, symbol: '½' },
  { value: 5 / 8, symbol: '⅝' },
  { value: 2 / 3, symbol: '⅔' },
  { value: 3 / 4, symbol: '¾' },
  { value: 5 / 6, symbol: '⅚' },
  { value: 7 / 8, symbol: '⅞' },
];

const WEIGHT_VOLUME_UNITS = new Set([
  'g',
  'gr',
  'gramos',
  'ml',
  'cc',
  'cl',
]);

/**
 * Parses a numeric/fraction token such as "1 1/2", "1½", "3/4", "2,5", "½".
 */
export function parseAmountToken(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '.');
  if (!cleaned) return null;

  // Mixed number with unicode fraction: e.g. "1½" or "1 ½"
  const unicodeMixed = cleaned.match(/^(\d+)\s*([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/);
  if (unicodeMixed) {
    return Number(unicodeMixed[1]) + (UNICODE_FRACTIONS[unicodeMixed[2]] ?? 0);
  }

  // Standalone unicode fraction: e.g. "½"
  if (UNICODE_FRACTIONS[cleaned] !== undefined) {
    return UNICODE_FRACTIONS[cleaned];
  }

  // Mixed ASCII fraction: e.g. "1 1/2"
  const asciiMixed = cleaned.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (asciiMixed) {
    const den = Number(asciiMixed[3]);
    if (den === 0) return null;
    return Number(asciiMixed[1]) + Number(asciiMixed[2]) / den;
  }

  // Simple ASCII fraction: e.g. "3/4"
  const asciiFraction = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (asciiFraction) {
    const den = Number(asciiFraction[2]);
    if (den === 0) return null;
    return Number(asciiFraction[1]) / den;
  }

  // Plain integer or decimal
  if (/^\d+(\.\d+)?$/.test(cleaned)) {
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

/**
 * Scales an amount cleanly from originalServings to targetServings.
 */
export function scaleAmount(
  amount: number | null | undefined,
  originalServings: number,
  targetServings: number
): number | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return null;
  }
  const base = originalServings > 0 ? originalServings : 1;
  const target = targetServings > 0 ? targetServings : 1;
  return (amount * target) / base;
}

/**
 * Formats a scaled culinary quantity using readable fractions (¼, ⅓, ½, ⅔, ¾...)
 * or clean rounded integers for metric weights/volumes (g, ml).
 */
export function formatCulinaryAmount(value: number | null | undefined, unit = ''): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
    return '';
  }

  const normalizedUnit = unit.trim().toLowerCase();

  // For grams / milliliters above 10, round to clean integers (or nearest 5 above 100)
  if (WEIGHT_VOLUME_UNITS.has(normalizedUnit)) {
    if (value >= 100) {
      return String(Math.round(value / 5) * 5);
    }
    if (value >= 10) {
      return String(Math.round(value));
    }
    const rounded = Math.round(value * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
  }

  // Large numbers don't need fractions
  if (value >= 20) {
    return String(Math.round(value));
  }

  const whole = Math.floor(value);
  const remainder = value - whole;

  if (remainder < 0.06) {
    return whole === 0 ? '⅛' : String(whole);
  }
  if (remainder > 0.94) {
    return String(whole + 1);
  }

  // Find closest culinary fraction
  let closest = CLEAN_FRACTION_TABLE[0];
  let bestDiff = Math.abs(remainder - closest.value);
  for (const candidate of CLEAN_FRACTION_TABLE) {
    const diff = Math.abs(remainder - candidate.value);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = candidate;
    }
  }

  if (bestDiff <= 0.07) {
    return whole > 0 ? `${whole} ${closest.symbol}` : closest.symbol;
  }

  const roundedDecimal = Math.round(value * 10) / 10;
  return Number.isInteger(roundedDecimal)
    ? String(roundedDecimal)
    : roundedDecimal.toFixed(1).replace('.', ',');
}

export function formatIngredientQuantity(
  amount: number | null,
  amountMax: number | null | undefined,
  unit: string,
  originalServings: number,
  targetServings: number
): string {
  const scaledMin = scaleAmount(amount, originalServings, targetServings);
  const scaledMax = scaleAmount(amountMax, originalServings, targetServings);

  const minStr = formatCulinaryAmount(scaledMin, unit);
  const maxStr = formatCulinaryAmount(scaledMax, unit);

  const qty = minStr && maxStr && minStr !== maxStr ? `${minStr}–${maxStr}` : minStr;
  if (!qty) return unit ? unit : '';
  return unit ? `${qty} ${unit}` : qty;
}
