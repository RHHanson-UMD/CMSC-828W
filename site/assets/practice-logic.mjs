/** Pure numeric practice checker; no DOM, dependencies or instructor content. */

// Minus-like characters a reader may type or paste for a negative sign: U+2212 MINUS SIGN, U+2012 to U+2015
// (figure dash, en dash, em dash, horizontal bar), U+FE63 SMALL HYPHEN-MINUS and U+FF0D FULLWIDTH HYPHEN-MINUS.
// They are read as the ASCII hyphen-minus "-".
const MINUS_LIKE = /[\u2212\u2012-\u2015\uFE63\uFF0D]/g;

export function checkNumericAnswer(raw, expected, tolerance = 1e-9) {
  if (!Number.isFinite(expected) || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError('Expected answer and tolerance must be finite; tolerance cannot be negative');
  }
  if (typeof raw !== 'string') return { status: 'invalid' };
  const trimmed = raw.trim().replace(MINUS_LIKE, '-');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(trimmed)) {
    return { status: 'invalid' };
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { status: 'invalid' };
  return { status: Math.abs(value - expected) <= tolerance ? 'correct' : 'incorrect', value };
}
