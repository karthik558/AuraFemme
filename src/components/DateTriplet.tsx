import { Choice } from './Controls'
import { useRef, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react'
import {
  addUtcDays,
  localToday,
  validDate,
  formatUtcDateLabel as labelDate,
} from '../utils/calculator'
import './DateTriplet.css'

export function DateTriplet({
  value,
  onChange,
  label,
  max = localToday(),
  name,
}: {
  value: string
  onChange: (date: string) => void
  label: string
  max?: string
  name?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [month, setMonth] = useState(max.slice(0, 7))
  const first = month + '-01',
    next = addUtcDays(first, 31).slice(0, 7)
  const offset = new Date(first).getUTCDay(),
    days = Number(addUtcDays(next + '-01', -1).slice(-2))
  const select = (date: string) => {
    onChange(date)
    ref.current?.close()
  }
  return (
    <div className="field-group date-picker-container">
      <span className="field-label">{label}</span>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        className="date-picker-trigger"
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => {
          setMonth((validDate(value) && value <= max ? value : max).slice(0, 7))
          ref.current?.showModal()
        }}
      >
        <CalendarDays size={17} />
        <span>{validDate(value) ? labelDate(value) : 'Select date'}</span>
        <ChevronDown size={16} />
      </button>
      <dialog
        ref={ref}
        className="date-picker-modal"
        onCancel={(event) => event.stopPropagation()}
        aria-label={label}
        onClick={(e) => {
          if (e.target === e.currentTarget) ref.current?.close()
        }}
      >
        <div onClick={(e) => e.stopPropagation()}>
          <div className="dp-header">
            <button
              type="button"
              className="dp-nav-btn"
              aria-label="Previous month"
              disabled={month <= '1900-01'}
              onClick={() => setMonth(addUtcDays(first, -1).slice(0, 7))}
            >
              <ChevronLeft size={18} />
            </button>
            <Choice
              label="Month"
              value={month.slice(5)}
              onChange={(v) => setMonth(month.slice(0, 5) + v)}
              options={Array.from({ length: 12 }, (_, i) => {
                const value = String(i + 1).padStart(2, '0')
                return {
                  value,
                  label: labelDate('2000-' + value + '-01', { month: 'long' }),
                  disabled: month.slice(0, 5) + value > max.slice(0, 7),
                }
              })}
            />
            <Choice
              label="Year"
              value={month.slice(0, 4)}
              onChange={(v) => {
                const d = v + month.slice(4)
                setMonth(d > max.slice(0, 7) ? max.slice(0, 7) : d)
              }}
              options={Array.from(
                { length: Number(max.slice(0, 4)) - 1899 },
                (_, i) => {
                  const value = String(Number(max.slice(0, 4)) - i)
                  return { value, label: value }
                },
              )}
            />
            <button
              type="button"
              className="dp-nav-btn"
              disabled={next > max.slice(0, 7)}
              aria-label="Next month"
              onClick={() => setMonth(next)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="dp-grid">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d} className="dp-weekday">
                {d}
              </span>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = addUtcDays(first, i)
              return (
                <button
                  type="button"
                  key={date}
                  style={{ gridColumnStart: i === 0 ? offset + 1 : undefined }}
                  aria-label={labelDate(date)}
                  aria-pressed={value === date}
                  disabled={date > max}
                  className={
                    'dp-cell ' +
                    (date === value
                      ? 'selected'
                      : date === localToday()
                        ? 'today'
                        : '')
                  }
                  onClick={() => select(date)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="row">
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => ref.current?.close()}
            >
              Cancel
            </button>
            {max === localToday() && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => select(max)}
              >
                Today
              </button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  )
}
