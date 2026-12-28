import { localToday, periodDates, validCycle, validDate } from './calculator.ts'
import type { CycleInput, DailyLog, UserProfile } from '../types'
type Backup = {
  baseline: CycleInput & {
    pastPeriodDates?: string[]
    lastIntercourseDate?: string
  }
  userProfile: UserProfile
  logs?: Record<string, DailyLog>
}
export function readBackup(text: string, today = localToday()) {
  const data: Backup = JSON.parse(text)
  const { baseline: b, userProfile: p, logs = {} } = data
  if (
    !p ||
    typeof p.name !== 'string' ||
    !p.name.trim() ||
    !['self', 'other'].includes(p.managementType) ||
    !b ||
    !validCycle(b, today) ||
    !Array.isArray(b.pastPeriodDates ?? []) ||
    !(b.pastPeriodDates ?? []).every((d) => validDate(d) && d <= today) ||
    !logs ||
    Array.isArray(logs) ||
    typeof logs !== 'object' ||
    !Object.entries(logs).every(
      ([date, l]) =>
        validDate(date) &&
        l.dateIso === date &&
        typeof l.notes === 'string' &&
        Array.isArray(l.symptoms) &&
        l.symptoms.every((s) => typeof s === 'string') &&
        (l.mood === null || typeof l.mood === 'string'),
    )
  )
    throw new Error('Invalid profile backup')
  const { cycleLength, bleedingDuration, lutealPhaseLength, goal } = b
  const dates = periodDates(
    [...(b.pastPeriodDates ?? []), b.lastPeriodDate],
    today,
  )
  return {
    ...dates,
    cycleLength,
    bleedingDuration,
    lutealPhaseLength,
    goal,
    logs,
    lastIntercourseDate: validDate(b.lastIntercourseDate)
      ? b.lastIntercourseDate
      : today,
    userProfile: {
      name: p.name,
      managementType: p.managementType,
      lastPeriodDate: dates.lastPeriodDate,
      cycleLength,
      bleedingDuration,
    },
  }
}
