export function compare(p) {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) throw new RangeError('Choose a probability between 0 and 1.');
  const q = 1 / (1 + Math.exp(1 - 2 * p));
  return { intended: p, actual: q, expectedLoss: -Math.log(p), mistakenLoss: Math.log1p(Math.exp(1 - 2 * p)) };
}
