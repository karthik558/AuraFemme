import { confirmAction } from './confirmAction'
import { useAppStore } from '../store'
import {
  periodDates,
  formatUtcDateLabel,
  diffUtcDays,
  validDate,
  localToday,
} from './calculator'
export async function changeStart(date: string, replaceLatest = false) {
  const { lastPeriodDate, pastPeriodDates, userProfile, addToast } =
    useAppStore.getState()
  if (!validDate(date) || date > localToday() || !userProfile) return
  if (replaceLatest && date <= (pastPeriodDates.at(-1) ?? '')) return
  const all = replaceLatest
    ? pastPeriodDates
    : [lastPeriodDate, ...pastPeriodDates]
  const interval = diffUtcDays(date, lastPeriodDate)
  const remove = all.includes(date)
  if (remove && all.length === 1) return
  if (
    !(await confirmAction(
      replaceLatest
        ? 'Move the start from ' +
            formatUtcDateLabel(lastPeriodDate) +
            ' to ' +
            formatUtcDateLabel(date) +
            '? Daily entries will stay on their original dates.'
        : remove
          ? 'Remove this period start? Daily entries will be kept.'
          : 'Record ' +
            formatUtcDateLabel(date) +
            ' as a new period start? ' +
            (interval > 40
              ? 'There are ' +
                interval +
                ' days between records. Missing dates will only be estimates. '
              : interval > 0
                ? 'The previous cycle lasted ' + interval + ' days. '
                : '') +
            (all.some((d) => Math.abs(diffUtcDays(date, d)) < 21)
              ? 'Another start is less than 21 days away. Check whether you meant to correct it.'
              : ''),
      replaceLatest ? 'Move start' : remove ? 'Remove start' : 'Record start',
    ))
  )
    return
  const dates = periodDates(
    remove ? all.filter((d) => d !== date) : [...all, date],
  )
  useAppStore.setState({
    ...dates,
    userProfile: userProfile
      ? { ...userProfile, lastPeriodDate: dates.lastPeriodDate }
      : null,
  })
  addToast(remove ? 'Period start removed' : 'Period start recorded', 'success')
}
