export type ThemeMode = 'light' | 'dark'
export type CycleGoal = 'track' | 'conceive' | 'avoid'
export type TabKey =
  'overview' | 'calendar' | 'safety' | 'reports' | 'history' | 'reference'

export interface CycleInput {
  lastPeriodDate: string
  cycleLength: number
  bleedingDuration: number
  lutealPhaseLength: number
  goal: CycleGoal
}
export interface DailyLog {
  dateIso: string
  symptoms: string[]
  mood: string | null
  notes: string
}

export interface UserProfile {
  name: string
  managementType: 'self' | 'other'
  lastPeriodDate: string
  cycleLength: number
  bleedingDuration: number
}

export interface SavedAccount {
  id: string
  profile: UserProfile
  lastPeriodDate: string
  cycleLength: number
  bleedingDuration: number
  lutealPhaseLength: number
  goal: CycleGoal
  lastIntercourseDate: string
  logs: Record<string, DailyLog>
  pastPeriodDates: string[]
}
