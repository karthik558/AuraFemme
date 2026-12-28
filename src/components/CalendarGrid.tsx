import { useState } from 'react'
import {
  Star,
  Droplet,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
} from 'lucide-react'
import {
  addUtcDays,
  dayInfo,
  formatUtcDateLabel,
  type Metrics,
} from '../utils/calculator'
import { useAppStore } from '../store'
import './CalendarGrid.css'
export function CalendarGrid({
  metrics: m,
  open,
}: {
  metrics: Metrics
  open: (date: string) => void
}) {
  const { logs, pastPeriodDates } = useAppStore()
  const [month, setMonth] = useState(m.todayIso.slice(0, 7))
  const first = month + '-01',
    next = addUtcDays(first, 31).slice(0, 7)
  const offset = new Date(first).getUTCDay(),
    count = Number(addUtcDays(next + '-01', -1).slice(-2))
  const monthLabel = formatUtcDateLabel(first, {
    month: 'long',
    year: 'numeric',
  })
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const prevMonth = () => setMonth(addUtcDays(first, -1).slice(0, 7))
  const nextMonth = () => setMonth(next)
  const goToToday = () => setMonth(m.todayIso.slice(0, 7))
  return (
    <section className="glass-card calendar-grid-section">
      <div className="calendar-header">
        <div className="calendar-legend-glass">
          <LegendDot label="Bleeding" color="#f43f5e" />
          <LegendDot label="Follicular" color="#06b6d4" />
          <LegendDot label="Fertile" color="#f59e0b" />
          <LegendDot label="Luteal" color="#d946ef" />
        </div>

        <div className="calendar-nav-wrapper">
          <div className="calendar-nav-pill">
            <button
              className="nav-btn"
              disabled={month <= '1900-01'}
              onClick={prevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft size={20} />
            </button>
            <h2 className="calendar-month-label">{monthLabel}</h2>
            <button
              className="nav-btn"
              disabled={month >= '9998-12'}
              onClick={nextMonth}
              aria-label="Next month"
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <button
            className="btn-today"
            onClick={goToToday}
            aria-label="Go to today"
          >
            <CalendarIcon size={16} />
            <span className="hide-on-mobile">Today</span>
          </button>
        </div>
      </div>

      <div className="calendar-grid-wrapper">
        <div className="calendar-weekdays">
          {weekdays.map((day) => (
            <div key={day} className="weekday-label">
              {day}
            </div>
          ))}
        </div>

        <div className="calendar-days-grid">
          {Array.from({ length: count }, (_, i) => {
            const date = addUtcDays(first, i),
              day = dayInfo(date, m, pastPeriodDates)
            const active = date === m.todayIso
            const phase = day?.bleeding
              ? 'menstruation'
              : day?.fertile
                ? 'ovulation'
                : day?.phase.toLowerCase()
            const text = day?.bleeding
              ? 'Period'
              : day?.peak
                ? 'Ovulation'
                : day?.fertile
                  ? 'Fertile'
                  : day?.phase === 'Phase unknown'
                    ? ''
                    : day?.phase
            const description = [
              formatUtcDateLabel(date),
              day?.recorded ? 'Recorded start' : '',
              day?.fertile ? 'Estimated fertile window' : '',
              text,
              day?.peak ? 'Estimated ovulation' : '',
              logs[date] ? 'Entry' : '',
            ]
              .filter(Boolean)
              .join(', ')
            return (
              <button
                key={date}
                aria-label={description}
                title={description}
                aria-current={active ? 'date' : undefined}
                style={{ gridColumnStart: i === 0 ? offset + 1 : undefined }}
                className={
                  'calendar-day-cell ' +
                  (text ? 'phase-' + phase : '') +
                  (day?.fertile && day.bleeding ? ' overlap' : '') +
                  (active ? ' active' : '')
                }
                onClick={() => open(date)}
              >
                <span className="cell-top">
                  <span className="day-number-small">{i + 1}</span>
                  {day && text && (
                    <span className="cycle-day-badge">Day {day.day}</span>
                  )}
                </span>
                <span className="cell-content">
                  <span className="day-phase-indicator">
                    <span className="day-phase-text">{text}</span>
                  </span>
                  <span className="day-icons-small">
                    {day?.peak ? (
                      <Star className="day-icon-star" fill="currentColor" />
                    ) : day?.bleeding ? (
                      <Droplet className="day-icon-drop" fill="currentColor" />
                    ) : null}
                    {logs[date] && <i className="entry-dot" />}
                  </span>
                </span>
                {day?.recorded && <i className="start-line" />}
              </button>
            )
          })}
        </div>
      </div>
      <p className="metric-helper">
        Underline · recorded start · Dot · daily entry · Star · estimated
        ovulation
      </p>
    </section>
  )
}
function LegendDot({ label, color }: { label: string; color: string }) {
  return (
    <div className="legend-badge">
      <span
        className="legend-dot"
        style={{ background: color, boxShadow: `0 0 8px ${color}66` }}
      />
      <span className="legend-label">{label}</span>
    </div>
  )
}
