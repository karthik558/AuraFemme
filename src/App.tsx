import auraLogo from './assets/icon-color.png'
import faviconRed from './assets/favicon.png'
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock3,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Baby,
  FileText,
  BookOpen,
  Settings2,
  X,
  Heart,
} from 'lucide-react'
import React, { useEffect, useMemo, useState, useRef, Suspense } from 'react'
import { CinematicPreloader } from './components/CinematicPreloader'
import { DateTriplet } from './components/DateTriplet'
import { DailyLogEditor } from './components/DailyLogEditor'
import { OnboardingModal } from './components/OnboardingModal'
import { LoginScreen } from './components/LoginScreen'
import { SettingsModal } from './components/SettingsModal'
import { useAppStore, migrateLegacyStorage } from './store'
import {
  addUtcDays,
  generateAllCycleDays,
  buildCycleMetrics,
  clampNumber,
  formatUtcDateLabel,
  utcTodayIso,
} from './utils/calculator'
import type { CycleDayInfo, CycleGoal, CycleInput, UserProfile } from './types'
import './App.css'

const CalendarGrid = React.lazy(() => import('./components/CalendarGrid').then(m => ({ default: m.CalendarGrid })))
const SafetyAnalyzer = React.lazy(() => import('./components/SafetyAnalyzer').then(m => ({ default: m.SafetyAnalyzer })))
const ReportExport = React.lazy(() => import('./components/ReportExport').then(m => ({ default: m.ReportExport })))
const KnowledgeBase = React.lazy(() => import('./components/KnowledgeBase').then(m => ({ default: m.KnowledgeBase })))
const MetricInspector = React.lazy(() => import('./components/MetricInspector').then(m => ({ default: m.MetricInspector })))
const HistoryDashboard = React.lazy(() => import('./components/HistoryDashboard').then(m => ({ default: m.HistoryDashboard })))
const PersonalDashboard = React.lazy(() => import('./components/PersonalDashboard').then(m => ({ default: m.PersonalDashboard })))

export type TabKey = 'overview' | 'calendar' | 'safety' | 'reports' | 'history' | 'reference'

const tabCopy: Record<TabKey, { title: string; subtitle: string }> = {
  overview: {
    title: 'Dashboard',
    subtitle: 'Cycle intelligence, advisory signals, and the live metric stack.',
  },
  calendar: {
    title: 'Calendar',
    subtitle: 'Detailed phase map with day-level chronology and symptom logging.',
  },
  safety: {
    title: 'Safety',
    subtitle: 'A structured timeline that assesses theoretical overlap risk.',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Exportable data packages for review.',
  },
  history: {
    title: 'History',
    subtitle: 'Retrospective metrics and trend analysis over recorded cycles.',
  },
  reference: {
    title: 'Reference',
    subtitle: 'Peer-reviewed articles, guidelines, and extended learning.',
  },
}

const getTabCopy = (tab: TabKey) => {
  return tabCopy[tab]
}

const getMobileNavIcon = (tab: TabKey) => {
  switch (tab) {
    case 'overview': return <Activity className="w-5 h-5" />
    case 'calendar': return <CalendarDays className="w-5 h-5" />
    case 'safety': return <ShieldCheck className="w-5 h-5" />
    case 'reports': return <FileText className="w-5 h-5" />
    case 'history': return <Clock3 className="w-5 h-5" />
    case 'reference': return <BookOpen className="w-5 h-5" />
  }
}

const getMobileNavTitle = (tab: TabKey) => {
  switch (tab) {
    case 'overview': return 'Overview'
    case 'calendar': return 'Calendar'
    case 'safety': return 'Safety'
    case 'reports': return 'Reports'
    case 'history': return 'History'
    case 'reference': return 'Reference'
  }
}

const goalOptions: Array<{ value: CycleGoal; label: string; tone: string; icon: React.ReactNode; desc: string }> = [
  { value: 'track', label: 'Track', tone: 'active', icon: <Activity size={16} />, desc: 'Neutral cycle logging & insights' },
  { value: 'conceive', label: 'Conceive', tone: 'warning', icon: <Baby size={16} />, desc: 'Maximize fertility window timing' },
  { value: 'avoid', label: 'Avoid', tone: 'danger', icon: <ShieldAlert size={16} />, desc: 'Abstinence & barrier safety alerts' },
]

export function App({ onGoHome }: { onGoHome?: () => void }) {
  const store = useAppStore()
  const appRef = useRef<HTMLDivElement>(null)
  const mobileNavRef = useRef<HTMLElement>(null)
  const [isArticleOpen, setIsArticleOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [inspectorMetric, setInspectorMetric] = useState<'ovulation' | 'period' | 'quality' | 'phase' | null>(null)
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Run legacy migration once on mount
  useEffect(() => {
    migrateLegacyStorage()
  }, [])

  const {
    activeTab, setActiveTab,
    ready, setReady,
    sharedCaseStudy, setSharedCaseStudy,
    themeMode,
    logs, setLogs,
    authMode, setAuthMode,
    userProfile, setUserProfile,
    lastPeriodDate, setLastPeriodDate,
    cycleLength, setCycleLength,
    bleedingDuration, setBleedingDuration,
    lutealPhaseLength, setLutealPhaseLength,
    goal, setGoal,
    lastIntercourseDate, setLastIntercourseDate,
    pastPeriodDates, setPastPeriodDates
  } = store

  const handleTabChange = React.useCallback((tab: TabKey) => {
    React.startTransition(() => {
      setActiveTab(tab);
    });
  }, [setActiveTab]);
  
  useEffect(() => {
    const favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
    if (favicon) {
      favicon.href = faviconRed;
    }
  }, []);
  
  const [draftLastPeriodDate, setDraftLastPeriodDate] = useState(lastPeriodDate)
  const [draftCycleLength, setDraftCycleLength] = useState(cycleLength)
  const [draftBleedingDuration, setDraftBleedingDuration] = useState(bleedingDuration)
  const [draftGoal, setDraftGoal] = useState(goal)
  const [draftLutealPhaseLength, setDraftLutealPhaseLength] = useState(lutealPhaseLength)
  const [newPastDate, setNewPastDate] = useState(utcTodayIso())
  const [isAddingPastPeriod, setIsAddingPastPeriod] = useState(false)

  const handleAddPastDate = () => {
    if (newPastDate) {
      const newMonthStr = newPastDate.substring(0, 7); // YYYY-MM
      const hasMonth = pastPeriodDates.some(d => d.startsWith(newMonthStr));
      
      if (hasMonth) {
        store.addToast("You have already logged a period for this month. Please delete the old one first before adding a new date in the same month.", 'error');
        return;
      }
      
      if (!pastPeriodDates.includes(newPastDate)) {
        setPastPeriodDates([...pastPeriodDates, newPastDate].sort())
      }
    }
  }

  const handleRemovePastDate = (dateToRemove: string) => {
    setPastPeriodDates(pastPeriodDates.filter(d => d !== dateToRemove))
  }

  useEffect(() => {
    setDraftLastPeriodDate(lastPeriodDate)
    setDraftCycleLength(cycleLength)
    setDraftBleedingDuration(bleedingDuration)
    setDraftGoal(goal)
    setDraftLutealPhaseLength(lutealPhaseLength)
  }, [lastPeriodDate, cycleLength, bleedingDuration, goal, lutealPhaseLength])

  const [isSaved, setIsSaved] = useState(false)
  const saveBtnRef = useRef<HTMLButtonElement>(null)

  const visibleTabs = useMemo(() => 
    Object.keys(tabCopy) as TabKey[],
    []
  )

  // GSAP active tab pop animation
  useEffect(() => {
    const activeEl = document.querySelector('.mobile-nav-item.active .icon-wrapper') as HTMLElement;
    if (activeEl) {
      gsap.fromTo(activeEl, 
        { scale: 0.8, opacity: 0.7 },
        { scale: 1.08, opacity: 1, duration: 0.4, ease: 'back.out(2)' }
      );
    }
  }, [activeTab]);

  useGSAP(() => {
    if (!ready || authMode === 'unauthenticated') return;
    
    gsap.fromTo('.app-header', 
      { y: -15, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out', clearProps: 'all' }
    );
    gsap.fromTo('.main-content', 
      { y: 20, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.5, delay: 0.1, ease: 'power2.out', clearProps: 'all' }
    );
  }, { scope: appRef, dependencies: [ready, authMode] });

  const [selectedDay, setSelectedDay] = useState<CycleDayInfo | null>(null)

  const handleSaveLog = store.addLog
  const handleSetAuthMode = setAuthMode

  const handleDeleteLog = store.removeLog;
  const handleInspectMetric = React.useCallback((metric: 'ovulation' | 'period' | 'quality' | 'phase') => setInspectorMetric(metric), []);
  const handleCloseLog = React.useCallback(() => setSelectedDay(null), []);
  const handleDeleteDailyLog = React.useCallback(() => {
    if (selectedDay) {
      store.removeLog(selectedDay.dateIso);
      setSelectedDay(null);
    }
  }, [selectedDay, store]);
  
  const handleSelectDay = React.useCallback((day: CycleDayInfo) => {
    setSelectedDay(day);
  }, []);

  const handleCompleteOnboarding = (profile: UserProfile) => {
    const newId = Date.now().toString()
    store.setAccountId(newId)
    setUserProfile(profile)
    setLastPeriodDate(profile.lastPeriodDate)
    setCycleLength(profile.cycleLength)
    setBleedingDuration(profile.bleedingDuration)
    handleSetAuthMode('authenticated')
    setIsCreatingProfile(false)
  }

  const handleLogin = (id?: string) => {
    if (id) {
      store.restoreAccount(id)
    }
    handleSetAuthMode('authenticated')
  }

  const handleDeleteProfile = () => {
    localStorage.removeItem('aura-femme-profile')
    localStorage.removeItem('aura-femme-logs')
    localStorage.removeItem('aura-femme-baseline')
    localStorage.removeItem('aura-femme-authmode')
    setUserProfile(null)
    setLogs({})
    setLastPeriodDate(addUtcDays(utcTodayIso(), -12))
    setCycleLength(28)
    setBleedingDuration(5)
    handleSetAuthMode('unauthenticated')
  }

  const handleGuestLogin = () => {
    handleSetAuthMode('guest')
  }

  const handleSaveDrafts = () => {
    setLastPeriodDate(draftLastPeriodDate)
    setCycleLength(draftCycleLength)
    setBleedingDuration(draftBleedingDuration)
    setGoal(draftGoal)
    setLutealPhaseLength(draftLutealPhaseLength)
    
    if (userProfile) {
      setUserProfile({
        ...userProfile,
        lastPeriodDate: draftLastPeriodDate,
        cycleLength: draftCycleLength,
        bleedingDuration: draftBleedingDuration,
      })
    }

    setIsSaved(true)
    if (saveBtnRef.current) {
      gsap.fromTo(saveBtnRef.current, 
        { scale: 0.95 },
        { scale: 1, duration: 0.3, ease: 'back.out(2)' }
      )
    }

    setTimeout(() => {
      setIsSaved(false)
    }, 2000)
  }

  const handleExportData = React.useCallback(() => {
    const dataToExport = {
      userProfile,
      baseline: {
        lastPeriodDate,
        cycleLength,
        bleedingDuration,
        lutealPhaseLength,
        goal,
        lastIntercourseDate,
        pastPeriodDates
      },
      logs
    }
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `aura-femme-data-${utcTodayIso()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    store.addToast('Profile and logs exported successfully.', 'success')
  }, [userProfile, lastPeriodDate, cycleLength, bleedingDuration, lutealPhaseLength, goal, lastIntercourseDate, pastPeriodDates, logs, store])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (parsed && (parsed.userProfile || parsed.baseline || parsed.logs)) {
        if (parsed.userProfile) setUserProfile(parsed.userProfile)
        if (parsed.baseline) {
          if (parsed.baseline.lastPeriodDate) setLastPeriodDate(parsed.baseline.lastPeriodDate)
          if (parsed.baseline.cycleLength) setCycleLength(parsed.baseline.cycleLength)
          if (parsed.baseline.bleedingDuration) setBleedingDuration(parsed.baseline.bleedingDuration)
          if (parsed.baseline.lutealPhaseLength) setLutealPhaseLength(parsed.baseline.lutealPhaseLength)
          if (parsed.baseline.goal) setGoal(parsed.baseline.goal)
          if (parsed.baseline.lastIntercourseDate) setLastIntercourseDate(parsed.baseline.lastIntercourseDate)
          if (parsed.baseline.pastPeriodDates) setPastPeriodDates(parsed.baseline.pastPeriodDates)
        }
        if (parsed.logs) {
          setLogs(parsed.logs)
        }
        store.addToast('Data restored successfully.', 'success')
      } else {
        store.addToast('Invalid backup file format.', 'error')
      }
    } catch (err) {
      store.addToast('Failed to parse backup JSON file.', 'error')
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      
      const keyMap: Record<string, TabKey> = {
        '1': 'overview',
        '2': 'calendar',
        '3': 'safety',
        '4': 'reports',
        '5': 'history',
        '6': 'reference'
      };
      
      if (keyMap[e.key]) {
        e.preventDefault();
        handleTabChange(keyMap[e.key]);
      }
      
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleExportData();
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        fileInputRef.current?.click();
      }

      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setIsSettingsOpen(prev => !prev);
      }

      if (e.key === 'Escape') {
        setSelectedDay(null);
        setIsSettingsOpen(false);
        setInspectorMetric(null);
      }

      // Toggles
      if (e.key === 'D' && e.shiftKey && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const currentTheme = useAppStore.getState().themeMode;
        useAppStore.getState().setThemeMode(currentTheme === 'light' ? 'dark' : 'light');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTabChange, handleExportData]);

  const cycleInput = useMemo<CycleInput>(
    () => ({
      lastPeriodDate: draftLastPeriodDate,
      cycleLength: draftCycleLength,
      bleedingDuration: draftBleedingDuration,
      lutealPhaseLength: draftLutealPhaseLength,
      goal: draftGoal,
    }),
    [draftLastPeriodDate, draftCycleLength, draftBleedingDuration, draftLutealPhaseLength, draftGoal],
  )

  const metrics = useMemo(() => buildCycleMetrics(cycleInput), [cycleInput])
  const calendarDays = useMemo(() => generateAllCycleDays(pastPeriodDates, draftLastPeriodDate, cycleInput), [pastPeriodDates, draftLastPeriodDate, cycleInput])

  const advisory = useMemo(() => {
    const fertileCaution = metrics.currentPhase === 'ovulation' || metrics.currentPhase === 'luteal'
    switch (draftGoal) {
      case 'track':
        return {
          title: 'Tracking mode engaged',
          body: fertileCaution
            ? 'Phase transition is active. Keep logging symptoms and compare against the fertile window to preserve cycle accuracy.'
            : 'Baseline tracking is running. Use the calendar and symptom notes to refine the model over time.',
          icon: <HeartPulse className="w-5 h-5" />,
        }
      case 'conceive':
        return {
          title: 'Conception guidance',
          body: metrics.ovulationCountdown <= 5
              ? 'The fertile window is in play. The current math places ovulation close enough that timing matters now.'
              : 'You are outside the peak window, but the model can still help you time the next fertile swing.',
          icon: <Baby className="w-5 h-5" />,
        }
      case 'avoid':
        return {
          title: 'Avoid-pregnancy advisory',
          body: fertileCaution
            ? 'This is a higher-caution interval. The model shows overlap between fertile timing and potential sperm survivability.'
            : 'Risk pressure is lower outside the fertile window, but the dashboard continues to monitor phase drift.',
          icon: <ShieldAlert className="w-5 h-5" />,
        }
    }
  }, [draftGoal, metrics.currentPhase, metrics.ovulationCountdown])

  const activeDay = useMemo(() => {
    if (!calendarDays.length) return null
    if (selectedDay) {
      return calendarDays.find((day) => day.dateIso === selectedDay.dateIso) ?? null
    }
    const todayIso = utcTodayIso()
    return calendarDays.find((day) => day.dateIso === todayIso) ?? calendarDays[0]
  }, [calendarDays, selectedDay])

  if (authMode === 'unauthenticated') {
    if (!isCreatingProfile && (userProfile || Object.keys(store.inactiveAccounts).length > 0)) {
      return <LoginScreen 
        activeProfile={userProfile} 
        inactiveAccounts={store.inactiveAccounts}
        onLogin={handleLogin} 
        onGuest={handleGuestLogin} 
        onDeleteProfile={(id?: string) => {
          if (!id || id === store.accountId) {
            handleDeleteProfile()
          } else {
            store.deleteAccount(id)
          }
        }}
        onCreateNew={() => {
          store.archiveCurrentAccount()
          setUserProfile(null)
          setLogs({})
          store.setAccountId(null)
          setIsCreatingProfile(true)
        }}
      />
    }
    
    const handleImportFullProfile = (parsed: any) => {
      if (parsed.userProfile) {
        const newId = Date.now().toString()
        store.setAccountId(newId)
        setUserProfile(parsed.userProfile)
        if (parsed.baseline) {
          setLastPeriodDate(parsed.baseline.lastPeriodDate || parsed.userProfile.lastPeriodDate)
          setCycleLength(parsed.baseline.cycleLength || parsed.userProfile.cycleLength)
          setBleedingDuration(parsed.baseline.bleedingDuration || parsed.userProfile.bleedingDuration)
          if (parsed.baseline.lutealPhaseLength) store.setLutealPhaseLength(parsed.baseline.lutealPhaseLength)
          if (parsed.baseline.goal) store.setGoal(parsed.baseline.goal)
          if (parsed.baseline.lastIntercourseDate) store.setLastIntercourseDate(parsed.baseline.lastIntercourseDate)
          if (parsed.baseline.pastPeriodDates) store.setPastPeriodDates(parsed.baseline.pastPeriodDates)
        }
        if (parsed.logs) {
          setLogs(parsed.logs)
        }
        setIsCreatingProfile(false)
        handleSetAuthMode('authenticated')
      }
    }
    
    return <OnboardingModal 
      onComplete={handleCompleteOnboarding} 
      onGuest={handleGuestLogin} 
      onImportProfile={handleImportFullProfile} 
      onCancel={Object.keys(store.inactiveAccounts).length > 0 ? () => setIsCreatingProfile(false) : undefined}
      themeMode={themeMode} 
    />
  }

  const activeLogs = authMode === 'guest' ? {} : logs;

  if (!ready) {
    return <CinematicPreloader onComplete={() => setReady(true)} themeMode={themeMode} />
  }

  return (
    <div ref={appRef} className="app-wrapper">
      <div className="app-bg-glow" />
      <div className="app-container">
        <header className="app-header">
          <div className="header-content">
            {/* Logo */}
            <div className="header-brand" style={{ cursor: 'pointer' }} onClick={() => onGoHome ? onGoHome() : handleTabChange('overview')}>
              <img src={auraLogo} alt="Aura Femme Logo" className="brand-logo-img" />
            </div>
            
            {/* Right: Actions */}
            <div className="header-actions">
              <div className="today-badge desktop-only">
                <CalendarDays className="w-4 h-4" style={{ color: 'var(--accent-primary)' }} />
                <p className="today-label">Today</p>
                <div className="today-divider" />
                <p className="today-date">{formatUtcDateLabel(utcTodayIso())}</p>
              </div>
              <button 
                className="btn btn-outline" 
                onClick={() => setIsSettingsOpen(true)}
                style={{ padding: '0.65rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderRadius: '2rem' }}
              >
                <Settings2 size={16} /> <span className="desktop-only">Settings</span>
              </button>
            </div>
          </div>
        </header>
        
        <nav className="app-nav">
          {visibleTabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabChange(tab)}
              className={`nav-tab ${activeTab === tab ? 'active' : ''}`}
            >
              {tabCopy[tab].title}
            </button>
          ))}
        </nav>

        <section className="main-layout">
          <aside className="sidebar">
            <div className="glass-card panel">
              <div className="panel-header">
                <div>
                  <p className="panel-label">Clinical Baseline</p>
                  <h3 className="panel-title">Biological inputs</h3>
                </div>
              </div>

              <div className="panel-body">
                <div className="field-group">
                  <div className="field-header">
                    <span className="field-label">Goal Mode</span>
                  </div>
                  <div className="goal-segment-control">
                    {goalOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDraftGoal(opt.value)}
                        className={`goal-segment-btn ${draftGoal === opt.value ? 'active' : ''}`}
                      >
                        {opt.icon}
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field-group">
                  <div className="field-header">
                    <span className="field-label">Last Period Start</span>
                  </div>
                  <DateTriplet 
                    value={draftLastPeriodDate} 
                    onChange={setDraftLastPeriodDate} 
                  />
                </div>

                <div className="field-group">
                  <div className="field-header">
                    <span className="field-label">Past Period Log (Variance)</span>
                    <button 
                      type="button" 
                      className="btn-text-sm"
                      onClick={() => setIsAddingPastPeriod(!isAddingPastPeriod)}
                    >
                      {isAddingPastPeriod ? 'Cancel' : '+ Add Month'}
                    </button>
                  </div>

                  {isAddingPastPeriod && (
                    <div className="past-period-picker">
                      <DateTriplet value={newPastDate} onChange={setNewPastDate} />
                      <button 
                        type="button" 
                        className="btn btn-secondary btn-sm" 
                        onClick={() => { handleAddPastDate(); setIsAddingPastPeriod(false); }}
                        style={{ marginTop: '0.5rem', width: '100%' }}
                      >
                        Confirm Date
                      </button>
                    </div>
                  )}

                  <div className="past-dates-chip-list">
                    {pastPeriodDates.map(date => (
                      <div key={date} className="past-date-chip">
                        <span>{formatUtcDateLabel(date)}</span>
                        <button type="button" onClick={() => handleRemovePastDate(date)} aria-label="Remove date">
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {pastPeriodDates.length === 0 && (
                      <p className="metric-helper" style={{ fontSize: '0.75rem', margin: '0.25rem 0' }}>
                        No past dates logged yet. Add 2+ months for precise variance modeling.
                      </p>
                    )}
                  </div>
                </div>

                <SliderField
                  label="Cycle Length"
                  helper="Days per complete cycle"
                  value={draftCycleLength}
                  min={21}
                  max={40}
                  onChange={setDraftCycleLength}
                />

                <SliderField
                  label="Bleeding Duration"
                  helper="Days of menstrual flow"
                  value={draftBleedingDuration}
                  min={2}
                  max={10}
                  onChange={setDraftBleedingDuration}
                />

                <SliderField
                  label="Luteal Phase Length"
                  helper="Days between ovulation & next period"
                  value={draftLutealPhaseLength}
                  min={10}
                  max={18}
                  onChange={setDraftLutealPhaseLength}
                />

                {(draftLastPeriodDate !== lastPeriodDate ||
                  draftCycleLength !== cycleLength ||
                  draftBleedingDuration !== bleedingDuration ||
                  draftGoal !== goal ||
                  draftLutealPhaseLength !== lutealPhaseLength) && (
                  <>
                    <div className="active-changes-indicator" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)', fontSize: '0.8rem', fontWeight: 600, padding: '0.25rem 0' }}>
                      <span className="pulsing-dot" />
                      <span>Unsaved parameters will preview live</span>
                    </div>

                    <div className="field-group" style={{ marginTop: '0.5rem' }}>
                      <button 
                        ref={saveBtnRef}
                        type="button" 
                        className={`btn ${isSaved ? 'btn-success' : 'btn-primary'}`} 
                        onClick={handleSaveDrafts}
                        style={{ 
                          width: '100%', 
                          display: 'flex', 
                          justifyContent: 'center', 
                          alignItems: 'center', 
                          gap: '0.5rem'
                        }}
                      >
                        {isSaved ? 'Details Saved!' : 'Save Details'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className={`premium-glass advisory-card advisory-${draftGoal}`} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', justifyContent: 'space-between', height: '100%' }}>
              <div>
                <div className="advisory-icon-wrapper">
                  {advisory.icon}
                </div>
                <div>
                  <p className="panel-label" style={{ marginBottom: '0.35rem' }}>Goal advisory</p>
                  <h3 className="panel-title" style={{ fontSize: '1.15rem', lineHeight: 1.3, marginBottom: '0.5rem' }}>{advisory.title}</h3>
                  <p className="metric-helper" style={{ lineHeight: 1.6, margin: 0 }}>{advisory.body}</p>
                </div>
              </div>

              <div className="user-badge" onClick={() => setIsSettingsOpen(true)} style={{ cursor: 'pointer' }} title="Open Settings">
                <div className="user-avatar">
                  {authMode === 'guest' ? 'G' : userProfile?.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700 }}>
                    {authMode === 'guest' ? 'Guest Mode' : (userProfile?.managementType === 'self' ? 'Personal Account' : 'Managed Account')}
                  </p>
                  <p style={{ fontWeight: 600, color: 'var(--text-strong)', margin: '0.15rem 0 0 0', fontSize: '0.95rem' }}>
                    {authMode === 'guest' ? 'Guest User' : userProfile?.name}
                  </p>
                </div>
                
                <input 
                  type="file" 
                  accept=".json" 
                  ref={fileInputRef} 
                  style={{ display: 'none' }} 
                  onChange={handleFileChange}
                />
              </div>
            </div>
          </aside>

          <main className="main-content">
            <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading module...</div>}>
              <div>
                <div className="tab-panel-container">
                  <div className={`glass-card panel ${(activeTab === 'reference' && isArticleOpen) ? 'article-mode' : ''}`}>
                    <div className="panel-header" style={{ alignItems: 'center', display: (activeTab === 'overview' || activeTab === 'reference') ? 'none' : 'flex' }}>
                      <div>
                        <h2 className="panel-title">{getTabCopy(activeTab).title}</h2>
                        <p className="metric-helper" style={{ maxWidth: '42rem' }}>{getTabCopy(activeTab).subtitle}</p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {['calendar', 'safety', 'reports'].includes(activeTab) && (
                          <div className="clinical-badge">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="hide-on-mobile">Clinical math online</span>
                            <span className="mobile-only">Online</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ marginTop: (activeTab === 'reference' && isArticleOpen) ? 0 : '1.5rem', position: 'relative' }}>
                      
                      {/* Clinical Dashboard (Overview) */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'overview' ? 'block' : 'none' }}
                      >
                        {activeTab === 'overview' && (
                          <PersonalDashboard 
                            userProfile={userProfile} 
                            metrics={metrics} 
                            authMode={authMode} 
                            goal={draftGoal}
                            lastIntercourseDate={lastIntercourseDate}
                            onInspectMetric={handleInspectMetric}
                          />
                        )}
                      </div>

                      {/* Calendar Terminal */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'calendar' ? 'block' : 'none' }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                          <CalendarGrid days={calendarDays} selectedDay={activeDay} onSelectDay={handleSelectDay} />
                          {activeDay && (
                            <section className="phase-summary">
                              <div className="panel-header">
                                <div>
                                  <p className="panel-label">Chronology terminal</p>
                                  <h3 className="panel-title" style={{ fontSize: '1.5rem' }}>Day {activeDay.cycleDay}: {activeDay.phaseLabel}</h3>
                                  <p className="metric-helper">{formatUtcDateLabel(activeDay.dateIso)}</p>
                                </div>
                                <div className="badge">
                                  {activeDay.isPeak ? 'Peak ovulation' : activeDay.isFertile ? 'Fertile' : 'Phase stable'}
                                </div>
                              </div>
                              
                              <div className="metrics-grid" style={{ marginTop: '1.5rem' }}>
                                <InfoTile label="Cycle logic" value={phaseLogic(activeDay)} />
                                {draftGoal === 'conceive' && (
                                  <InfoTile 
                                    label="Conception Probability" 
                                    value={activeDay.isPeak ? 'Peak (Egg release expected within 12-24h)' : activeDay.isFertile ? 'High (Sperm survivability overlaps with incoming ovulation)' : 'Low (Outside fertile window)'} 
                                  />
                                )}
                                {draftGoal === 'avoid' && (
                                  <InfoTile 
                                    label="Contraceptive Requirement" 
                                    value={activeDay.isPeak ? 'CRITICAL: Peak risk day. Strict abstinence or dual barriers required.' : activeDay.isFertile ? 'HIGH RISK: Sperm can survive up to 5 days. Abstinence or barriers required.' : 'Standard precautions (Outside primary fertile window)'} 
                                  />
                                )}
                                <InfoTile label="Phase status" value={activeDay.isBleeding ? 'Menstrual onset' : activeDay.isFertile ? 'Fertile window' : 'Outside fertile window'} />
                                <InfoTile label="Date anchor" value={formatUtcDateLabel(activeDay.dateIso)} />
                              </div>

                              <DailyLogEditor 
                                dateIso={activeDay.dateIso} 
                                existingLog={activeLogs[activeDay.dateIso] || null} 
                                onSave={handleSaveLog} 
                                onDelete={handleDeleteDailyLog}
                                isGuest={authMode === 'guest'}
                                onClose={handleCloseLog}
                              />
                            </section>
                          )}
                        </div>
                      </div>

                      {/* Safety Analyzer */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'safety' ? 'block' : 'none' }}
                      >
                        {activeTab === 'safety' && (
                          <SafetyAnalyzer 
                            lastPeriodDate={draftLastPeriodDate}
                            onLastPeriodDateChange={setDraftLastPeriodDate}
                            cycleLength={draftCycleLength}
                            onCycleLengthChange={setDraftCycleLength}
                            lutealPhaseLength={draftLutealPhaseLength}
                            onLutealPhaseLengthChange={setDraftLutealPhaseLength}
                            lastIntercourseDate={lastIntercourseDate}
                            onLastIntercourseDateChange={setLastIntercourseDate}
                            onExport={(result) => { setSharedCaseStudy(result); handleTabChange('reports'); }} 
                          />
                        )}
                      </div>

                      {/* History Section */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'history' ? 'block' : 'none' }}
                      >
                        <HistoryDashboard 
                          logs={activeLogs} 
                          currentCycleStartIso={metrics.cycleStartIso}
                          onDeleteLog={handleDeleteLog}
                        />
                      </div>

                      {/* Reports Section */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'reports' ? 'block' : 'none' }}
                      >
                        <div style={{ width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>

                          {activeTab === 'reports' && (
                            <ReportExport 
                              metrics={metrics} 
                              cycleLength={userProfile?.cycleLength || 28} 
                              lutealPhaseLength={lutealPhaseLength} 
                              userName={userProfile?.name || 'Ayana'} 
                              logs={activeLogs} 
                              userProfile={userProfile} 
                              caseStudy={sharedCaseStudy}
                              days={calendarDays}
                            />
                          )}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
                            <div className="phase-summary">
                              <p className="panel-label">Exported case study</p>
                              {sharedCaseStudy ? (
                                <div className={`risk-card ${sharedCaseStudy.riskLevel === 'elevated' ? 'risk-high' : 'risk-low'}`}>
                                  <div className="risk-card-header">
                                    {sharedCaseStudy.riskLevel === 'elevated' ? <ShieldAlert size={18} className="risk-icon" /> : <ShieldCheck size={18} className="risk-icon" />}
                                    <span className="risk-title">{sharedCaseStudy.riskLabel} Risk Assessment</span>
                                  </div>
                                  <div className="risk-card-body">
                                    {sharedCaseStudy.summary}
                                  </div>
                                </div>
                              ) : (
                                <div className="metric-helper" style={{ marginTop: '1rem', fontStyle: 'italic' }}>No case study exported yet.</div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Knowledge Base */}
                      <div 
                        className="tab-content fade-transition"
                        style={{ display: activeTab === 'reference' ? 'block' : 'none' }}
                      >
                        <KnowledgeBase 
                          onArticleChange={setIsArticleOpen} 
                          userProfile={userProfile}
                          metrics={metrics}
                          qualityScore={80}
                        />
                      </div>

                    </div>
                  </div>
                </div>
              </div>
            </Suspense>
          </main>
        </section>

        <footer className="app-footer">
          <p className="footer-text">
            Designed & Developed with <Heart size={14} fill="currentColor" className="footer-heart" /> by <a href="https://karthiklal.in" target="_blank" rel="noopener noreferrer" className="footer-link">Karthik Lal</a>
          </p>
        </footer>
      </div>

      <nav ref={mobileNavRef} className="mobile-bottom-nav">
        {visibleTabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabChange(tab)}
              className={`mobile-nav-item ${isActive ? 'active' : ''}`}
              aria-label={getMobileNavTitle(tab)}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="icon-wrapper">
                {getMobileNavIcon(tab)}
              </div>
            </button>
          );
        })}
      </nav>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)}
        onSignOut={() => handleSetAuthMode('unauthenticated')}
        onExportData={handleExportData}
        onImportClick={() => {
          setIsSettingsOpen(false)
          fileInputRef.current?.click()
        }}
      />

      <MetricInspector
        isOpen={inspectorMetric !== null}
        onClose={() => setInspectorMetric(null)}
        metricType={inspectorMetric}
        metrics={metrics}
        userProfile={userProfile}
        qualityScore={80}
      />
    </div>
  )
}

function InfoTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="phase-summary">
      <p className="metric-label">{label}</p>
      <p className="field-label" style={{ marginTop: '0.5rem', lineHeight: 1.5 }}>{value}</p>
    </div>
  )
}

function SliderField({ label, helper, value, min, max, onChange }: { label: string; helper: string; value: number; min: number; max: number; onChange: (val: number) => void }) {
  const percent = ((value - min) / (max - min)) * 100;
  return (
    <label className="field-group">
      <div className="field-header">
        <span className="field-label">{label}</span>
        <span className="slider-value-badge">{value}</span>
      </div>
      <div className="slider-track-wrapper">
        <div className="slider-track-bg">
          <div className="slider-track-fill" style={{ width: `${percent}%` }} />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(clampNumber(Number(e.target.value), min, max))}
          className="slider-input"
        />
      </div>
      <div className="slider-range-labels">
        <span>{min}</span>
        <span className="slider-range-unit">{helper}</span>
        <span>{max}</span>
      </div>
    </label>
  )
}

function phaseLogic(day: CycleDayInfo): string {
  if (day.isBleeding) return 'Endometrial shedding is actively occurring due to a sharp drop in progesterone and estrogen levels. Uterine contractions may cause cramping as the basal layer prepares for the next cycle.'
  if (day.isPeak) return 'Luteinizing Hormone (LH) has peaked, triggering the rupture of the mature ovarian follicle. The egg is released and remains viable for roughly 12–24 hours. Peak conception probability occurs now.'
  if (day.isFertile) return 'Rising estrogen levels are altering cervical mucus to become hospitable to sperm, allowing viability for up to 5 days. This physiological shift strongly indicates the impending ovulatory window.'
  return day.phase === 'follicular' 
    ? 'Follicle-Stimulating Hormone (FSH) is actively recruiting ovarian follicles. Estrogen levels begin a steady climb, driving the proliferation and thickening of the uterine endometrial lining in preparation for implantation.' 
    : 'The corpus luteum is secreting high levels of progesterone, stabilizing the endometrium and suppressing further ovulation. Basal body temperature remains elevated, and the post-ovulatory stabilization window is engaged.'
}

export default App