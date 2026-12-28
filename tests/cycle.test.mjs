import test from 'node:test'
import assert from 'node:assert/strict'
import {
  gapEstimates,
  cycleSuggestion,
  projectedStart,
  localToday,
  buildCycleMetrics,
  dayInfo,
  addUtcDays,
  periodDates,
  validCycle,
  validDate,
  diffUtcDays,
} from '../src/utils/calculator.ts'
import { readBackup } from '../src/utils/backup.ts'
const baseline = {
  lastPeriodDate: '2024-02-20',
  goal: 'track',
  cycleLength: 28,
  bleedingDuration: 5,
  lutealPhaseLength: 14,
}
const start = baseline.lastPeriodDate
const m = buildCycleMetrics(baseline, start)
test('day one and leap day arithmetic', () => {
  assert.equal(m.cycleDay, 1)
  assert.equal(m.nextPeriodIso, '2024-03-19')
  assert.equal(m.ovulationIso, '2024-03-04')
  assert.equal(m.fertileStart, '2024-02-28')
  assert.equal(m.fertileEnd, '2024-03-05')
  assert.equal(diffUtcDays('2024-03-11', '2024-03-09'), 2)
  assert.equal(localToday(new Date(2025, 0, 1, 0, 5)), '2025-01-01')
})
test('calendar matches summary at all cycle and luteal lengths', () => {
  for (let cycleLength = 21; cycleLength <= 40; cycleLength++)
    for (
      let lutealPhaseLength = 10;
      lutealPhaseLength <= 18;
      lutealPhaseLength++
    ) {
      const metrics = buildCycleMetrics(
        { ...baseline, cycleLength, lutealPhaseLength },
        start,
      )
      for (let i = 0; i < cycleLength; i++) {
        const date = addUtcDays(start, i),
          d = dayInfo(date, metrics)
        assert.equal(d.day, i + 1)
        assert.equal(d.peak, date === metrics.ovulationIso)
        assert.equal(
          d.fertile,
          date >= metrics.fertileStart && date <= metrics.fertileEnd,
        )
        assert.equal(d.bleeding, i < 5)
      }
    }
})
test('predictions never become records or assume a missed start happened', () => {
  assert.equal(dayInfo(m.nextPeriodIso, m).projected, true)
  assert.equal(dayInfo(m.nextPeriodIso, m).recorded, false)
  const due = buildCycleMetrics(baseline, m.nextPeriodIso)
  assert.equal(due.isOverdue, false)
  assert.equal(dayInfo(m.nextPeriodIso, due).bleeding, false)
  const late = buildCycleMetrics(baseline, '2024-05-05')
  assert.equal(late.isOverdue, true)
  assert.equal(dayInfo(late.todayIso, late).phase, 'Phase unknown')
})
test('same-month starts, duplicates and irregular intervals', () => {
  const dates = periodDates(
    ['2024-01-01', '2024-01-25', '2024-01-25', start],
    start,
  )
  assert.deepEqual(dates.pastPeriodDates, ['2024-01-01', '2024-01-25'])
  assert.equal(dayInfo('2024-01-24', m, dates.pastPeriodDates).day, 24)
  assert.equal(dayInfo('2024-01-25', m, dates.pastPeriodDates).day, 1)
  assert.equal(dayInfo('2024-01-10', m, dates.pastPeriodDates).peak, true)
  assert.equal(dayInfo('2024-02-19', m, ['2024-02-16']).fertile, false)
})
test('invalid dates, future starts and fractional lengths rejected', () => {
  assert.equal(validDate('2025-02-29'), false)
  assert.equal(validCycle(baseline, '2024-02-19'), false)
  assert.equal(validCycle({ ...baseline, cycleLength: 28.5 }), false)
})
test('backup validates all logs and cannot override store actions', () => {
  const data = {
    baseline: { ...baseline, addLog: null },
    userProfile: { name: 'Test', managementType: 'self' },
    logs: {
      [start]: { dateIso: start, notes: 'ok', mood: null, symptoms: [] },
    },
  }
  const result = readBackup(JSON.stringify(data))
  assert.equal(result.addLog, undefined)
  assert.equal(result.logs[start].notes, 'ok')
  data.logs[start].symptoms = [{}]
  assert.throws(() => readBackup(JSON.stringify(data)))
})
test('dashboard countdown retains past ovulation and due-day status', () => {
  const peak = buildCycleMetrics(baseline, m.ovulationIso)
  assert.equal(peak.ovulationCountdown, 0)
  assert.equal(peak.currentPhase, 'ovulation')
  const following = buildCycleMetrics(baseline, m.fertileEnd)
  assert.equal(following.ovulationCountdown, -1)
  assert.equal(following.currentPhase, 'luteal')
  assert.equal(dayInfo(m.fertileEnd, m).fertile, true)
  assert.equal(
    buildCycleMetrics(baseline, m.nextPeriodIso).currentPhase,
    'unknown',
  )
})
test('future starts continue across years without creating records', () => {
  const far = addUtcDays(start, 28 * 40)
  assert.equal(projectedStart(addUtcDays(far, -1), start, 28), far)
  assert.equal(dayInfo(far, m).day, 1)
  assert.equal(dayInfo(far, m).recorded, false)
  assert.equal(dayInfo(addUtcDays(far, 13), m).peak, true)
  const overdue = buildCycleMetrics(baseline, '2024-05-05')
  assert.equal(dayInfo(far, overdue).bleeding, true)
  assert.equal(dayInfo(addUtcDays(far, 13), overdue).fertile, false)
})
test('actual dates replace forecasts and suggest a length from recent intervals', () => {
  const past = ['2026-11-22']
  assert.equal(cycleSuggestion(past, '2026-12-19').days, 27)
  assert.equal(cycleSuggestion(past, '2026-12-13').days, 21)
  const history = ['2026-10-25', ...past]
  assert.equal(cycleSuggestion(history, '2026-12-19').days, 28)
  assert.equal(cycleSuggestion(history, '2026-12-13').days, 25)
  assert.equal(projectedStart('2026-12-22', '2026-12-13', 25), '2027-01-07')
  assert.equal(cycleSuggestion(past, '2026-11-30').days, null)
  assert.deepEqual(cycleSuggestion(history, '2026-11-30'), {
    latest: 8,
    count: 1,
    excluded: 1,
    days: 28,
  })
  const dates = Array.from({ length: 7 }, (_, i) => addUtcDays(start, 28 * i))
  assert.equal(
    cycleSuggestion(['2024-01-30', ...dates.slice(0, 6)], dates[6]).days,
    28,
  )
})

test('April, May and December gaps are estimates only and recalculate when a known start is added', () => {
  const past = ['2026-04-10', '2026-05-16'],
    last = '2026-12-08'
  const metrics = buildCycleMetrics({ ...baseline, lastPeriodDate: last }, last)
  assert.equal(cycleSuggestion(past, last).days, 36)
  const estimates = gapEstimates(past[1], last, 36)
  assert.equal(estimates.length, 5)
  for (const date of estimates) {
    const info = dayInfo(date, metrics, past)
    assert.equal(info.projected, true)
    assert.equal(info.recorded, false)
    assert.equal(info.fertile, false)
    assert.equal(info.day, 1)
  }
  const inserted = addUtcDays(estimates[1], 2)
  const updated = periodDates([last, ...past, inserted], last)
  assert.equal(updated.lastPeriodDate, last)
  assert.equal(
    dayInfo(inserted, metrics, updated.pastPeriodDates).recorded,
    true,
  )
  assert.equal(
    dayInfo(estimates[1], metrics, updated.pastPeriodDates).projected,
    false,
  )
  assert.equal(gapEstimates(past[0], past[1], 36).length, 0)
})
