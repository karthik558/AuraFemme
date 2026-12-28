import { useAppStore } from '../store'
import {
  cycleSuggestion,
  gapEstimates,
  projectedStart,
  formatUtcDateLabel,
  type Metrics,
} from '../utils/calculator'

export function CycleSuggestion({
  metrics: m,
  preview,
  dirty,
}: {
  metrics: Metrics
  preview?: (days: number) => void
  dirty: boolean
}) {
  const { pastPeriodDates, userProfile, addToast } = useAppStore()
  const { latest, days, count, excluded } = cycleSuggestion(
    pastPeriodDates,
    m.lastPeriodDate,
  )
  if (!latest || !userProfile) return null
  const estimates = gapEstimates(
    pastPeriodDates.at(-1)!,
    m.lastPeriodDate,
    days ?? m.cycleLength,
  )
  const delta = latest - m.cycleLength
  return (
    <div className="cycle-suggestion" aria-live="polite">
      {latest > 40 ? (
        <>
          <strong>{latest} days between records</strong>
          <p>This gap is excluded from the cycle average.</p>
          {!!estimates.length && (
            <details className="gap-details">
              <summary>
                {estimates.length} possible missing{' '}
                {estimates.length === 1 ? 'start' : 'starts'}
              </summary>
              <p>
                Estimates only ·{' '}
                {estimates.map((d) => formatUtcDateLabel(d)).join(', ')}
              </p>
            </details>
          )}
        </>
      ) : (
        <>
          <strong>Last cycle · {latest} days</strong>
          <p>
            {delta === 0
              ? 'Matches your setting.'
              : Math.abs(delta) +
                (Math.abs(delta) === 1 ? ' day' : ' days') +
                (delta < 0 ? ' shorter' : ' longer') +
                ' than your ' +
                m.cycleLength +
                '-day setting.'}
          </p>
        </>
      )}
      {excluded > 0 && latest <= 40 && (
        <p>{excluded} outside 21–40 days excluded. Check for missing starts.</p>
      )}
      {days && (
        <>
          <p>
            {count === 1
              ? 'One interval gives a tentative estimate'
              : 'Average of ' + count + ' recent cycles'}{' '}
            · {days} days.{' '}
            {days === m.cycleLength
              ? 'Next estimated start'
              : 'With this length, the next start would be'}{' '}
            {formatUtcDateLabel(
              projectedStart(m.todayIso, m.lastPeriodDate, days),
            )}
            .
          </p>
          {days !== m.cycleLength && (
            <button
              type="button"
              className="btn-text-sm"
              disabled={dirty && !preview}
              onClick={() => {
                if (preview) return preview(days)
                useAppStore.setState({
                  cycleLength: days,
                  userProfile: { ...userProfile, cycleLength: days },
                })
                addToast('Cycle length updated to ' + days + ' days', 'success')
              }}
            >
              {preview ? 'Preview' : 'Use'} {days}-day cycle
            </button>
          )}
        </>
      )}
    </div>
  )
}
