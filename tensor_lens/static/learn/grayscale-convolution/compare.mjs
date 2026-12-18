export const weights = [1, 2, 4];
const means = [.485,.456,.406], stds = [.229,.224,.225];
const total = xs => xs.reduce((sum, v) => sum + v, 0);

export function compare(gray, normalize = false) {
  if (!Number.isFinite(gray) || gray < 0 || gray > 1) throw new RangeError('Pick a grayscale value between 0 and 1.');
  const inputs = weights.map((_, i) => normalize ? (gray - means[i]) / stds[i] : gray);
  const contributions = inputs.map((v, i) => v * weights[i]);
  return { inputs, contributions, reference: total(contributions), sum: gray * total(weights), mean: gray * total(weights) / weights.length };
}
