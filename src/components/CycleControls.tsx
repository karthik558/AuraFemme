import { CycleSuggestion } from './CycleSuggestion'
import { useState } from 'react'
import { Activity, Baby, ShieldCheck, X } from 'lucide-react'
import { DateTriplet } from './DateTriplet'
import {
  addUtcDays,
  formatUtcDateLabel,
  type Metrics,
} from '../utils/calculator'
import { useAppStore } from '../store'
import { changeStart } from '../utils/changeStart'
import type { CycleInput } from '../types'
export function CycleControls({
  metrics: m,
  change,
  dirty,
  save,
  discard,
}: {
  metrics: Metrics
  change: (input: Partial<CycleInput>) => void
  dirty: boolean
  save: () => void
  discard: () => void
}) {
  const s = useAppStore()
  const [past, setPast] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const latest = s.pastPeriodDates.at(-1)
  return (
    <div className="glass-card panel inputs">
      <div className="panel-header">
        <div>
          <p className="panel-label">Cycle settings</p>
          <h2 className="panel-title">Biological inputs</h2>
        </div>
      </div>
      <div className="panel-body">
        <div className="field-group">
          <span className="field-label">Goal mode</span>
          <div className="goal-segment-control">
            {(
              [
                ['track', 'Track', Activity],
                ['conceive', 'Conceive', Baby],
                ['avoid', 'Avoid', ShieldCheck],
              ] as const
            ).map(([goal, title, Icon]) => (
              <button
                key={goal}
                className={
                  'goal-segment-btn ' + (goal === m.goal ? 'active' : '')
                }
                aria-pressed={goal === m.goal}
                onClick={() => change({ goal })}
              >
                <Icon size={15} />
                {title}
              </button>
            ))}
          </div>
        </div>
        <DateTriplet
          label="Last period start"
          value={m.lastPeriodDate}
          onChange={(date) => {
            if (latest && date <= latest) {
              setError('Choose a date after ' + formatUtcDateLabel(latest))
              return
            }
            setError('')
            change({ lastPeriodDate: date })
          }}
        />
        {error && <p role="alert">{error}</p>}
        <p className="field-helper">
          Correct the latest date here. Record a new start in Calendar.
        </p>
        {s.authMode !== 'guest' && (
          <div className="field-group">
            <div className="field-header">
              <span className="field-label">Past period log</span>
              <button
                className="btn-text-sm"
                disabled={dirty || m.lastPeriodDate === '1900-01-01'}
                onClick={() => {
                  setPast(addUtcDays(m.lastPeriodDate, -m.cycleLength))
                  setAdding(!adding)
                }}
              >
                {adding ? 'Cancel' : '+ Add date'}
              </button>
            </div>
            {adding && !dirty && (
              <>
                <DateTriplet
                  label="Earlier start"
                  max={addUtcDays(m.lastPeriodDate, -1)}
                  value={past}
                  onChange={setPast}
                />
                <button
                  className="btn btn-outline"
                  disabled={
                    s.pastPeriodDates.includes(past) || past < '1900-01-01'
                  }
                  onClick={() => {
                    changeStart(past)
                    setAdding(false)
                  }}
                >
                  Add start
                </button>
              </>
            )}
            <div className="past-dates-chip-list">
              {s.pastPeriodDates.map((d) => (
                <span className="past-date-chip" key={d}>
                  {formatUtcDateLabel(d)}{' '}
                  <button
                    disabled={dirty}
                    aria-label={'Remove ' + d}
                    onClick={() => changeStart(d)}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
            {!latest && (
              <p className="field-helper">
                Add an earlier start to compare cycles.
              </p>
            )}
          </div>
        )}
        <CycleSuggestion
          metrics={m}
          dirty={dirty}
          preview={(cycleLength) => change({ cycleLength })}
        />
        {(
          [
            ['cycleLength', 'Cycle length', 21, 40],
            ['bleedingDuration', 'Bleeding duration', 2, 10],
            ['lutealPhaseLength', 'Luteal phase length', 10, 18],
          ] as const
        ).map(([key, label, min, max]) => (
          <label className="field-group" key={key}>
            <span className="field-header">
              <span className="field-label">{label}</span>
              <output>{m[key]} days</output>
            </span>
            <input
              className="cycle-range"
              type="range"
              aria-label={label}
              min={min}
              max={max}
              value={m[key]}
              onChange={(e) => change({ [key]: Number(e.target.value) })}
            />
          </label>
        ))}
        {dirty && (
          <div className="actions">
            <button className="btn btn-primary" onClick={save}>
              Save details
            </button>
            <button className="btn btn-outline" onClick={discard}>
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
