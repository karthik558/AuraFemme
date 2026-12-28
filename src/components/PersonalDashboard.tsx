import { PhaseRing, SymptomChart } from './CycleCharts'
import { hormoneIllustration } from '../utils/hormones'
import { useMemo, memo, useState, useCallback } from 'react'
import {
  CalendarDays,
  Clock3,
  MoonStar,
  Activity,
  Target,
  Dna,
  Plus,
  SlidersHorizontal,
  Info,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts'
import type { UserProfile } from '../types'
import {
  type Metrics as CycleMetrics,
  formatUtcDateLabel,
  diffUtcDays,
} from '../utils/calculator'
import { useAppStore } from '../store'
import SystemAnatomyTracker from './SystemAnatomyTracker'
import BioAuraVisualizer from './BioAuraVisualizer'

import './PersonalDashboard.css'
import './LandingPage.css'

interface PersonalDashboardProps {
  onLog: () => void
  onCycle: () => void
  userProfile: UserProfile | null
  metrics: CycleMetrics
  authMode: 'guest' | 'authenticated' | 'unauthenticated'
  goal: 'track' | 'conceive' | 'avoid'
  lastIntercourseDate?: string | null
  qualityScore?: number
  onInspectMetric?: (type: 'ovulation' | 'period' | 'quality' | 'phase') => void
}

const getBiologicalFact = (phase: string) =>
  ({
    menstruation:
      'A drop in estrogen and progesterone triggers shedding of the uterine lining. Prostaglandins can contribute to cramps.',
    follicular:
      'As ovarian follicles mature, rising estrogen helps rebuild the lining of the uterus.',
    ovulation:
      'A surge in luteinizing hormone usually precedes ovulation. A calendar can only estimate the day of release.',
    luteal:
      'After ovulation, the corpus luteum produces progesterone. This can cause a small rise in resting body temperature.',
  })[phase] ??
  'Cycle length can vary. Record the first day of your next period to restart estimates.'
export const PersonalDashboard = memo(function PersonalDashboard({
  userProfile,
  metrics,
  authMode,
  goal,
  onInspectMetric,
  onLog,
  onCycle,
}: PersonalDashboardProps) {
  let displayName = 'there'
  if (userProfile?.name && userProfile.name.trim() !== '') {
    displayName = userProfile.name.trim().split(' ')[0]
  }

  const hour = new Date().getHours()
  let timeGreeting = 'Good morning'
  if (hour >= 12 && hour < 17) timeGreeting = 'Good afternoon'
  else if (hour >= 17) timeGreeting = 'Good evening'

  const greeting =
    authMode === 'guest' ? timeGreeting : `${timeGreeting}, ${displayName}`
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null)

  const activeHormoneData = useMemo(() => {
    return hormoneIllustration(metrics)
  }, [metrics])

  const reportPhaseSplit = useMemo(() => {
    const bleed = metrics.bleedingDuration || 5
    const ov = metrics.ovulationDay || 14
    const cLength = metrics.cycleLength || 28

    return [
      { label: 'Menstruation', value: bleed, tone: 'bg-rose' },
      {
        label: 'Follicular',
        value: Math.max(0, ov - bleed - 1),
        tone: 'bg-cyan',
      },
      { label: 'Ovulation', value: ov > bleed ? 1 : 0, tone: 'bg-amber' },
      {
        label: 'Luteal',
        value: cLength - Math.max(bleed, ov),
        tone: 'bg-fuchsia',
      },
    ]
  }, [metrics.cycleLength, metrics.ovulationDay, metrics.bleedingDuration])

  const pastPeriodDates = useAppStore((state) => state.pastPeriodDates)
  const historyData = useMemo(() => {
    const sorted = [...pastPeriodDates, metrics.lastPeriodDate].sort()
    return sorted
      .slice(1)
      .map((d, i) => ({
        month: formatUtcDateLabel(sorted[i], {
          day: 'numeric',
          month: 'short',
        }),
        length: diffUtcDays(d, sorted[i]),
        start: sorted[i],
        end: d,
      }))
      .filter((item) => item.length >= 21 && item.length <= 40)
      .slice(-6)
  }, [pastPeriodDates, metrics.lastPeriodDate])
  const hasRealHistory = historyData.length > 0
  const logs = useAppStore((s) => s.logs)
  const [systemPhase, setSystemPhase] = useState('')
  const resolvedPhase =
    systemPhase ||
    hoveredPhase ||
    (metrics.currentPhase === 'unknown' ? 'menstruation' : metrics.currentPhase)
  const currentPhaseSentence =
    metrics.nextPeriodCountdown <= 0
      ? 'Record a new period start'
      : 'Estimated from your dates'
  const handleHormoneMouseMove = useCallback(
    (state: { activeTooltipIndex?: string | number | null }) => {
      if (state.activeTooltipIndex == null) return
      const day = Number(state.activeTooltipIndex) + 1
      setHoveredPhase(
        day <= metrics.bleedingDuration
          ? 'menstruation'
          : day < metrics.ovulationDay
            ? 'follicular'
            : day === metrics.ovulationDay
              ? 'ovulation'
              : 'luteal',
      )
    },
    [metrics.bleedingDuration, metrics.ovulationDay],
  )
  const handleHormoneMouseLeave = useCallback(() => {
    setHoveredPhase(null)
  }, [])

  return (
    <div className="personal-dashboard-container">
      {/* Top Hero Section */}
      <div className="dashboard-top-section">
        <div className="dashboard-hero-content">
          <div className="dashboard-header-premium">
            <h2 className="dashboard-greeting-premium">{greeting}</h2>
            <p className="dashboard-subtitle-premium">
              {formatUtcDateLabel(metrics.todayIso)} · {metrics.cycleLength}-day
              cycle
            </p>
          </div>

          <div className="hero-actions">
            <button className="btn btn-primary" onClick={onLog}>
              <Plus size={16} />
              Log today
            </button>
            <button className="btn btn-outline" onClick={onCycle}>
              <SlidersHorizontal size={16} />
              Cycle details
            </button>
          </div>
          <div className="bio-fact-card">
            <div className="bio-fact-header">
              <div className="bio-icon-badge">
                <Dna className="w-4 h-4 text-accent-primary" />
              </div>
              <h4 className="bio-fact-title">Biological Insight</h4>
            </div>
            <p className="bio-fact-quote">
              {getBiologicalFact(metrics.currentPhase)}
            </p>
          </div>
        </div>

        <div className="dashboard-hero-image">
          <BioAuraVisualizer
            phase={hoveredPhase || metrics.currentPhase}
            cycleDay={metrics.cycleDay}
            cycleLength={metrics.cycleLength}
          />
        </div>
      </div>

      <nav className="chart-jumps" aria-label="Dashboard charts">
        {['Cycles', 'Symptom frequency', 'Anatomy & systems', 'Hormones'].map(
          (name, index) => (
            <button
              key={name}
              onClick={() => {
                const panel = document.getElementById('chart-' + index)
                panel?.focus({ preventScroll: true })
                panel?.scrollIntoView({ block: 'start' })
              }}
            >
              {name}
            </button>
          ),
        )}
      </nav>
      {/* KPI Cards Row */}
      <div className="dashboard-kpi-row">
        <div className="kpi-card">
          <div className="kpi-header">
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Clock3 className="w-4 h-4" />
              <span className="kpi-label">Cycle Status</span>
            </div>
          </div>
          <span className="kpi-value">
            Day {metrics.cycleDay}{' '}
            <span
              style={{
                fontSize: '0.9rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
              }}
            >
              / {metrics.cycleLength}
            </span>
          </span>
          <span className="kpi-helper">
            {formatUtcDateLabel(metrics.lastPeriodDate)}
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <CalendarDays className="w-4 h-4" />
              <span className="kpi-label">Active Phase</span>
            </div>
          </div>
          <span className="kpi-value" style={{ fontSize: '1.25rem' }}>
            {metrics.currentPhaseLabel}
          </span>
          <span className="kpi-helper">{currentPhaseSentence}</span>
        </div>

        <div className="kpi-card">
          <div
            className="kpi-header"
            style={{ justifyContent: 'space-between' }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Target className="w-4 h-4" />
              <span className="kpi-label">Ovulation</span>
            </div>
            {onInspectMetric && (
              <button
                className="btn-icon-sm"
                onClick={() => onInspectMetric('ovulation')}
                aria-label="Inspect ovulation"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="kpi-value">
            {metrics.ovulationCountdown < 0
              ? formatUtcDateLabel(metrics.ovulationIso, {
                  day: 'numeric',
                  month: 'short',
                })
              : metrics.ovulationCountdown === 0
                ? 'Today'
                : `${metrics.ovulationCountdown}d`}
          </span>
          <span className="kpi-helper">{`Estimated day ${metrics.ovulationDay}`}</span>
        </div>

        <div className="kpi-card">
          <div
            className="kpi-header"
            style={{ justifyContent: 'space-between' }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <MoonStar
                className="w-4 h-4"
                style={{ color: 'var(--tone-danger)' }}
              />
              <span className="kpi-label">Next period</span>
            </div>
            {onInspectMetric && (
              <button
                className="btn-icon-sm"
                onClick={() => onInspectMetric('period')}
                aria-label="Inspect period"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="kpi-value" style={{ fontSize: '1.25rem' }}>
            {formatUtcDateLabel(metrics.nextPeriodIso)}
          </span>
          <span className="kpi-helper">
            {metrics.isOverdue
              ? Math.abs(metrics.nextPeriodCountdown) + ' days past estimate'
              : metrics.nextPeriodCountdown === 0
                ? 'Due today'
                : `In ${metrics.nextPeriodCountdown} days`}
          </span>
        </div>

        <div className="kpi-card">
          <div
            className="kpi-header"
            style={{ justifyContent: 'space-between' }}
          >
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Activity
                className="w-4 h-4"
                style={{ color: 'var(--tone-safe)' }}
              />
              <span className="kpi-label">Daily logs</span>
            </div>
            {onInspectMetric && (
              <button
                className="btn-icon-sm"
                onClick={() => onInspectMetric('quality')}
                aria-label="Inspect entries"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div
            style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}
          >
            <span className="kpi-value" style={{ color: 'var(--tone-safe)' }}>
              {Object.keys(logs).length}
            </span>
            <span
              style={{
                fontSize: '0.9rem',
                color: 'var(--text-muted)',
                fontWeight: 600,
              }}
            >
              {Object.keys(logs).length === 1 ? ' entry' : ' entries'}
            </span>
          </div>
          <span className="kpi-helper">Saved in this profile</span>
        </div>
      </div>

      {/* 3-Column Section */}
      <div className="dashboard-content dashboard-3col-row">
        <div className="phase-summary highlight">
          <p className="panel-label">Phase Summary</p>
          <h3 className="panel-title">{metrics.currentPhaseLabel}</h3>
          <p className="metric-helper">
            Estimated fertile window from{' '}
            {formatUtcDateLabel(metrics.fertileStart)} to{' '}
            {formatUtcDateLabel(metrics.fertileEnd)}.
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.4rem',
              marginTop: '1rem',
            }}
          >
            <span className="badge">
              Fertile from Day {metrics.fertileWindowStart}
            </span>
            <span className="badge">Ovulation Day {metrics.ovulationDay}</span>
            <span className="badge">Length {metrics.cycleLength}d</span>
          </div>
        </div>

        <div className="phase-summary">
          <p className="panel-label">Phase Split</p>
          <div
            className="progress-container"
            style={{
              marginTop: '0.75rem',
              gap: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {reportPhaseSplit.map((segment) => (
              <div key={segment.label}>
                <div
                  className="progress-header"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span
                    className="field-label"
                    style={{ fontSize: '0.8125rem' }}
                  >
                    {segment.label}
                  </span>
                  <span className="field-helper">
                    {segment.value} {segment.value === 1 ? 'day' : 'days'}
                  </span>
                </div>
                <div
                  className="progress-track"
                  style={{
                    marginTop: '0.35rem',
                    background: 'var(--bg-inset)',
                    height: '6px',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className={`progress-bar ${segment.tone}`}
                    style={{
                      height: '100%',
                      width: `${Math.max(0, (segment.value / metrics.cycleLength) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="phase-summary highlight">
          <p className="panel-label">Goal Strategy</p>
          <div
            style={{
              display: 'flex',
              gap: '0.65rem',
              alignItems: 'center',
              marginBottom: '0.85rem',
            }}
          >
            <Target className="w-4 h-4 text-accent-primary" />
            <h3
              className="panel-title"
              style={{ margin: 0, fontSize: '1.15rem' }}
            >
              {goal === 'conceive'
                ? 'Conception Planning'
                : goal === 'avoid'
                  ? 'Pregnancy Prevention'
                  : 'Neutral Tracking'}
            </h3>
          </div>
          <p className="metric-helper">
            {goal === 'conceive'
              ? 'Ovulation can shift. Cervical mucus changes and ovulation tests can help refine the estimated timing.'
              : goal === 'avoid'
                ? 'Use reliable contraception throughout the cycle. Pregnancy is possible outside the estimated fertile window.'
                : 'Log symptoms and mood throughout the cycle to compare patterns in History.'}
          </p>
          <p className="field-label" style={{ marginTop: '1rem' }}>
            Cycle length · {metrics.cycleLength} days
          </p>
          <p className="metric-helper">
            Period · {metrics.bleedingDuration} days
            <br />
            Luteal phase · {metrics.lutealPhaseLength} days
          </p>
        </div>
      </div>
      {/* Charts Grid */}
      <div className="dashboard-grid">
        {/* Cycle History */}
        <div className="chart-card" tabIndex={-1} id="chart-0">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">
                {hasRealHistory ? 'Cycle length history' : 'Cycle breakdown'}
              </h3>
              <p className="chart-subtitle">
                {hasRealHistory
                  ? 'Recorded intervals of 21–40 days · gaps excluded'
                  : 'Estimated days by phase · add an earlier start for history'}
              </p>
            </div>
          </div>
          <div className="chart-wrapper">
            {hasRealHistory ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={historyData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 10 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border-subtle)"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                    domain={[0, 'auto']}
                  />
                  <RechartsTooltip
                    cursor={{ fill: 'var(--accent-soft)' }}
                    isAnimationActive={false}
                    wrapperStyle={{ pointerEvents: 'none', zIndex: 3 }}
                    content={({ active, payload }) => {
                      const item = payload?.[0]?.payload
                      if (!active || !item) return null
                      return (
                        <div className="length-tooltip">
                          <strong>{item.length} days</strong>
                          <span>{formatUtcDateLabel(item.start)}</span>
                          <span>to {formatUtcDateLabel(item.end)}</span>
                        </div>
                      )
                    }}
                  />
                  <Bar
                    dataKey="length"
                    name="Cycle length"
                    isAnimationActive={false}
                    activeBar={{ fill: 'var(--accent-primary)' }}
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  >
                    {historyData.map((_entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          index === historyData.length - 1
                            ? 'var(--accent-solid)'
                            : '#d47991'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <PhaseRing
                segments={reportPhaseSplit}
                length={metrics.cycleLength}
              />
            )}
          </div>
        </div>
        <section className="chart-card" id="chart-1" tabIndex={-1}>
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Symptom Frequency</h3>
              <p className="chart-subtitle">Based on saved daily entries</p>
            </div>
          </div>
          <SymptomChart entries={Object.values(logs)} />
        </section>
        <section
          className="chart-card chart-card-full system-browser"
          id="chart-2"
          tabIndex={-1}
        >
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Anatomy &amp; Systems</h3>
              <p className="chart-subtitle">
                Explore common changes by phase. Select a body system for
                details.
              </p>
            </div>
          </div>
          <div className="chart-tabs">
            {[
              ['menstruation', 'Menstrual'],
              ['follicular', 'Follicular'],
              ['ovulation', 'Ovulation'],
              ['luteal', 'Luteal'],
            ].map(([key, title]) => (
              <button
                key={key}
                aria-pressed={key === resolvedPhase}
                onClick={() => setSystemPhase(key)}
              >
                {title}
              </button>
            ))}
          </div>
          <SystemAnatomyTracker
            key={resolvedPhase}
            metrics={metrics}
            overridePhase={resolvedPhase}
          />
        </section>
        {/* Hormonal Area Chart */}
        <div className="chart-card chart-card-full" id="chart-3" tabIndex={-1}>
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Hormonal Profile Simulation</h3>
              <p className="chart-subtitle">
                Illustrative pattern in relative units. These curves do not
                measure your hormone levels.
              </p>
            </div>
          </div>
          <div className="chart-wrapper" style={{ minHeight: '320px' }}>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart
                data={activeHormoneData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                onMouseMove={handleHormoneMouseMove}
                onMouseLeave={handleHormoneMouseLeave}
              >
                <defs>
                  <linearGradient
                    id="colorEstrogen"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient
                    id="colorProgesterone"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#c026d3" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#c026d3" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-subtle)"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  dy={8}
                  minTickGap={24}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                />
                <RechartsTooltip
                  formatter={(value) => Math.round(Number(value))}
                  contentStyle={{
                    fontSize: 13,
                    background: 'var(--bg-card)',
                    borderRadius: 12,
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  wrapperStyle={{ fontWeight: 600, fontSize: '0.8125rem' }}
                />
                <Area
                  type="monotone"
                  dataKey="Estrogen"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorEstrogen)"
                  activeDot={{ r: 5, strokeWidth: 0, fill: '#0ea5e9' }}
                />
                <Area
                  type="monotone"
                  dataKey="Progesterone"
                  stroke="#c026d3"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorProgesterone)"
                  activeDot={{ r: 5, strokeWidth: 0, fill: '#c026d3' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
})
