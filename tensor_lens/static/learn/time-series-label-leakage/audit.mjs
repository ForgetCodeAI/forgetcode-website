const MAX_ROWS = 1000;
const ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

function instant(text, field) {
  const ms = ISO.test(text) ? Date.parse(text) : NaN;
  if (!Number.isFinite(ms) || new Date(ms).toISOString().replace('.000Z', 'Z') !== text) {
    throw new Error(field + ': use a real UTC timestamp such as 2026-01-05T09:00:00Z.');
  }
  return ms;
}

export function parseRows(text) {
  if (text.length > 120_000) throw new Error('Input is too large.');
  const lines = text.trim().split(/\r?\n/);
  if (lines.shift()?.trim() !== 'row,prediction_at,label_ready_at') {
    throw new Error('Start with row,prediction_at,label_ready_at.');
  }
  if (lines.length === 0 || lines.length > MAX_ROWS) throw new Error('Enter 1 to 1,000 rows.');
  const used = new Set();
  return lines.map((line, idx) => {
    const parts = line.split(',').map(p => p.trim());
    const [id, prediction, ready] = parts;
    if (parts.length !== 3 || !id || id.length > 60 || used.has(id)) {
      throw new Error('Line ' + (idx + 2) + ': use a unique row label and two timestamps.');
    }
    used.add(id);
    const predictedAt = instant(prediction, 'Line ' + (idx + 2) + ' prediction');
    const labelReadyAt = instant(ready, 'Line ' + (idx + 2) + ' label availability');
    if (labelReadyAt < predictedAt) throw new Error('Line ' + (idx + 2) + ': label availability precedes prediction.');
    return {id, predictedAt, labelReadyAt, prediction, ready, order: idx};
  });
}

export function auditSplit(text, fit, gap) {
  const fitAt = instant(fit, 'Fit cutoff');
  if (!Number.isInteger(gap) || gap < 0 || gap > MAX_ROWS) throw new Error('Row gap must be a whole number from 0 to 1,000.');
  const rows = parseRows(text).sort((a,b) => a.predictedAt - b.predictedAt || a.order - b.order);
  const future = rows.filter(row => row.predictedAt >= fitAt);
  const candidates = rows.filter(row => row.predictedAt < fitAt);
  const retained = Math.max(0, candidates.length - gap);
  const result = candidates.map((row, i) => ({
    ...row,
    keptByGap: i < retained,
    // At the cutoff, sequencing is ambiguous. Require evidence it was ready earlier.
    labelKnown: row.labelReadyAt < fitAt
  }));
  return {fitAt, candidates: result, future, leaks: result.filter(row => row.keptByGap && !row.labelKnown),
    allowed: result.filter(row => row.labelKnown)};
}

const row = (id, day, readyDay, readyTime='18:00:00') =>
  `${id},2026-01-${day}T09:00:00Z,2026-01-${readyDay}T${readyTime}Z`;
const header = 'row,prediction_at,label_ready_at';
export const presets = {
  panel: {fit:'2026-01-09T09:00:00Z', gap:5, text:[header,
    ...['A','B','C'].flatMap(s => [row('05-'+s,'05','07'),row('06-'+s,'06','08'),
      row('07-'+s,'07','09'),row('08-'+s,'08','10'),row('09-'+s,'09','11')])].join('\n')},
  single: {fit:'2026-01-09T09:00:00Z', gap:2, text:[header,
    row('05','05','07'),row('06','06','08'),row('07','07','09'),row('08','08','10'),
    row('09','09','11')].join('\n')},
};
