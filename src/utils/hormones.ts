import type { Metrics } from './calculator'
// Illustrative relative curves for education only. Never used for predictions.
export function hormoneIllustration(
  metrics: Pick<Metrics, 'cycleLength' | 'ovulationDay'>,
) {
  const data = []
  const cLength = metrics.cycleLength
  const ovDay = metrics.ovulationDay
  for (let d = 1; d <= cLength; d++) {
    const estrogen =
      40 +
      Math.max(0, 160 * Math.exp(-Math.pow(d - (ovDay - 1), 2) / 8)) +
      Math.max(0, 50 * Math.exp(-Math.pow(d - (ovDay + 7), 2) / 18))
    const progesterone =
      d < ovDay
        ? 5
        : 5 + Math.max(0, 95 * Math.exp(-Math.pow(d - (ovDay + 7), 2) / 20))
    data.push({
      day: `Day ${d}`,
      dayIndex: d,
      Estrogen: estrogen,
      Progesterone: progesterone,
    })
  }
  return data
}
