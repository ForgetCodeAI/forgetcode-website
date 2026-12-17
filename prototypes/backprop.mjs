export function forward(hiddenWeight, outputWeight) {
  const z = 2 * hiddenWeight - 1;
  const h = Math.max(0, z);
  const prediction = outputWeight * h;
  return {z, h, prediction, loss: (prediction - 1) ** 2};
}
export function experiment(layer, after) {
  if (layer !== 'hidden' && layer !== 'output') throw new RangeError('Unknown weight');
  const before = forward(1,3);
  const next = layer === 'hidden' ? forward(after,3) : forward(1,after);
  return {before,next,gradient:layer === 'hidden' ? 24 : 4};
}
