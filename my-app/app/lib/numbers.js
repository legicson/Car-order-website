// Converts "26,1", "26.1" or " 1 000,50 " into a number.
// Returns null when empty, NaN when it isn't a valid number.
export function parseDecimal(value) {
  if (value === null || value === undefined) return null;
  const s = String(value).trim().replace(/\s/g, "").replace(",", ".");
  if (s === "") return null;
  if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  return Number(s);
}