import { useMemo, memo, useState, useCallback } from 'react';
import { CalendarDays, Clock3, MoonStar, Activity, Target, Dna, Info } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  AreaChart, Area, Legend
} from 'recharts';
import type { UserProfile, CycleMetrics } from '../types';
import { formatUtcDateLabel } from '../utils/calculator';
import { useAppStore } from '../store';
import SystemAnatomyTracker from './SystemAnatomyTracker';

import './PersonalDashboard.css';
import './LandingPage.css';

interface PersonalDashboardProps {
  userProfile: UserProfile | null;
  metrics: CycleMetrics;
  authMode: 'guest' | 'authenticated' | 'unauthenticated';
  goal: 'track' | 'conceive' | 'avoid';
  lastIntercourseDate?: string | null;
  qualityScore?: number;
  onInspectMetric?: (type: 'ovulation' | 'period' | 'quality' | 'phase') => void;
}

const CustomTooltip = memo(({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-chart-tooltip">
        <p className="tooltip-label">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={`item-${index}`} className="tooltip-value" style={{ color: entry.color }}>
            {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
});

const getBiologicalFact = (day: number, phase: string): string => {
  if (phase === 'menstruation') {
    if (day <= 2) return `Day ${day}: Estrogen and progesterone are at baseline. Uterine prostaglandins trigger shedding of the lining.`;
    return `Day ${day}: FSH is rising to recruit a new batch of ovarian follicles for the upcoming cycle.`;
  }
  if (phase === 'follicular') {
    return `Day ${day}: Estrogen is steadily rising as follicles mature, boosting serotonin, mental clarity, and focus.`;
  }
  if (phase === 'ovulation') {
    return `Day ${day}: Luteinizing Hormone (LH) is surging to trigger egg release. Peak fertile window.`;
  }
  if (day <= 21) {
    return `Day ${day}: Corpus luteum produces progesterone, providing natural stabilization and calming neurochemistry.`;
  }
  return `Day ${day}: Progesterone levels taper off in preparation for the next cycle reset.`;
};

export const PersonalDashboard = memo(function PersonalDashboard({ userProfile, metrics, authMode, goal, qualityScore = 0, onInspectMetric }: PersonalDashboardProps) {
  let displayName = "Ayana";
  if (userProfile?.name && userProfile.name.trim() !== '') {
    displayName = userProfile.name.trim().split(' ')[0];
  }

  const hour = new Date().getHours();
  let timeGreeting = 'Good morning';
  if (hour >= 12 && hour < 17) timeGreeting = 'Good afternoon';
  else if (hour >= 17) timeGreeting = 'Good evening';

  const greeting = authMode === 'guest' ? 'Welcome to Aura' : `${timeGreeting}, ${displayName}`;
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null);

  const activeHormoneData = useMemo(() => {
    const data = [];
    const cLength = metrics.cycleLength || 28;
    const ovDay = metrics.ovulationDay || 14;
    for (let d = 1; d <= cLength; d++) {
      const estrogen = 40 + 
        Math.max(0, 160 * Math.exp(-Math.pow(d - (ovDay - 1), 2) / 8)) + 
        Math.max(0, 50 * Math.exp(-Math.pow(d - (ovDay + 7), 2) / 18));
      const progesterone = d < ovDay ? 5 : 5 + Math.max(0, 95 * Math.exp(-Math.pow(d - (ovDay + 7), 2) / 20));
      data.push({ day: `Day ${d}`, dayIndex: d, Estrogen: estrogen, Progesterone: progesterone });
    }
    return data;
  }, [metrics.cycleLength, metrics.ovulationDay]);

  const reportPhaseSplit = useMemo(() => {
    const bleed = userProfile?.bleedingDuration || 5;
    const ov = metrics.ovulationDay || 14;
    const cLength = metrics.cycleLength || 28;
    
    return [
      { label: 'Menstruation', value: bleed, tone: 'bg-rose' },
      { label: 'Follicular', value: Math.max(1, ov - bleed - 2), tone: 'bg-cyan' },
      { label: 'Ovulation', value: 3, tone: 'bg-amber' },
      { label: 'Luteal', value: Math.max(1, cLength - (ov + 1)), tone: 'bg-fuchsia' }
    ];
  }, [metrics.cycleLength, metrics.ovulationDay, userProfile?.bleedingDuration]);

  const pastPeriodDates = useAppStore(state => state.pastPeriodDates);
  const historyData = useMemo(() => {
    if (!pastPeriodDates || pastPeriodDates.length < 2) return [];
    const sorted = [...pastPeriodDates].sort();
    const lengths = [];
    for (let i = 1; i < sorted.length; i++) {
      const d1 = new Date(sorted[i-1]);
      const d2 = new Date(sorted[i]);
      const diff = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
      if (diff >= 18 && diff <= 50) {
        lengths.push({
          month: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(d2),
          length: diff
        });
      }
    }
    return lengths.slice(-6);
  }, [pastPeriodDates]);

  const hasRealHistory = historyData.length >= 2;

  const mockSymptoms = useMemo(() => [
    { subject: 'Energy', frequency: metrics.currentPhase === 'follicular' || metrics.currentPhase === 'ovulation' ? 85 : 45 },
    { subject: 'Focus', frequency: metrics.currentPhase === 'follicular' ? 90 : 55 },
    { subject: 'Sleep', frequency: metrics.currentPhase === 'luteal' ? 80 : 60 },
    { subject: 'Cravings', frequency: metrics.currentPhase === 'luteal' ? 75 : 30 },
    { subject: 'Mood', frequency: metrics.currentPhase === 'ovulation' ? 95 : 65 },
    { subject: 'Cramps', frequency: metrics.currentPhase === 'menstruation' ? 80 : 15 }
  ], [metrics.currentPhase]);

  const currentPhaseSentence = useMemo(() => {
    switch (metrics.currentPhase) {
      case 'menstruation': return 'Low hormone baseline; prioritization of rest and hydration.';
      case 'follicular': return 'Rising estrogen levels; optimal for strength conditioning and focus.';
      case 'ovulation': return 'Peak estrogen and LH surge; heightened vitality and fertility.';
      case 'luteal': return 'Progesterone dominance; enhanced metabolic demand and restorative rest.';
      default: return 'Active monitoring and predictive tracking.';
    }
  }, [metrics.currentPhase]);

  const handleHormoneMouseMove = useCallback((state: any) => {
    if (state && state.activePayload && state.activePayload.length) {
      const dIndex = state.activePayload[0].payload.dayIndex;
      if (dIndex) {
        let p = 'luteal';
        const bleed = userProfile?.bleedingDuration || 5;
        const ov = metrics.ovulationDay || 14;
        if (dIndex <= bleed) p = 'menstruation';
        else if (dIndex < ov - 1) p = 'follicular';
        else if (dIndex <= ov + 1) p = 'ovulation';
        
        if (p !== hoveredPhase) {
          setHoveredPhase(p);
        }
      }
    }
  }, [userProfile?.bleedingDuration, metrics.ovulationDay, hoveredPhase]);

  const handleHormoneMouseLeave = useCallback(() => {
    setHoveredPhase(null);
  }, []);

  return (
    <div className="personal-dashboard-container">
      {/* Top Hero Section */}
      <div className="dashboard-top-section">
        <div className="dashboard-hero-content">
          <div className="dashboard-header-premium">
            <h2 className="dashboard-greeting-premium">
              {greeting}
            </h2>
            <p className="dashboard-subtitle-premium">Real-time biological intelligence & cycle synchronicity.</p>
          </div>

          <div className="bio-fact-card">
            <div className="bio-fact-header">
              <div className="bio-icon-badge">
                <Dna className="w-4 h-4 text-accent-primary" />
              </div>
              <h4 className="bio-fact-title">
                Biological Insight
              </h4>
            </div>
            <p className="bio-fact-quote">
              "{getBiologicalFact(metrics.cycleDay, metrics.currentPhase)}"
            </p>
          </div>
        </div>

        <div className="dashboard-hero-image">
          <div className="lp-3d-float">
            <div className="css-orb-container cycle-mode">
              <div className="css-orb-core"></div>
              <div className="css-orb-ring ring-1"></div>
              <div className="css-orb-ring ring-2"></div>
              <div className="css-orb-ring ring-3"></div>
              <div className="css-orb-particle p1"></div>
              <div className="css-orb-particle p2"></div>
              <div className="css-orb-particle p3"></div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="dashboard-kpi-row">
        <div className="kpi-card">
          <div className="kpi-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Clock3 className="w-4 h-4" />
              <span className="kpi-label">Cycle Status</span>
            </div>
          </div>
          <span className="kpi-value">Day {metrics.cycleDay} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>/ {metrics.cycleLength}</span></span>
          <span className="kpi-helper">{metrics.cycleStartIso === userProfile?.lastPeriodDate ? 'Active baseline' : 'Projected baseline'}</span>
        </div>
        
        <div className="kpi-card">
          <div className="kpi-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <CalendarDays className="w-4 h-4" />
              <span className="kpi-label">Active Phase</span>
            </div>
          </div>
          <span className="kpi-value" style={{ fontSize: '1.25rem' }}>{metrics.currentPhaseLabel}</span>
          <span className="kpi-helper">{currentPhaseSentence}</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Target className="w-4 h-4" />
              <span className="kpi-label">Ovulation</span>
            </div>
            {onInspectMetric && (
              <button className="btn-icon-sm" onClick={() => onInspectMetric('ovulation')} aria-label="Inspect ovulation">
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="kpi-value">{metrics.ovulationCountdown === 0 ? 'Today' : `${metrics.ovulationCountdown}d`}</span>
          <span className="kpi-helper">{`Peak release day ${metrics.ovulationDay}`}</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <MoonStar className="w-4 h-4" style={{ color: 'var(--tone-danger)' }} />
              <span className="kpi-label">Next Period Due</span>
            </div>
            {onInspectMetric && (
              <button className="btn-icon-sm" onClick={() => onInspectMetric('period')} aria-label="Inspect period">
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <span className="kpi-value" style={{ fontSize: '1.25rem' }}>{formatUtcDateLabel(metrics.nextPeriodIso)}</span>
          <span className="kpi-helper">{metrics.isOverdue ? 'Window closing' : `In ${metrics.nextPeriodCountdown} days`}</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Activity className="w-4 h-4" style={{ color: 'var(--tone-safe)' }} />
              <span className="kpi-label">Data Quality</span>
            </div>
            {onInspectMetric && (
              <button className="btn-icon-sm" onClick={() => onInspectMetric('quality')} aria-label="Inspect data quality">
                <Info className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.25rem' }}>
            <span className="kpi-value" style={{ color: 'var(--tone-safe)' }}>{qualityScore}</span>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 600 }}>/100</span>
          </div>
          <span className="kpi-helper">Model confidence</span>
        </div>
      </div>

      {/* 3-Column Section */}
      <div className="dashboard-content dashboard-3col-row">
        <div className="phase-summary highlight">
          <p className="panel-label">Phase Summary</p>
          <h3 className="panel-title">{metrics.currentPhaseLabel}</h3>
          <p className="metric-helper">Active cycle mapped using unified chronology. Provides consistent ovulation forecasting, fertile tracking, and period prediction.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '1rem' }}>
            <span className="badge">Fertile from Day {metrics.fertileWindowStart}</span>
            <span className="badge">Ovulation Day {metrics.ovulationDay}</span>
            <span className="badge">Length {metrics.cycleLength}d</span>
          </div>
        </div>

        <div className="phase-summary">
          <p className="panel-label">Phase Split</p>
          <div className="progress-container" style={{ marginTop: '0.75rem', gap: '0.85rem', display: 'flex', flexDirection: 'column' }}>
            {reportPhaseSplit.map((segment) => (
              <div key={segment.label}>
                <div className="progress-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label" style={{ fontSize: '0.8125rem' }}>{segment.label}</span>
                  <span className="field-helper">{segment.value} days</span>
                </div>
                <div className="progress-track" style={{ marginTop: '0.35rem', background: 'var(--bg-inset)', height: '6px', borderRadius: '4px', overflow: 'hidden' }}>
                  <div className={`progress-bar ${segment.tone}`} style={{ height: '100%', width: `${Math.max(8, (segment.value / metrics.cycleLength) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="phase-summary highlight">
          <p className="panel-label">Goal Strategy</p>
          <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', marginBottom: '0.85rem' }}>
            <Target className="w-4 h-4 text-accent-primary" />
            <h3 className="panel-title" style={{ margin: 0, fontSize: '1.15rem' }}>{goal === 'conceive' ? 'Conception Planning' : goal === 'avoid' ? 'Pregnancy Prevention' : 'Neutral Tracking'}</h3>
          </div>
          {goal === 'conceive' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <p className="field-label">Intercourse Timing</p>
                <p className="metric-helper">Target intercourse every 1-2 days during the fertile window up to peak day {metrics.ovulationDay}.</p>
              </div>
              <div>
                <p className="field-label">Basal Body Temperature</p>
                <p className="metric-helper">Track morning BBT. A sustained rise of 0.4°F confirms egg release.</p>
              </div>
            </div>
          )}
          {goal === 'avoid' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <p className="field-label">Abstinence Window</p>
                <p className="metric-helper">Sperm survives up to 5 days. Use barrier methods from Day {Math.max(1, metrics.fertileWindowStart - 1)} to Day {metrics.fertileWindowEnd + 1}.</p>
              </div>
              <div>
                <p className="field-label">Peak Risk Alert</p>
                <p className="metric-helper">Ovulation day ({metrics.ovulationDay}) presents the highest probability of conception.</p>
              </div>
            </div>
          )}
          {goal === 'track' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <p className="field-label">Baseline Mapping</p>
                <p className="metric-helper">Consistent logging of bleeding, mood, and symptoms trains your biological model.</p>
              </div>
              <div>
                <p className="field-label">Cycle Regularity</p>
                <p className="metric-helper">Track phase variations over time for clinical retrospective analysis.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="dashboard-grid">
        {/* Cycle History */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">{hasRealHistory ? 'Cycle History Variance' : 'Cycle Baseline Projection'}</h3>
              <p className="chart-subtitle">{hasRealHistory ? 'Recorded cycle lengths' : 'Standard 28-day model'}</p>
            </div>
          </div>
          <div className="chart-wrapper">
            {hasRealHistory ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={historyData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={[0, 'auto']} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar dataKey="length" radius={[4, 4, 0, 0]} maxBarSize={36}>
                    {historyData.map((_entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={index === historyData.length - 1 ? 'var(--accent-solid)' : 'var(--border-subtle)'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '280px', padding: '1.5rem', textAlign: 'center' }}>
                <CalendarDays className="w-10 h-10" style={{ color: 'var(--border-subtle)', marginBottom: '0.75rem' }} />
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: '280px', lineHeight: 1.5 }}>
                  Log past period dates in your Clinical Profile to generate variance graphs.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Symptom Radar */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Symptom Frequency</h3>
              <p className="chart-subtitle">Commonly logged symptoms</p>
            </div>
          </div>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart cx="50%" cy="50%" outerRadius="65%" data={mockSymptoms}>
                <PolarGrid stroke="var(--border-subtle)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-main)', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Radar
                  name="Frequency"
                  dataKey="frequency"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Anatomy & Systems Tracker */}
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Anatomy & Systems</h3>
              <p className="chart-subtitle">Active bodily phase response</p>
            </div>
          </div>
          <div className="chart-wrapper" style={{ padding: '0 0.5rem', height: '280px', overflowY: 'auto' }}>
            <SystemAnatomyTracker 
              metrics={metrics}
              overridePhase={hoveredPhase || undefined}
            />
          </div>
        </div>

        {/* Hormonal Area Chart */}
        <div className="chart-card chart-card-full">
          <div className="chart-header">
            <div>
              <h3 className="chart-title">Hormonal Profile Simulation</h3>
              <p className="chart-subtitle">Estimated hormone levels across an active menstrual cycle</p>
            </div>
          </div>
          <div className="chart-wrapper" style={{ minHeight: '320px' }}>
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart 
                data={activeHormoneData as any[]} 
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                onMouseMove={handleHormoneMouseMove}
                onMouseLeave={handleHormoneMouseLeave}
              >
                <defs>
                  <linearGradient id="colorEstrogen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02}/>
                  </linearGradient>
                  <linearGradient id="colorProgesterone" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#c026d3" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#c026d3" stopOpacity={0.02}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} dy={8} minTickGap={24} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontWeight: 600, fontSize: '0.8125rem' }}/>
                <Area type="monotone" dataKey="Estrogen" stroke="#0ea5e9" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEstrogen)" activeDot={{ r: 5, strokeWidth: 0, fill: '#0ea5e9' }} />
                <Area type="monotone" dataKey="Progesterone" stroke="#c026d3" strokeWidth={2.5} fillOpacity={1} fill="url(#colorProgesterone)" activeDot={{ r: 5, strokeWidth: 0, fill: '#c026d3' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
});
