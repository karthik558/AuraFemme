import React, { useRef, useState, useMemo } from 'react';
import { Download, Activity, ListChecks, CalendarDays } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area, ReferenceLine } from 'recharts';
import type { CaseStudyResult, DailyLog, UserProfile, CycleDayInfo } from '../types';
import { formatUtcDateLabel } from '../utils/calculator';
import auraLogo from '../assets/icon-color.png';
import { useAppStore } from '../store';
import { t, languageNames } from '../utils/translations';
import type { SupportedLanguage } from '../utils/translations';

interface ReportExportProps {
  metrics: any;
  cycleLength: number;
  lutealPhaseLength: number;
  userName: string;
  caseStudy?: CaseStudyResult | null;
  logs?: Record<string, DailyLog>;
  userProfile?: UserProfile | null;
  days?: CycleDayInfo[];
}

export const ReportExport = React.memo(function ReportExport({ metrics, cycleLength, lutealPhaseLength, userName, caseStudy, logs = {}, days = [] }: ReportExportProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [lang, setLang] = useState<SupportedLanguage>('en');
  const accountId = useAppStore(state => state.accountId);

  // Configuration Toggles
  const [includeSafety, setIncludeSafety] = useState(true);
  const [includeAnalytics, setIncludeAnalytics] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeHormone, setIncludeHormone] = useState(true);
  const [includeFullData, setIncludeFullData] = useState(false);

  const auraId = useMemo(() => {
    if (accountId && accountId !== 'guest') {
      let hash = 0;
      for (let i = 0; i < accountId.length; i++) {
        hash = (hash << 5) - hash + accountId.charCodeAt(i);
        hash = hash & hash;
      }
      return `AF-${Math.abs(hash).toString().substring(0, 4).padStart(4, '0')}`;
    }
    return 'AF-GUEST';
  }, [accountId]);

  // Group days into cycles
  const cycles = useMemo(() => {
    if (!days || days.length === 0) return [];
    
    const result: { startIso: string; days: CycleDayInfo[] }[] = [];
    let currentChunk: CycleDayInfo[] = [];

    days.forEach((d) => {
      if (d.cycleDay === 1 && currentChunk.length > 0) {
        result.push({ startIso: currentChunk[0].dateIso, days: currentChunk });
        currentChunk = [];
      }
      currentChunk.push(d);
    });

    if (currentChunk.length > 0) {
      result.push({ startIso: currentChunk[0].dateIso, days: currentChunk });
    }

    return result.reverse(); // Newest first
  }, [days]);

  // Selected cycles to include in PDF (default to the current/active cycle only)
  const currentCycleStart = metrics.cycleStartIso;
  const [selectedCycleIsos, setSelectedCycleIsos] = useState<string[]>(() => {
    return currentCycleStart ? [currentCycleStart] : (cycles[0] ? [cycles[0].startIso] : []);
  });

  const toggleCycle = (startIso: string) => {
    setSelectedCycleIsos(prev => 
      prev.includes(startIso) ? prev.filter(iso => iso !== startIso) : [...prev, startIso]
    );
  };

  const handleExportPDF = async () => {
    if (!reportRef.current) return;
    setIsExporting(true);

    try {
      // Temporarily expand height & adjust width for a clean render
      const element = reportRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 2, // High resolution
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1024,
        onclone: (clonedDoc) => {
          // Fix SVG transform/path rendering issues in html2canvas
          const el = clonedDoc.getElementById('pdf-report-container');
          if (el) {
            el.style.display = 'block';
            el.style.visibility = 'visible';
            el.style.position = 'relative';
            el.style.width = '800px';
            el.style.margin = '0 auto';
            el.style.padding = '30px';
            el.style.background = '#ffffff';
            el.style.color = '#000000';
            
            // Remove dark mode classes/vars in the cloned node to enforce clean print styles
            el.querySelectorAll('*').forEach((node: any) => {
              node.style.fontFamily = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              // Convert text colors if they use variables
              const computed = window.getComputedStyle(node);
              if (computed.color.includes('var(') || computed.color === 'rgb(255, 255, 255)') {
                node.style.color = '#1f2937';
              }
            });
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      
      // Calculate PDF dimensions (A4 portrait)
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgWidth = pdfWidth - 20; // 10mm margin on left and right
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 10; // 10mm top margin

      // Multi-page slicing if content exceeds single page
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= (pdfHeight - 20);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + 10;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= (pdfHeight - 20);
      }

      // Format filename: FirstName-Aura-Report-YYYY-MM-DD-HH-mm.pdf
      const firstName = (userName || 'User').trim().split(' ')[0].replace(/[^a-zA-Z0-9]/g, '');
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const timeStr = `${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
      
      pdf.save(`${firstName}-Aura-Report-${dateStr}-${timeStr}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const activeCycleLength = caseStudy ? caseStudy.input.cycleLength : cycleLength;
  const activeLuteal = caseStudy ? caseStudy.input.lutealPhaseLength : lutealPhaseLength;

  // Generate mock hormone data over the cycle length
  const hormoneData = Array.from({ length: activeCycleLength }, (_, i) => {
    const day = i + 1;
    const ovulationDay = activeCycleLength - activeLuteal;
    
    // Standard mock curves for visual representation
    const estrogen = 50 + 
      Math.max(0, 150 * Math.exp(-Math.pow(day - (ovulationDay - 1), 2) / 10)) + 
      Math.max(0, 60 * Math.exp(-Math.pow(day - (ovulationDay + 7), 2) / 20));
      
    const progesterone = day < ovulationDay ? 5 : 
      5 + Math.max(0, 100 * Math.exp(-Math.pow(day - (ovulationDay + 7), 2) / 25));
      
    const lh = 5 + Math.max(0, 200 * Math.exp(-Math.pow(day - ovulationDay, 2) / 2));

    return {
      day,
      Estrogen: Math.round(estrogen),
      Progesterone: Math.round(progesterone),
      LH: Math.round(lh)
    };
  });

  const riskSummaryText = caseStudy ? t(lang, `risk_${caseStudy.riskLevel}`) : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', width: '100%', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* Control Panel Glass Card */}
      <div className="glass-card" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700, color: 'var(--text-strong)' }}>
              {t(lang, 'export_title')}
            </h3>
            <p style={{ margin: '0.25rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              {t(lang, 'export_subtitle')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Language Switcher */}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as SupportedLanguage)}
              style={{
                background: 'var(--bg-inset)',
                color: 'var(--text-strong)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '8px',
                padding: '0.6rem 1rem',
                fontSize: '0.9rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              {Object.entries(languageNames).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
              ))}
            </select>

            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="btn btn-primary"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1.5rem',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: isExporting ? 'not-allowed' : 'pointer',
                opacity: isExporting ? 0.7 : 1
              }}
            >
              <Download size={18} />
              {isExporting ? t(lang, 'generating_pdf') : t(lang, 'download_pdf')}
            </button>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '0.5rem 0' }} />

        {/* Configuration Toggles Grid */}
        <div className="report-config-grid">
          <label className="report-config-item">
            <span className="report-config-label">{t(lang, 'toggle_safety')}</span>
            <div className="toggle-switch">
              <input type="checkbox" checked={includeSafety} onChange={e => setIncludeSafety(e.target.checked)} />
              <span className="toggle-slider"></span>
            </div>
          </label>

          <label className="report-config-item">
            <span className="report-config-label">{t(lang, 'toggle_analytics')}</span>
            <div className="toggle-switch">
              <input type="checkbox" checked={includeAnalytics} onChange={e => setIncludeAnalytics(e.target.checked)} />
              <span className="toggle-slider"></span>
            </div>
          </label>

          <label className="report-config-item">
            <span className="report-config-label">{t(lang, 'toggle_hormones')}</span>
            <div className="toggle-switch">
              <input type="checkbox" checked={includeHormone} onChange={e => setIncludeHormone(e.target.checked)} />
              <span className="toggle-slider"></span>
            </div>
          </label>

          <label className="report-config-item">
            <span className="report-config-label">{t(lang, 'toggle_notes')}</span>
            <div className="toggle-switch">
              <input type="checkbox" checked={includeNotes} onChange={e => setIncludeNotes(e.target.checked)} />
              <span className="toggle-slider"></span>
            </div>
          </label>

          <label className="report-config-item" style={{ gridColumn: '1 / -1', background: 'var(--accent-soft)', borderColor: 'var(--border-highlight)' }}>
            <span className="report-config-label" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{t(lang, 'toggle_full_data')}</span>
            <div className="toggle-switch">
              <input type="checkbox" checked={includeFullData} onChange={e => {
                setIncludeFullData(e.target.checked);
                if (e.target.checked) setIncludeNotes(false);
              }} />
              <span className="toggle-slider"></span>
            </div>
          </label>

          {cycles.length > 0 && (
            <div className="report-config-item" style={{ gridColumn: '1 / -1', background: 'var(--accent-soft)', borderColor: 'var(--border-highlight)', display: 'block', padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '15px' }}>
                <CalendarDays size={18} style={{ color: 'var(--accent-primary)' }} />
                <span style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--accent-primary)' }}>
                  {t(lang, 'cycle_map')} Selection
                </span>
              </div>
              
              <div style={{ 
                display: 'flex', 
                gap: '12px', 
                overflowX: 'auto',
                paddingBottom: '10px',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'thin'
              }}>
                {cycles.map(c => {
                  const isSelected = selectedCycleIsos.includes(c.startIso);
                  let title = c.startIso === currentCycleStart ? t(lang, 'current_cycle') : t(lang, 'past_cycle');
                  let dateStr = formatUtcDateLabel(c.startIso);
                  
                  return (
                    <button 
                      key={c.startIso}
                      onClick={() => toggleCycle(c.startIso)}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '8px',
                        border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                        background: isSelected ? 'var(--accent-soft)' : 'var(--bg-inset)',
                        color: isSelected ? 'var(--accent-primary)' : 'var(--text-main)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '4px',
                        minWidth: '160px',
                        textAlign: 'left',
                        transition: 'all 0.2s ease',
                        flexShrink: 0
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>{title}</span>
                        <div style={{ 
                          width: '14px', 
                          height: '14px', 
                          borderRadius: '3px', 
                          border: isSelected ? 'none' : '1px solid var(--text-muted)',
                          background: isSelected ? 'var(--accent-primary)' : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'white',
                          fontSize: '10px'
                        }}>
                          {isSelected && '✓'}
                        </div>
                      </div>
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>{dateStr}</span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.days.length} {t(lang, 'days')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Printable Document Preview Area */}
      <div
        id="pdf-report-container"
        ref={reportRef}
        style={{
          background: 'var(--panel-bg)',
          color: 'var(--text-main)',
          padding: 'clamp(15px, 5vw, 40px)',
          borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          width: '100%',
          maxWidth: '800px',
          minWidth: 0,
          boxSizing: 'border-box',
          margin: '0 auto',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: 'Inter, system-ui, sans-serif'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '2px solid var(--border-subtle)', paddingBottom: '20px', marginBottom: '30px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <img src={auraLogo} alt="Aura Femme Logo" style={{ height: '48px', width: 'auto', filter: 'drop-shadow(0 4px 8px rgba(197, 34, 51, 0.3))' }} />
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: 'var(--text-muted)' }}>{t(lang, 'user')}: <strong style={{ color: 'var(--text-strong)' }}>{userName}</strong></p>
            <p style={{ margin: '0 0 5px 0', fontSize: '14px', color: 'var(--text-muted)' }}>{t(lang, 'generated')}: <strong style={{ color: 'var(--text-strong)' }}>{new Date().toLocaleString()}</strong></p>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)' }}>{t(lang, 'aura_id')}: <strong style={{ color: 'var(--text-strong)' }}>{auraId}</strong></p>
          </div>
        </div>

        {/* Patient/Filter Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: '15px', marginBottom: '30px' }}>
          <div style={{ background: 'var(--bg-inset)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t(lang, 'last_period')}</p>
            <p style={{ margin: '5px 0 0', fontSize: '15px', fontWeight: 600, color: 'var(--accent-primary)' }}>{metrics.cycleStartIso ? formatUtcDateLabel(metrics.cycleStartIso) : '-'}</p>
          </div>
          <div style={{ background: 'var(--bg-inset)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t(lang, 'next_period_short')}</p>
            <p style={{ margin: '5px 0 0', fontSize: '15px', fontWeight: 600, color: 'var(--text-strong)' }}>{metrics.nextPeriodIso ? formatUtcDateLabel(metrics.nextPeriodIso) : '-'}</p>
          </div>
          <div style={{ background: 'var(--bg-inset)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t(lang, 'phase_split')}</p>
            <p style={{ margin: '5px 0 0', fontSize: '15px', fontWeight: 600, color: 'var(--text-strong)', textTransform: 'capitalize' }}>
              {metrics.currentPhaseLabel} ({t(lang, 'day_label')} {metrics.cycleDay})
            </p>
          </div>
          <div style={{ background: 'var(--bg-inset)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{t(lang, 'ovulation_day')}</p>
            <p style={{ margin: '5px 0 0', fontSize: '15px', fontWeight: 600, color: 'var(--text-strong)' }}>{t(lang, 'day_label')} {metrics.ovulationDay}</p>
          </div>
        </div>

        {/* Calendar Grid Visual */}
        {selectedCycleIsos.length > 0 && (
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '18px', margin: '0 0 15px 0', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', color: 'var(--text-strong)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CalendarDays size={18} style={{ color: 'var(--accent-primary)' }} />
              {t(lang, 'cycle_map')}
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {cycles.filter(c => selectedCycleIsos.includes(c.startIso)).map(c => (
                <div key={c.startIso}>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)', margin: '0 0 8px 0' }}>
                    {c.startIso === currentCycleStart ? t(lang, 'current_cycle') : `${t(lang, 'cycle_map')} (${formatUtcDateLabel(c.startIso)})`}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {c.days.map((day) => {
                      let bg = 'rgba(150,150,150,0.1)';
                      let color = 'var(--text-muted)';
                      if (day.phase === 'menstruation') { bg = 'rgba(225, 29, 72, 0.15)'; color = '#e11d48'; }
                      else if (day.phase === 'follicular') { bg = 'rgba(8, 145, 178, 0.15)'; color = '#06b6d4'; }
                      else if (day.phase === 'ovulation') { bg = 'rgba(217, 119, 6, 0.15)'; color = '#f59e0b'; }
                      else if (day.phase === 'luteal') { bg = 'rgba(192, 38, 211, 0.15)'; color = '#d946ef'; }

                      return (
                        <div key={day.cycleDay} style={{
                          width: '32px', height: '32px', borderRadius: '6px', 
                          background: bg, color: color, 
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: '12px', fontWeight: 600,
                          border: metrics.cycleDay === day.cycleDay && day.dateIso === metrics.todayIso ? `2px solid ${color}` : '1px solid transparent',
                          boxShadow: metrics.cycleDay === day.cycleDay && day.dateIso === metrics.todayIso ? `0 0 0 2px white, 0 0 0 4px ${color}` : 'none'
                        }}>
                          {parseInt(day.dateIso.split('-')[2], 10)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '15px', marginTop: '15px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 500 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(225, 29, 72, 0.15)' }}></div> {t(lang, 'bleeding')}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(8, 145, 178, 0.15)' }}></div> {t(lang, 'follicular')}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(217, 119, 6, 0.15)' }}></div> {t(lang, 'fertile')}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(192, 38, 211, 0.15)' }}></div> {t(lang, 'luteal')}</span>
            </div>
          </div>
        )}

        {/* Cycle Analysis */}
        {includeSafety && (
          <>
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-strong)' }}>
              <Activity size={18} style={{ color: 'var(--accent-primary)' }} />
              {caseStudy ? t(lang, 'safety_case_study') : t(lang, 'active_cycle_analysis')}
            </h2>
            
            {caseStudy && (
               <>
                 <div style={{ padding: '15px', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px', marginBottom: '20px', borderLeft: '4px solid var(--accent-primary)', wordBreak: 'break-word', color: 'var(--text-main)' }}>
                    <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.6' }}><strong>{t(lang, 'summary')}:</strong> {riskSummaryText}</p>
                 </div>

                 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px', marginBottom: '30px' }}>
                    <div style={{ background: 'var(--bg-inset)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>{t(lang, 'risk_score')}</p>
                      <p style={{ margin: '4px 0 0', fontSize: '16px', fontWeight: 600, color: 'var(--text-strong)' }}>{caseStudy.riskLabel}</p>
                    </div>
                    <div style={{ background: 'var(--bg-inset)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>{t(lang, 'confidence')}</p>
                      <p style={{ margin: '4px 0 0', fontSize: '16px', fontWeight: 600, color: 'var(--text-strong)' }}>{(caseStudy.confidence * 100).toFixed(0)}%</p>
                    </div>
                    <div style={{ background: 'var(--bg-inset)', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                      <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-muted)' }}>{t(lang, 'event_day')}</p>
                      <p style={{ margin: '4px 0 0', fontSize: '16px', fontWeight: 600, color: 'var(--text-strong)' }}>{t(lang, 'day_label')} {caseStudy.intercourseCycleDay}</p>
                    </div>
                 </div>
               </>
            )}

            {!caseStudy && (
              <div style={{ marginBottom: '30px', background: 'var(--bg-inset)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.6', color: 'var(--text-main)' }}>
                  {t(lang, 'model_shows_regular')} <strong>{cycleLength} {t(lang, 'days')}</strong> {t(lang, 'with_luteal')} <strong>{lutealPhaseLength} {t(lang, 'days')}</strong>.
                  {t(lang, 'ovulation_est')} <strong>{t(lang, 'day_label')} {metrics.ovulationDay}</strong>, {t(lang, 'fertile_range')} <strong>{t(lang, 'day_label')} {metrics.fertileWindowStart} - {t(lang, 'day_label')} {metrics.fertileWindowEnd}</strong>.
                </p>
              </div>
            )}
          </>
        )}

        {/* Analytics Risk Curve */}
        {includeAnalytics && caseStudy && (
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', marginBottom: '20px', color: 'var(--text-strong)' }}>{t(lang, 'risk_curve_model')}</h2>
            <div style={{ width: '100%', height: '220px', minWidth: 0, minHeight: 0, background: 'var(--bg-inset)', borderRadius: '8px', padding: '10px', border: '1px solid var(--border-subtle)' }}>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart 
                  data={Array.from({ length: caseStudy.input.cycleLength }, (_, i) => {
                    const day = i + 1;
                    const daysBeforeOv = caseStudy.ovulationDay - day;
                    let prob = 0.01;
                    if (daysBeforeOv === 0) prob = 0.33;
                    else if (daysBeforeOv === 1) prob = 0.31;
                    else if (daysBeforeOv === 2) prob = 0.27;
                    else if (daysBeforeOv === 3) prob = 0.16;
                    else if (daysBeforeOv === 4) prob = 0.14;
                    else if (daysBeforeOv === 5) prob = 0.10;
                    else if (daysBeforeOv === -1) prob = 0.08;
                    return {
                      day,
                      probability: Math.round(prob * 100),
                      isEvent: day === caseStudy.intercourseCycleDay
                    };
                  })} 
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="probGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-primary)" stopOpacity={0.8}/>
                      <stop offset="95%" stopColor="var(--accent-primary)" stopOpacity={0.1}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" vertical={false} />
                  <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} domain={[0, 40]} unit="%" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-subtle)', borderRadius: '8px' }}
                    formatter={(value: any) => [`${value}%`, t(lang, 'probability')]}
                    labelFormatter={(label) => `${t(lang, 'day_label')} ${label}`}
                  />
                  <ReferenceLine x={caseStudy.ovulationDay} stroke="var(--text-muted)" strokeDasharray="3 3" label={{ value: 'Ovulation', fill: 'var(--text-muted)', fontSize: 10, position: 'top' }} />
                  {caseStudy.intercourseCycleDay && (
                    <ReferenceLine x={caseStudy.intercourseCycleDay} stroke="var(--tone-danger)" strokeWidth={2} label={{ value: 'Intercourse', fill: 'var(--tone-danger)', fontSize: 10, position: 'insideTopLeft' }} />
                  )}
                  <Area type="monotone" dataKey="probability" stroke="var(--accent-primary)" fillOpacity={1} fill="url(#probGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Detailed Timeline Table */}
        {includeSafety && caseStudy && (
          <div style={{ marginBottom: '40px' }}>
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', marginBottom: '20px', color: 'var(--text-strong)' }}>{t(lang, 'chronological_timeline')}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {caseStudy.timeline.map((item, index) => (
                <div key={index} style={{ display: 'flex', gap: '15px', padding: '12px', background: 'var(--bg-inset)', borderRadius: '8px', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ minWidth: '70px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)' }}>{t(lang, 'day_label')} {item.cycleDay}</span>
                    <p style={{ margin: '2px 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>{formatUtcDateLabel(item.dateIso)}</p>
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-strong)' }}>{item.title}</p>
                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Logged Symptoms & Mood (Filtered or Full) */}
        {(includeNotes || includeFullData) && (
          <>
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-strong)' }}>
              <ListChecks size={18} style={{ color: 'var(--accent-primary)' }} />
              {includeFullData ? t(lang, 'full_data_history') : t(lang, 'logged_symptoms_notes')}
            </h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '40px', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px' }}>{t(lang, 'date')}</th>
                  <th style={{ padding: '10px' }}>{t(lang, 'mood')}</th>
                  <th style={{ padding: '10px' }}>{t(lang, 'symptoms')}</th>
                  <th style={{ padding: '10px' }}>{t(lang, 'notes')}</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(logs)
                  .filter(l => includeFullData ? true : (l.notes || l.symptoms.length > 0 || l.mood))
                  .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
                  .map((log) => (
                  <tr key={log.dateIso} style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-main)' }}>
                    <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>{formatUtcDateLabel(log.dateIso)}</td>
                    <td style={{ padding: '10px' }}>{log.mood || '-'}</td>
                    <td style={{ padding: '10px' }}>{log.symptoms.length > 0 ? log.symptoms.join(', ') : '-'}</td>
                    <td style={{ padding: '10px' }}>{log.notes || '-'}</td>
                  </tr>
                ))}
                {Object.keys(logs).length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '15px', textAlign: 'center', color: 'var(--text-muted)', fontStyle: 'italic' }}>{t(lang, 'no_symptoms_logged')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </>
        )}

        {/* Clinical Graph */}
        {includeHormone && (
          <>
            <h2 style={{ fontSize: '18px', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '10px', marginBottom: '20px', color: 'var(--text-strong)' }}>{t(lang, 'endocrine_profile_model')}</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '20px' }}>
              {t(lang, 'endocrine_desc_cycle_1')}{activeCycleLength}{t(lang, 'endocrine_desc_cycle_2')}{activeLuteal}{t(lang, 'endocrine_desc_cycle_3')}
            </p>
            
            <div style={{ width: '100%', height: '350px', minWidth: 0, minHeight: 0, marginBottom: '40px', background: 'var(--bg-inset)', borderRadius: '12px', padding: '15px', border: '1px solid var(--border-subtle)' }}>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={hormoneData as any[]} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(150,150,150,0.15)" vertical={false} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--panel-bg)', borderColor: 'var(--border-subtle)', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    itemStyle={{ color: 'var(--text-strong)', fontWeight: 600 }}
                    labelStyle={{ color: 'var(--text-muted)', marginBottom: '0.25rem' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '20px', color: 'var(--text-muted)' }} />
                  <Line type="monotone" dataKey="Estrogen" name={t(lang, 'estrogen')} stroke="#06b6d4" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="Progesterone" name={t(lang, 'progesterone')} stroke="#d946ef" strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="LH" name={t(lang, 'lh')} stroke="#f59e0b" strokeWidth={3} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}

        {/* Medical Disclaimer */}
        <div style={{ background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', padding: '15px', borderRadius: '8px', marginBottom: '20px' }}>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--warning)', lineHeight: 1.5 }}>
            <strong>{t(lang, 'clinical_disclaimer_title')}</strong> {t(lang, 'clinical_disclaimer')}
          </p>
        </div>

        {/* Footer Note */}
        <div style={{ marginTop: '40px', paddingTop: '20px', borderTop: '1px solid var(--border-subtle)', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>{t(lang, 'footer_note')}</p>
        </div>
      </div>
    </div>
  );
});
