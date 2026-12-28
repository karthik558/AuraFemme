import type { CycleInput } from '../types'

export function localToday(date = new Date()) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
    .toISOString()
    .slice(0, 10)
}
export function validDate(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '1900-01-01' &&
    Number.isFinite(Date.parse(value)) &&
    addUtcDays(value, 0) === value
  )
}
export function addUtcDays(iso: string, days: number) {
  return new Date(Date.parse(iso) + days * 86400000).toISOString().slice(0, 10)
}
export function diffUtcDays(later: string, earlier: string) {
  return (Date.parse(later) - Date.parse(earlier)) / 86400000
}
export function formatUtcDateLabel(
  iso: string,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
) {
  return new Date(iso).toLocaleDateString('en-GB', {
    ...options,
    timeZone: 'UTC',
  })
}
export function validCycle(input: CycleInput, today = localToday()) {
  const {
    lastPeriodDate,
    cycleLength,
    bleedingDuration,
    lutealPhaseLength,
    goal,
  } = input
  return (
    validDate(lastPeriodDate) &&
    lastPeriodDate <= today &&
    ['track', 'avoid', 'conceive'].includes(goal) &&
    [cycleLength, bleedingDuration, lutealPhaseLength].every(
      Number.isInteger,
    ) &&
    cycleLength >= 21 &&
    cycleLength <= 40 &&
    bleedingDuration >= 2 &&
    bleedingDuration <= 10 &&
    lutealPhaseLength >= 10 &&
    lutealPhaseLength <= 18
  )
}
export function buildCycleMetrics(input: CycleInput, todayIso = localToday()) {
  if (!validCycle(input, todayIso))
    throw new RangeError('Check cycle dates and durations')
  const {
    lastPeriodDate: start,
    cycleLength: length,
    lutealPhaseLength: luteal,
  } = input
  const cycleDay = diffUtcDays(todayIso, start) + 1
  const ovulationDay = length - luteal
  const currentPhase =
    cycleDay > length
      ? 'unknown'
      : cycleDay <= input.bleedingDuration
        ? 'menstruation'
        : cycleDay < ovulationDay
          ? 'follicular'
          : cycleDay === ovulationDay
            ? 'ovulation'
            : 'luteal'
  const currentPhaseLabel = {
    unknown: 'Awaiting start',
    menstruation: 'Menstrual',
    follicular: 'Follicular',
    ovulation: 'Ovulation',
    luteal: 'Luteal',
  }[currentPhase]
  const nextPeriodIso = addUtcDays(start, length)
  const nextPeriodCountdown = diffUtcDays(nextPeriodIso, todayIso)
  return {
    ...input,
    todayIso,
    cycleDay,
    ovulationDay,
    currentPhase,
    currentPhaseLabel,
    ovulationCountdown: ovulationDay - cycleDay,
    fertileWindowStart: Math.max(1, ovulationDay - 5),
    fertileWindowEnd: ovulationDay + 1,
    ovulationIso: addUtcDays(start, ovulationDay - 1),
    fertileStart: addUtcDays(start, Math.max(0, ovulationDay - 6)),
    fertileEnd: addUtcDays(start, ovulationDay),
    nextPeriodIso,
    nextPeriodCountdown,
    isOverdue: nextPeriodCountdown < 0,
  }
}
export type Metrics = ReturnType<typeof buildCycleMetrics>

// Use confirmed starts for past intervals. Never promote an estimate to a record.
export function dayInfo(date: string, m: Metrics, past: string[] = []) {
  const start =
    date >= m.lastPeriodDate
      ? m.lastPeriodDate
      : past
          .filter((d) => d <= date)
          .sort()
          .at(-1)
  if (!start) return null
  const elapsed = diffUtcDays(date, start)
  const current = start === m.lastPeriodDate
  const next = current
    ? m.nextPeriodIso
    : [...past, m.lastPeriodDate].filter((d) => d > start).sort()[0]
  const length = diffUtcDays(next, start)
  const projected = current && elapsed >= length
  const unknown =
    projected && (m.nextPeriodCountdown <= 0 || elapsed >= length * 7)
  const day = unknown || !projected ? elapsed + 1 : (elapsed % length) + 1
  const peak = length - m.lutealPhaseLength
  const modelled = !unknown && length >= 21 && length <= 40
  return {
    day,
    recorded: elapsed === 0,
    projected: projected && !unknown,
    bleeding: !unknown && day <= m.bleedingDuration,
    fertile: modelled && day >= peak - 5 && day <= peak + 1,
    peak: modelled && day === peak,
    phase: !modelled
      ? 'Phase unknown'
      : day <= m.bleedingDuration
        ? 'Menstrual'
        : day < peak
          ? 'Follicular'
          : day === peak
            ? 'Estimated ovulation'
            : 'Luteal',
  }
}
export function periodDates(dates: string[], today = localToday()) {
  const sorted = [
    ...new Set(dates.filter((d) => validDate(d) && d <= today)),
  ].sort()
  return {
    lastPeriodDate: sorted.at(-1)!,
    pastPeriodDates: sorted.slice(0, -1),
  }
}
