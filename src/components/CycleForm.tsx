import { Choice } from './Controls'
import { DateTriplet } from './DateTriplet'
import { useState } from 'react'
import { useAppStore } from '../store'
import { validCycle, type Metrics } from '../utils/calculator'
import type { CycleGoal, UserProfile } from '../types'
export function CycleForm({
  metrics: m,
  create = false,
  close,
}: {
  metrics: Metrics
  create?: boolean
  close: () => void
}) {
  const { userProfile, pastPeriodDates, addToast, authMode } = useAppStore()
  const [owner, setOwner] = useState<string>(
    userProfile?.managementType ?? 'self',
  )
  const [mode, setMode] = useState<string>(m.goal)
  const [start, setStart] = useState(create ? '' : m.lastPeriodDate)
  const [error, setError] = useState('')
  return (
    <form
      noValidate
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const name = String(data.get('name') ?? '').trim()
        const managementType = data.get(
          'managementType',
        ) as UserProfile['managementType']
        const lastPeriodDate = String(data.get('start'))
        const cycleLength = Number(data.get('cycle')),
          bleedingDuration = Number(data.get('duration')),
          lutealPhaseLength = Number(data.get('luteal'))
        const goal = data.get('goal') as CycleGoal
        const values = {
          lastPeriodDate,
          cycleLength,
          bleedingDuration,
          lutealPhaseLength,
          goal,
        }
        if (!validCycle(values) || ((create || userProfile) && !name))
          return setError('Check your name, date and durations.')
        if (!create && pastPeriodDates.some((d) => d >= lastPeriodDate))
          return setError(
            'Choose a date after the previous period start, or edit earlier starts in History.',
          )
        const profile = {
          name,
          managementType,
          lastPeriodDate,
          cycleLength,
          bleedingDuration,
        }
        useAppStore.setState({
          ...values,
          userProfile: create || userProfile ? profile : null,
          ...(create
            ? {
                accountId: Date.now().toString(),
                authMode: 'authenticated' as const,
                logs: {},
                pastPeriodDates: [],
                lastIntercourseDate: m.todayIso,
              }
            : {}),
        })
        close()
        addToast(create ? 'Profile created' : 'Cycle updated', 'success')
      }}
    >
      <h2>{create ? 'Create a profile' : 'Edit cycle'}</h2>
      {(create || userProfile) && (
        <div className="fields">
          <label>
            Name
            <input
              name="name"
              defaultValue={userProfile?.name}
              required
              maxLength={60}
            />
          </label>
          <div className="field-choice">
            Tracking for
            <Choice
              name="managementType"
              label="Tracking for"
              value={owner}
              onChange={setOwner}
              options={[
                { value: 'self', label: 'Myself' },
                { value: 'other', label: 'Someone else' },
              ]}
            />
          </div>
        </div>
      )}
      <DateTriplet
        label="Last period start"
        name="start"
        value={start}
        onChange={setStart}
      />
      {!create && (
        <small>
          This corrects the latest date. Record a new period in Calendar to keep
          the previous start.
        </small>
      )}
      <div className="fields">
        {(
          [
            ['cycle', 'Cycle', 21, 40, m.cycleLength],
            ['duration', 'Period', 2, 10, m.bleedingDuration],
            ['luteal', 'Luteal phase', 10, 18, m.lutealPhaseLength],
          ] as const
        ).map(([key, title, min, max, value]) => (
          <label key={key}>
            {title}
            <input
              type="number"
              name={key}
              min={min}
              max={max}
              required
              defaultValue={value}
            />
            <small>
              {min}–{max} days
            </small>
          </label>
        ))}
      </div>
      <div className="field-choice">
        Goal
        <Choice
          label="Goal"
          name="goal"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'track', label: 'Track my cycle' },
            { value: 'conceive', label: 'Try to conceive' },
            { value: 'avoid', label: 'Avoid pregnancy' },
          ]}
        />
      </div>
      {create && (
        <small>
          Profiles are stored in this browser without a password or encryption.
          Anyone using it can access them.
        </small>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary">
          {create
            ? 'Create profile'
            : authMode === 'guest'
              ? 'Update preview'
              : 'Save changes'}
        </button>
      </div>
    </form>
  )
}
