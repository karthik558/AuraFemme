import { Choice, SearchField } from './Controls'
import { useState } from 'react'
import {
  addUtcDays,
  diffUtcDays,
  gapEstimates,
  cycleSuggestion,
  formatUtcDateLabel as label,
  type Metrics,
} from '../utils/calculator'
import { useAppStore } from '../store'

export function HistoryDashboard({
  metrics: m,
  open,
}: {
  metrics: Metrics
  open: (date: string) => void
}) {
  const { logs, pastPeriodDates } = useAppStore()
  const [filter, setFilter] = useState('all')
  const since =
    filter === 'current'
      ? m.lastPeriodDate
      : filter === 'week'
        ? addUtcDays(m.todayIso, -6)
        : ''
  const [query, setQuery] = useState('')
  const dates = [m.lastPeriodDate, ...pastPeriodDates.slice().reverse()]
  const lengths = dates.slice(1).map((d, i) => diffUtcDays(dates[i], d))
  const usable = lengths.filter((n) => n >= 21 && n <= 40)
  const usual =
    cycleSuggestion(pastPeriodDates, m.lastPeriodDate).days ?? m.cycleLength
  const entries = Object.values(logs)
    .filter(
      (l) =>
        l.dateIso >= since &&
        (!since || l.dateIso <= m.todayIso) &&
        [l.dateIso, l.mood, ...l.symptoms, l.notes]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
  return (
    <div className="split">
      <section className="sheet">
        <h2>Period starts</h2>
        <p>
          {usable.length
            ? 'Average cycle length of ' +
              Number(
                (usable.reduce((a, b) => a + b) / usable.length).toFixed(1),
              ) +
              ' days. Only intervals of 21–40 days are included.'
            : 'Record another start in the calendar to compare intervals.'}
        </p>
        {dates.map((date, i) => {
          const estimates = i ? gapEstimates(date, dates[i - 1], usual) : []
          return (
            <div key={date}>
              <button className="entry" onClick={() => open(date)}>
                {label(date)}
                <span>
                  {i
                    ? lengths[i - 1] +
                      (lengths[i - 1] > 40 ? ' days between records' : ' days')
                    : 'Current cycle'}
                </span>
              </button>
              {!!estimates.length && (
                <details className="gap-details">
                  <summary>
                    {estimates.length} possible missing{' '}
                    {estimates.length === 1 ? 'start' : 'starts'}
                  </summary>
                  <p>
                    Estimated between recorded dates using a {usual}-day cycle
                    as a guide. Select a date to confirm it if known.
                  </p>
                  {estimates.map((d) => (
                    <button key={d} className="entry" onClick={() => open(d)}>
                      {label(d)}
                      <span>Estimated</span>
                    </button>
                  ))}
                </details>
              )}
            </div>
          )
        })}
      </section>
      <section className="sheet">
        <h2>Daily entries</h2>
        <div className="fields">
          <SearchField
            label="Search entries"
            value={query}
            onChange={setQuery}
          />
          <Choice
            label="Date range"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All dates' },
              { value: 'current', label: 'This cycle' },
              { value: 'week', label: 'Last 7 days' },
            ]}
          />
        </div>
        {entries.length === 0 && <p>No matching entries.</p>}
        {entries.map((l) => (
          <button
            className="entry"
            key={l.dateIso}
            onClick={() => open(l.dateIso)}
          >
            <strong>{label(l.dateIso)}</strong>
            <span>
              {[l.mood, ...l.symptoms, l.notes].filter(Boolean).join(' · ') ||
                'Daily entry'}
            </span>
          </button>
        ))}
      </section>
    </div>
  )
}
