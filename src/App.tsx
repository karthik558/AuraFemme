import { Sidebar } from './components/Sidebar'
import { CycleSuggestion } from './components/CycleSuggestion'
import { confirmAction } from './utils/confirmAction'
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  House,
  Moon,
  Sun,
  Download,
  Upload,
  Keyboard,
  Users,
  CalendarDays,
  BookOpen,
  History,
  FileText,
  Settings,
  CalendarSearch,
  X,
  Plus,
} from 'lucide-react'
import { useAppStore } from './store'
import type { TabKey } from './types'
import {
  validCycle,
  localToday,
  addUtcDays,
  dayInfo,
  diffUtcDays,
  buildCycleMetrics,
  formatUtcDateLabel as label,
} from './utils/calculator'
import { readBackup } from './utils/backup'
import logo from './assets/icon-color.png'
import { CycleControls } from './components/CycleControls'
import { DateTriplet } from './components/DateTriplet'
import type { CycleInput } from './types'
import { SlidersHorizontal, Ellipsis } from 'lucide-react'
import './App.css'
import { CalendarGrid } from './components/CalendarGrid'
const PersonalDashboard = lazy(() =>
  import('./components/PersonalDashboard').then((mod) => ({
    default: mod.PersonalDashboard,
  })),
)
import { changeStart } from './utils/changeStart'
import { CycleForm } from './components/CycleForm'
const SafetyAnalyzer = lazy(() =>
  import('./components/SafetyAnalyzer').then((m) => ({
    default: m.SafetyAnalyzer,
  })),
)
import { DailyLogEditor } from './components/DailyLogEditor'
import { HistoryDashboard } from './components/HistoryDashboard'
const Library = lazy(() => import('./components/KnowledgeBase'))
const Report = lazy(() => import('./components/ReportExport'))
const tabs = [
  ['overview', 'Dashboard', House],
  ['calendar', 'Calendar', CalendarDays],
  ['safety', 'Safety', CalendarSearch],
  ['reports', 'Reports', FileText],
  ['history', 'History', History],
  ['reference', 'Reference', BookOpen],
] as const
const mobileTabs = [tabs[0], tabs[1], tabs[4], tabs[3]]

function Modal({
  children,
  close,
  title,
}: {
  children: ReactNode
  close: () => void
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      {children}
    </dialog>
  )
}
function defaults() {
  const today = localToday()
  return {
    lastPeriodDate: addUtcDays(today, -12),
    lastIntercourseDate: today,
    cycleLength: 28,
    bleedingDuration: 5,
    lutealPhaseLength: 14,
    goal: 'track' as const,
    logs: {},
    pastPeriodDates: [],
    userProfile: null,
    accountId: null,
    activeTab: 'overview' as const,
  }
}
export function App({ onGoHome }: { onGoHome: () => void }) {
  const s = useAppStore()
  const { activeTab: tab, userProfile: profile, authMode, logs, themeMode } = s
  const mobileIndex = mobileTabs.findIndex(([key]) => key === tab)
  const guest = authMode === 'guest'
  const [today, setToday] = useState(localToday)
  const [modal, setModal] = useState<
    | 'settings'
    | 'edit'
    | 'create'
    | 'entry'
    | 'more'
    | 'inspect'
    | 'controls'
    | null
  >(null)
  const [selected, select] = useState(today)
  const [jump, setJump] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [comparison, compare] = useState(today)
  const [reportDate, setReportDate] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const {
    lastPeriodDate,
    cycleLength,
    bleedingDuration,
    lutealPhaseLength,
    goal,
    pastPeriodDates,
    lastIntercourseDate,
  } = s
  const baseline = {
    lastPeriodDate,
    cycleLength,
    bleedingDuration,
    lutealPhaseLength,
    goal,
    pastPeriodDates,
    lastIntercourseDate,
  }
  const [draft, setDraft] = useState<Partial<CycleInput>>({})
  const [inspection, inspect] = useState('phase')
  const dirty = Object.keys(draft).length > 0
  const needsReview = !validCycle(baseline, today)
  const m = buildCycleMetrics(
    needsReview ? defaults() : { ...baseline, ...draft },
    today,
  )
  const info = dayInfo(selected, m, pastPeriodDates)
  const close = () => setModal(null)
  const edit = () => {
    if (dirty) {
      setModal('controls')
      return
    }
    setModal('edit')
  }
  const controls = (
    <CycleControls
      metrics={m}
      change={(v) => setDraft({ ...draft, ...v })}
      dirty={dirty}
      save={() => {
        useAppStore.setState({
          ...draft,
          userProfile: profile
            ? {
                ...profile,
                lastPeriodDate: m.lastPeriodDate,
                cycleLength: m.cycleLength,
                bleedingDuration: m.bleedingDuration,
              }
            : null,
        })
        setDraft({})
        close()
        s.addToast('Cycle updated', 'success')
      }}
      discard={() => {
        setDraft({})
        close()
      }}
    />
  )
  const navButton = (
    [key, title, Icon]: (typeof tabs)[number],
    compact = false,
  ) => (
    <button
      key={key}
      aria-label={compact ? (key === 'overview' ? 'Home' : title) : undefined}
      aria-current={tab === key ? 'page' : undefined}
      className={'nav-tab ' + (tab === key ? 'active' : '')}
      onClick={() => {
        close()
        go(key)
      }}
    >
      <Icon size={18} />
      {!compact && title}
    </button>
  )
  const open = (date: string) => {
    select(date)
    setModal('entry')
  }
  function go(key: TabKey) {
    s.setActiveTab(key)
    window.scrollTo(0, 0)
  }
  function reset() {
    close()
    setDraft({})
    compare(today)
    setJump(today)
    select(today)
    setReportDate('')
    s.archiveCurrentAccount()
    useAppStore.setState({ ...defaults(), authMode: 'unauthenticated' })
    window.scrollTo(0, 0)
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ baseline, logs, userProfile: profile }, null, 2)],
        { type: 'application/json' },
      ),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'aura-femme-' + today + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function restore(input: HTMLInputElement) {
    const blob = input.files?.[0]
    input.value = ''
    if (!blob) return
    try {
      const data = readBackup(await blob.text())
      if (
        !(await confirmAction(
          'Open this backup as a separate local profile?',
          'Restore profile',
        ))
      )
        return
      reset()
      useAppStore.setState({
        ...data,
        accountId: Date.now().toString(),
        authMode: 'authenticated',
      })
      s.addToast('Backup restored', 'success')
    } catch {
      close()
      s.addToast(
        'Could not restore this file. Choose a complete Aura Femme profile backup.',
        'error',
      )
    }
  }
  useEffect(() => {
    const update = () => setToday(localToday())
    const timer = setInterval(update, 30000)
    window.addEventListener('focus', update)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])
  useEffect(() => {
    if (authMode === 'unauthenticated' || modal || needsReview) return
    function key(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        document.querySelector('dialog[open], [role=listbox]')
      )
        return
      if (
        (e.target as HTMLElement).closest(
          'input,select,textarea,[contenteditable]',
        )
      )
        return
      if (e.ctrlKey || e.metaKey) {
        if (e.key === ',') setModal('settings')
        else if (e.key === 'i') file.current?.click()
        else if (e.key === 'e' && !guest) backup()
        else return
        e.preventDefault()
      } else if (/^[1-6]$/.test(e.key)) go(tabs[Number(e.key) - 1][0])
      else if (e.key === 'D')
        s.setThemeMode(themeMode === 'light' ? 'dark' : 'light')
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const importer = (
    <input
      hidden
      type="file"
      accept=".json,application/json"
      ref={file}
      onChange={(e) => restore(e.target)}
    />
  )
  const brand = (
    <button className="plain" onClick={onGoHome}>
      <img className="brand-logo-img" src={logo} alt="Aura Femme" />
    </button>
  )
  if (authMode === 'unauthenticated')
    return (
      <div className="app-wrapper">
        <div className="app-container">
          <header>{brand}</header>
          {importer}
          <main className="sheet profiles stack">
            {modal === 'create' ? (
              <CycleForm metrics={m} create close={close} />
            ) : (
              <>
                <h1>Local profiles</h1>
                <p>Profiles are visible to anyone using this browser.</p>
                {profile && (
                  <button onClick={() => s.setAuthMode('authenticated')}>
                    {profile.name}
                  </button>
                )}
                {Object.values(s.inactiveAccounts).map((a) => (
                  <div className="row" key={a.id}>
                    <button
                      onClick={() => {
                        s.restoreAccount(a.id)
                        if (useAppStore.getState().authMode !== 'authenticated')
                          s.addToast(
                            'Check this profile’s dates and cycle settings in its backup.',
                            'error',
                          )
                      }}
                    >
                      {a.profile.name}
                    </button>
                    <button
                      onClick={async () => {
                        if (
                          await confirmAction(
                            'Permanently delete ' +
                              a.profile.name +
                              ' and their entries?',
                            'Delete profile',
                          )
                        )
                          s.deleteAccount(a.id)
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                <button
                  className="primary"
                  onClick={() => {
                    reset()
                    setModal('create')
                  }}
                >
                  Create profile
                </button>
                <button
                  onClick={() => {
                    reset()
                    s.setAuthMode('guest')
                  }}
                >
                  Explore sample cycle
                </button>
                <button className="plain" onClick={() => file.current?.click()}>
                  Restore JSON backup
                </button>
              </>
            )}
          </main>
        </div>
      </div>
    )
  if (needsReview)
    return (
      <main className="sheet profiles stack">
        <p role="alert">
          Check the saved dates and durations before viewing estimates. A change
          of time zone can make a saved date appear to be in the future.
        </p>
        <CycleForm
          metrics={{ ...m, ...baseline }}
          close={() => {
            if (!validCycle(useAppStore.getState())) reset()
          }}
        />
      </main>
    )
  return (
    <div className="app-wrapper tracker">
      <div className="app-container">
        {importer}
        <header className="app-header">
          <div className="header-content">
            {brand}
            <div className="header-actions">
              <div className="today-badge desktop-only">
                <CalendarDays size={16} />
                {label(today)}
              </div>
              <button
                className="btn btn-outline quick-edit"
                onClick={() => setModal('controls')}
              >
                <SlidersHorizontal size={17} />
                Cycle
              </button>
              <button
                className="btn btn-outline"
                aria-label="Settings"
                onClick={() => setModal('settings')}
              >
                <Settings size={17} />
                <span className="desktop-only">Settings</span>
              </button>
            </div>
          </div>
        </header>
        <nav className="app-nav" aria-label="Tracker">
          {tabs.map((t) => navButton(t))}
        </nav>
        <div className="main-layout">
          <Sidebar>
            {modal !== 'controls' && controls}
            <button className="user-badge" onClick={() => setModal('settings')}>
              <span className="user-avatar">
                {profile?.name.charAt(0) || 'G'}
              </span>
              {profile?.name || 'Guest'}
              <Settings size={16} />
            </button>
          </Sidebar>
          <main
            className="main-content"
            aria-label={tabs.find(([key]) => key === tab)?.[1]}
          >
            {dirty && (
              <div className="row notice">
                Previewing unsaved cycle settings
                <button
                  className="btn btn-outline"
                  onClick={() => setModal('controls')}
                >
                  Review
                </button>
              </div>
            )}
            {guest && (
              <div className="row notice">
                Sample cycle · entries disabled
                <button onClick={reset}>Profiles</button>
              </div>
            )}
            {['calendar', 'history'].includes(tab) && (
              <div className="heading actions">
                <button className="btn btn-primary" onClick={() => open(today)}>
                  <Plus size={16} /> Log today
                </button>
              </div>
            )}
            <Suspense fallback={<p role="status">Loading…</p>}>
              {tab === 'overview' && (
                <>
                  <PersonalDashboard
                    onLog={() => open(today)}
                    onCycle={() => setModal('controls')}
                    metrics={m}
                    userProfile={profile}
                    goal={m.goal}
                    authMode={authMode}
                    onInspectMetric={(key) => {
                      inspect(key)
                      setModal('inspect')
                    }}
                  />
                  <div className="sheet">
                    <div className="row">
                      <h2>Recent entries</h2>
                      <button
                        className="btn btn-outline"
                        onClick={() => go('history')}
                      >
                        History
                      </button>
                    </div>
                    {Object.keys(logs).length === 0 && (
                      <p>Log symptoms or mood to see entries here.</p>
                    )}
                    {Object.values(logs)
                      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
                      .slice(0, 3)
                      .map((l) => (
                        <button
                          className="entry"
                          key={l.dateIso}
                          onClick={() => open(l.dateIso)}
                        >
                          {label(l.dateIso)}
                          <span>
                            {[l.mood, ...l.symptoms, l.notes]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </button>
                      ))}
                  </div>
                </>
              )}
              {tab === 'calendar' && (
                <>
                  <CalendarGrid
                    metrics={m}
                    open={open}
                    month={month}
                    setMonth={setMonth}
                  />
                  <div className="calendar-suggestion">
                    <CycleSuggestion metrics={m} dirty={dirty} />
                  </div>
                  <section className="sheet">
                    <div className="row">
                      <DateTriplet
                        label="Jump to a date"
                        value={jump}
                        max={addUtcDays(today, 3653)}
                        onChange={(date) => {
                          setJump(date)
                          setMonth(date.slice(0, 7))
                        }}
                      />
                      <button
                        className="btn btn-outline"
                        onClick={() => {
                          setMonth(jump.slice(0, 7))
                          open(jump)
                        }}
                      >
                        View day
                      </button>
                    </div>
                    <p>
                      Choose a day to log symptoms or record a period start.
                      Select a future day to review its estimate.
                    </p>
                  </section>
                </>
              )}
              {tab === 'safety' && (
                <SafetyAnalyzer
                  metrics={m}
                  date={comparison}
                  change={compare}
                  edit={edit}
                  report={() => {
                    setReportDate(comparison)
                    go('reports')
                  }}
                />
              )}
              {tab === 'history' && (
                <HistoryDashboard metrics={m} open={open} />
              )}
              {tab === 'reports' && (
                <Report key={m.lastPeriodDate} metrics={m} date={reportDate} />
              )}
              {tab === 'reference' && (
                <Library metrics={m} userProfile={profile} />
              )}
            </Suspense>
          </main>
        </div>
        <footer className="app-footer">
          © {new Date().getFullYear()} Karthik Lal. All rights reserved.
        </footer>
      </div>
      <nav className="phone-nav" aria-label="Tracker">
        <span
          className="phone-indicator"
          aria-hidden="true"
          style={{
            transform: `translateX(${100 * (mobileIndex < 0 ? mobileTabs.length : mobileIndex)}%)`,
          }}
        />
        {mobileTabs.map((t) => navButton(t, true))}
        <button
          className="nav-tab"
          aria-label="More"
          aria-haspopup="dialog"
          aria-expanded={modal === 'more'}
          aria-current={mobileIndex < 0 ? 'page' : undefined}
          onClick={() => setModal('more')}
        >
          <Ellipsis />
        </button>
      </nav>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === 'more' && (
            <div className="stack settings-list">
              <div className="row">
                <h2>More</h2>
                <button aria-label="Close" onClick={close}>
                  <X />
                </button>
              </div>
              {navButton(tabs[2])}
              {navButton(tabs[5])}
              <button onClick={() => setModal('settings')}>
                <Settings />
                Settings
              </button>
            </div>
          )}
          {modal === 'controls' && (
            <>
              <div className="row">
                <button
                  className="btn btn-outline"
                  onClick={edit}
                  disabled={dirty}
                >
                  Edit profile
                </button>
                <button
                  className="btn btn-outline"
                  aria-label="Close"
                  onClick={close}
                >
                  <X />
                </button>
              </div>
              {controls}
            </>
          )}
          {modal === 'inspect' && (
            <div className="stack">
              <div className="row">
                <h2>
                  {inspection === 'quality'
                    ? 'Daily logs'
                    : inspection === 'period'
                      ? 'Next period'
                      : 'Ovulation estimate'}
                </h2>
                <button aria-label="Close" onClick={close}>
                  <X />
                </button>
              </div>
              {inspection === 'quality' ? (
                <p>
                  {Object.keys(logs).length} logged days and{' '}
                  {pastPeriodDates.length + 1} recorded starts.
                </p>
              ) : inspection === 'period' ? (
                <p>
                  Adding {m.cycleLength} days to {label(m.lastPeriodDate)} gives{' '}
                  {label(m.nextPeriodIso)}. Record your actual start in
                  Calendar.
                </p>
              ) : (
                <p>
                  Subtracting {m.lutealPhaseLength} luteal days from a{' '}
                  {m.cycleLength}-day cycle gives day {m.ovulationDay} (
                  {label(m.ovulationIso)}). The estimated window is{' '}
                  {label(m.fertileStart)} – {label(m.fertileEnd)}.
                </p>
              )}
              <p>Dates are estimates. Do not use them as contraception.</p>
              <button
                onClick={() => {
                  close()
                  go(inspection === 'quality' ? 'history' : 'calendar')
                }}
              >
                View {inspection === 'quality' ? 'history' : 'calendar'}
              </button>
            </div>
          )}
          {modal === 'settings' && (
            <div className="stack settings-list">
              <div className="row">
                <h2>Settings</h2>
                <button aria-label="Close" onClick={close}>
                  <X />
                </button>
              </div>
              <button onClick={edit}>
                <SlidersHorizontal />
                Edit cycle and goal
              </button>
              <button
                onClick={() =>
                  s.setThemeMode(themeMode === 'light' ? 'dark' : 'light')
                }
              >
                {themeMode === 'light' ? <Moon /> : <Sun />}Use{' '}
                {themeMode === 'light' ? 'dark' : 'light'} theme
              </button>
              <p>
                Data stays in this browser unless exported. Backups and profiles
                are unencrypted.
              </p>
              {!guest && (
                <button onClick={backup}>
                  <Download />
                  Download JSON backup
                </button>
              )}
              <button onClick={() => file.current?.click()}>
                <Upload />
                Restore as new profile
              </button>
              <details>
                <summary>
                  <Keyboard />
                  Keyboard shortcuts
                </summary>
                <p>
                  1–6 switch tabs. Shift+D changes theme. Use Ctrl or ⌘ with
                  comma for settings, E for backup or I to import.
                </p>
              </details>
              <button className="primary" onClick={reset}>
                <Users />
                Switch profiles
              </button>
            </div>
          )}
          {modal === 'edit' && <CycleForm metrics={m} close={close} />}
          {modal === 'entry' && (
            <>
              <p>
                {info?.projected && info.bleeding
                  ? 'Estimated period · Day ' +
                    info.day +
                    ' of ' +
                    m.bleedingDuration
                  : info &&
                      !(info.phase === 'Phase unknown' && selected > today)
                    ? (info.projected ? 'Projected day ' : 'Day ') +
                      info.day +
                      ' · ' +
                      info.phase +
                      (info.fertile ? ' · Estimated fertile window' : '')
                    : 'No estimate'}
              </p>
              {selected <= today ? (
                <>
                  {!guest && (
                    <button
                      className="btn btn-outline start-action"
                      disabled={
                        dirty || (info?.recorded && !pastPeriodDates.length)
                      }
                      onClick={() => {
                        changeStart(selected)
                        setReportDate('')
                      }}
                    >
                      {dirty
                        ? 'Save cycle settings first'
                        : info?.recorded
                          ? pastPeriodDates.length
                            ? 'Remove period start'
                            : 'Only start · correct in Edit cycle'
                          : 'Record period start'}
                    </button>
                  )}
                  {info?.recorded && selected === m.lastPeriodDate && (
                    <CycleSuggestion metrics={m} dirty={dirty} />
                  )}
                  {!guest &&
                    !dirty &&
                    !info?.recorded &&
                    Math.abs(diffUtcDays(selected, m.lastPeriodDate)) < 21 &&
                    selected > (pastPeriodDates.at(-1) ?? '') && (
                      <button
                        className="btn btn-primary start-action"
                        onClick={() => changeStart(selected, true)}
                      >
                        Move start from {label(m.lastPeriodDate)} to{' '}
                        {label(selected)}
                      </button>
                    )}
                  <DailyLogEditor
                    key={selected}
                    dateIso={selected}
                    existingLog={logs[selected] ?? null}
                    onSave={(log) => {
                      s.addLog(log)
                      s.addToast('Entry saved', 'success')
                    }}
                    onDelete={() => s.removeLog(selected)}
                    isGuest={guest}
                    onClose={close}
                  />
                </>
              ) : (
                <div className="row">
                  <h2>{label(selected)}</h2>
                  <button className="btn btn-outline" onClick={close}>
                    Close
                  </button>
                </div>
              )}
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
