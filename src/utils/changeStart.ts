import { confirmAction } from './confirmAction'
import { useAppStore } from '../store'
import { periodDates } from './calculator'
export async function changeStart(date: string) {
  const { lastPeriodDate, pastPeriodDates, userProfile, addToast } =
    useAppStore.getState()
  const all = [lastPeriodDate, ...pastPeriodDates]
  const remove = all.includes(date)
  if (remove && all.length === 1) return
  if (
    !(await confirmAction(
      remove
        ? 'Remove this period start? Daily entries will be kept.'
        : 'Record this date as the first day of a period?',
      remove ? 'Remove start' : 'Record start',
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
