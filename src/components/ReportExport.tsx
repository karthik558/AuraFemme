import { Choice } from './Controls'
import logo from '../assets/icon-color.png'
import { hormoneIllustration } from '../utils/hormones'
import './ReportExport.css'
import { useRef, useState } from 'react'
import { Download } from 'lucide-react'
import {
  addUtcDays,
  dayInfo,
  formatUtcDateLabel as label,
  diffUtcDays,
  type Metrics,
} from '../utils/calculator'
import { languageNames, t, type SupportedLanguage } from '../utils/translations'
import { useAppStore } from '../store'

export default function ReportExport({
  metrics: m,
  date,
}: {
  metrics: Metrics
  date: string
}) {
  const { logs, pastPeriodDates, userProfile, addToast } = useAppStore()
  const [lang, setLang] = useState<SupportedLanguage>('en')
  const [notes, setNotes] = useState(false)
  const [analysis, setAnalysis] = useState(true)
  const [hormone, setHormone] = useState(true)
  const [maps, setMaps] = useState(true)
  const [timing, setTiming] = useState(Boolean(date))
  const [selected, setSelected] = useState([m.lastPeriodDate])
  const [busy, setBusy] = useState(false)
  const doc = useRef<HTMLDivElement>(null)
  const starts = [m.lastPeriodDate, ...pastPeriodDates.slice().reverse()]
  const entries = Object.values(logs)
    .filter((l) => selected.includes(starts.find((d) => d <= l.dateIso) ?? ''))
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
  const symptoms = entries.flatMap((l) => l.symptoms)
  const info = date ? dayInfo(date, m, pastPeriodDates) : null
  const tr = (key: string) => t(lang, key)
  async function download() {
    setBusy(true)
    try {
      const [{ default: capture }, { jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])
      const pdf = new jsPDF()
      await document.fonts.ready
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const blocks = Array.from(doc.current!.children)
      let y = 12
      for (const block of blocks) {
        const canvas = await capture(block as HTMLElement, {
          scale: 2,
          backgroundColor: '#ffffff',
          logging: false,
        })
        const scale = 186 / canvas.width
        const height = canvas.height * scale
        if (y + height > 285 && y > 12) {
          pdf.addPage()
          y = 12
        }
        const pagePixels = Math.floor(273 / scale)
        for (let top = 0; top < canvas.height; top += pagePixels) {
          if (top) {
            pdf.addPage()
            y = 12
          }
          const slice = document.createElement('canvas')
          slice.width = canvas.width
          slice.height = Math.min(pagePixels, canvas.height - top)
          slice.getContext('2d')!.drawImage(canvas, 0, -top)
          pdf.addImage(
            slice,
            'PNG',
            12,
            y,
            186,
            slice.height * scale,
            undefined,
            'FAST',
          )
          y += slice.height * scale
        }
      }
      for (let page = 1; page <= pdf.getNumberOfPages(); page++) {
        pdf.setPage(page)
        pdf.setDrawColor(231, 209, 214).line(12, 287, 198, 287)
        pdf.setTextColor(115, 84, 92).setFontSize(8)
        pdf.text('Personal health record   /   ' + label(m.todayIso), 12, 292)
        pdf.text(page + ' / ' + pdf.getNumberOfPages(), 198, 292, {
          align: 'right',
        })
      }
      pdf.save('Aura-Femme-' + m.todayIso + '.pdf')
    } catch {
      addToast('Could not generate PDF. Try fewer entries.', 'error')
    } finally {
      setBusy(false)
    }
  }
  const graph = hormoneIllustration(m)
  const curve = (key: 'Estrogen' | 'Progesterone') =>
    graph
      .map((v, i) =>
        [10 + (660 * i) / (graph.length - 1), 138 - v[key] * 0.59].join(','),
      )
      .join(' ')
  const documentBody = (
    <>
      <section className="report-head">
        <img src={logo} alt="Aura Femme" />
        <div>
          <h2>{tr('clinical_cycle_report')}</h2>
          {userProfile?.name || 'Sample'} · {label(m.todayIso)}
        </div>
      </section>
      <section>
        <div className="report-stats">
          {[
            [tr('last_period'), label(m.lastPeriodDate)],
            [tr('cycle_day'), m.cycleDay + ' / ' + m.cycleLength],
            [tr('next_period'), label(m.nextPeriodIso)],
            [tr('ovulation_day'), label(m.ovulationIso)],
          ].map(([title, value]) => (
            <div key={title}>
              <small>{title}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className="report-range">
          <strong>{tr('fertile')}</strong> · {label(m.fertileStart)} –{' '}
          {label(m.fertileEnd)}
        </div>
        <small>
          Calendar estimates only. Do not use for contraception or diagnosis.
        </small>
      </section>
      {timing && info && (
        <section>
          <h3>
            {tr('intercourse_date')} · {label(date)}
          </h3>
          {info.phase === 'Phase unknown'
            ? 'Unknown'
            : info.fertile
              ? 'Inside estimated window'
              : 'Outside estimated window'}{' '}
          · {tr('cycle_day')} {info.day}
        </section>
      )}
      {maps &&
        starts
          .filter((d) => selected.includes(d))
          .map((d) => {
            const length =
              d === m.lastPeriodDate
                ? m.cycleLength
                : diffUtcDays(starts[starts.indexOf(d) - 1], d)
            if (length > 40)
              return (
                <section key={d}>
                  <h3>
                    {label(d)} – {label(addUtcDays(d, length))}
                  </h3>
                  <p>
                    {length} days between recorded starts. A cycle map is
                    unavailable because dates may be missing.
                  </p>
                </section>
              )
            return (
              <section key={d}>
                <h3>
                  {tr('cycle_map')} · {label(d)}
                </h3>
                <div className="report-map">
                  {Array.from({ length: Math.min(40, length) }, (_, i) => {
                    const iso = addUtcDays(d, i),
                      day = dayInfo(iso, m, pastPeriodDates)
                    return (
                      <span
                        key={iso}
                        className={
                          (day?.bleeding
                            ? day.fertile
                              ? 'flow overlap'
                              : 'flow'
                            : day?.fertile
                              ? 'window'
                              : day?.phase === 'Follicular'
                                ? 'early'
                                : day?.phase === 'Luteal'
                                  ? 'late'
                                  : '') + (logs[iso] ? ' marked' : '')
                        }
                      >
                        {i + 1}
                      </span>
                    )
                  })}
                </div>
                <div className="map-key">
                  {[
                    ['flow', 'bleeding'],
                    ['early', 'follicular'],
                    ['window', 'fertile'],
                    ['late', 'luteal'],
                  ].map(([key, title]) => (
                    <small key={key}>
                      <i className={key} />
                      {tr(title)}
                    </small>
                  ))}
                  <small>Underline · entry</small>
                </div>
              </section>
            )
          })}
      {hormone && (
        <section>
          <h3>{tr('endocrine_profile_model')}</h3>
          <svg
            viewBox="0 0 680 165"
            role="img"
            aria-label="Illustrative hormone pattern"
          >
            {[20, 60, 100, 140].map((y) => (
              <path key={y} d={'M10 ' + y + ' H670'} stroke="#eadfe3" />
            ))}
            <polyline
              points={curve('Estrogen')}
              fill="none"
              stroke="#ba3455"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polyline
              points={curve('Progesterone')}
              fill="none"
              stroke="#6654b7"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {[1, m.ovulationDay, m.cycleLength].map((d) => (
              <text
                key={d}
                x={10 + (660 * (d - 1)) / (m.cycleLength - 1)}
                y="160"
                fontSize="14"
                textAnchor="middle"
              >
                {d}
              </text>
            ))}
          </svg>
          <div className="map-key">
            <b style={{ color: '#ba3455' }}>{tr('estrogen')}</b>
            <b style={{ color: '#6654b7' }}>{tr('progesterone')}</b>
          </div>
          <small>
            Illustrative relative levels by cycle day. No hormone measurements
            were taken.
          </small>
        </section>
      )}
      <section>
        <h3>
          {tr('total_logs')} · {entries.length}
        </h3>
        {analysis && (
          <div className="report-counts">
            {Array.from(new Set(symptoms)).map((sym) => (
              <strong key={sym}>
                {sym} × {symptoms.filter((s) => s === sym).length}
              </strong>
            ))}
          </div>
        )}
      </section>
      {entries.map((l) => (
        <section key={l.dateIso} className="report-log">
          <strong>{label(l.dateIso)}</strong>
          <div>
            {[l.mood, ...l.symptoms].filter(Boolean).join(' · ')}
            {notes && <p>{l.notes}</p>}
          </div>
        </section>
      ))}
    </>
  )
  return (
    <div className="reports">
      <fieldset className="sheet stack" disabled={busy}>
        <h2>Report options</h2>
        <Choice
          label="Report language"
          value={lang}
          onChange={(v) => setLang(v as SupportedLanguage)}
          options={Object.entries(languageNames).map(([value, label]) => ({
            value,
            label,
          }))}
        />
        <p>Choose cycles to include alongside your current estimates.</p>
        <div className="cycle-options">
          {starts.map((d, i) => (
            <label key={d}>
              <input
                type="checkbox"
                checked={selected.includes(d)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, d]
                      : selected.filter((v) => v !== d),
                  )
                }
              />
              {label(d)} ·{' '}
              {i
                ? diffUtcDays(starts[i - 1], d) +
                  ' ' +
                  tr('days') +
                  (diffUtcDays(starts[i - 1], d) > 40 ? ' between records' : '')
                : tr('current_cycle')}
            </label>
          ))}
          {Object.keys(logs).some((d) => d < starts.at(-1)!) && (
            <label>
              <input
                type="checkbox"
                checked={selected.includes('')}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, '']
                      : selected.filter(Boolean),
                  )
                }
              />
              Before first recorded start
            </label>
          )}
        </div>
        <div className="report-options">
          <label>
            <input
              type="checkbox"
              checked={maps}
              onChange={(e) => setMaps(e.target.checked)}
            />
            Cycle maps
          </label>
          <label>
            <input
              type="checkbox"
              checked={hormone}
              onChange={(e) => setHormone(e.target.checked)}
            />
            Hormone illustration
          </label>
          <label>
            <input
              type="checkbox"
              checked={analysis}
              onChange={(e) => setAnalysis(e.target.checked)}
            />
            Symptom counts
          </label>
          <label>
            <input
              type="checkbox"
              checked={notes}
              onChange={(e) => setNotes(e.target.checked)}
            />
            Include personal notes
          </label>
          {info && (
            <label>
              <input
                type="checkbox"
                checked={timing}
                onChange={(e) => setTiming(e.target.checked)}
              />
              Include timing comparison
            </label>
          )}
        </div>
        <button className="primary" onClick={download}>
          <Download />
          {busy ? tr('generating_pdf') : tr('download_pdf')}
        </button>
        <small>
          Check the preview before sharing. Downloads contain personal health
          data.
        </small>
      </fieldset>
      <div
        className="sheet paper"
        lang={lang}
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        {documentBody}
      </div>
      {busy && (
        <div
          ref={doc}
          aria-hidden
          className="paper pdf-render"
          lang={lang}
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
        >
          {documentBody}
        </div>
      )}
    </div>
  )
}
