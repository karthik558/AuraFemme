import { CycleSuggestion } from './CycleSuggestion'
import { useState } from 'react'
import { Activity, Baby, ShieldCheck, X } from 'lucide-react'
import { DateTriplet } from './DateTriplet'
import { formatUtcDateLabel, type Metrics } from '../utils/calculator'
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
  const [pending, setPending] = useState('')
  const [adding, setAdding] = useState(false)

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
            if (s.authMode === 'guest') return change({ lastPeriodDate: date })
            setAdding(false)
            setPending(date)
          }}
        />
        {s.authMode !== 'guest' && (
          <div className="field-group">
            <div className="field-header">
              <span className="field-label">Past period log</span>
              <button
                className="btn-text-sm"
                disabled={dirty}
                onClick={() => {
                  setPending('')
                  setAdding(!adding)
                }}
              >
                {adding ? 'Cancel' : '+ Add date'}
              </button>
            </div>
            {adding && (
              <DateTriplet
                label="Period start to add"
                value={pending}
                onChange={setPending}
              />
            )}
            {(adding || pending) && (
              <div className="start-choice">
                {!adding && <strong>{formatUtcDateLabel(pending)}</strong>}
                {dirty ? (
                  <p>Save or reset your changes first.</p>
                ) : !pending ? (
                  <p>Choose any known start, including a newer date.</p>
                ) : s.pastPeriodDates.includes(pending) ||
                  pending === m.lastPeriodDate ? (
                  <p>This start is already recorded.</p>
                ) : (
                  <>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        await changeStart(pending)
                        setPending('')
                        setAdding(false)
                      }}
                    >
                      Add start
                    </button>
                    <p>
                      Keep all recorded dates. Missing months are estimated
                      separately.
                    </p>
                    {!adding && (!latest || pending > latest) && (
                      <button
                        className="btn btn-outline"
                        onClick={async () => {
                          await changeStart(pending, true)
                          setPending('')
                        }}
                      >
                        Correct {formatUtcDateLabel(m.lastPeriodDate)}
                      </button>
                    )}
                  </>
                )}
                {!adding && (
                  <button
                    className="btn-text-sm"
                    onClick={() => setPending('')}
                  >
                    Cancel
                  </button>
                )}
              </div>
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
                Add an earlier or later start to compare cycles.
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
