import {
  CalendarDays,
  ArrowRight,
  Activity,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  CartesianGrid,
  ReferenceLine,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
} from 'recharts'
import { DateTriplet } from './DateTriplet'
import {
  dayInfo,
  addUtcDays,
  diffUtcDays,
  formatUtcDateLabel as label,
  type Metrics,
} from '../utils/calculator'
import { hormoneIllustration } from '../utils/hormones'
import { useAppStore } from '../store'
import './SafetyAnalyzer.css'

export function SafetyAnalyzer({
  metrics: m,
  date,
  change,
  edit,
  report,
}: {
  metrics: Metrics
  date: string
  change: (date: string) => void
  edit: () => void
  report: () => void
}) {
  const past = useAppStore((s) => s.pastPeriodDates)
  const info = dayInfo(date, m, past)
  const start = info ? addUtcDays(date, 1 - info.day) : m.lastPeriodDate
  const end =
    [...past, m.lastPeriodDate].find((d) => d > start) ?? m.nextPeriodIso
  const length = diffUtcDays(end, start)
  const peak = length - m.lutealPhaseLength
  const windowStart = Math.max(1, peak - 5)
  const windowEnd = peak + 1
  const dayDate = (day: number) => addUtcDays(start, day - 1)
  const short = (day: number) =>
    label(dayDate(day), { day: 'numeric', month: 'short' })
  const timeline = [
    ['Period start', 1],
    ['Fertile window opens', windowStart],
    ['Estimated ovulation', peak],
    ['Fertile window closes', windowEnd],
    ['Intercourse', info?.day ?? 0],
    [
      start === m.lastPeriodDate
        ? 'Estimated next period'
        : 'Next recorded start',
      length + 1,
    ],
  ] as [string, number][]
  const dates = [...past, m.lastPeriodDate].sort()
  const intervals = dates
    .slice(0, -1)
    .map((d, i) => ({ start: d, length: diffUtcDays(dates[i + 1], d) }))
    .filter((c) => c.length >= 21 && c.length <= 40)
    .slice(-4)
    .reverse()
  const longest = Math.max(m.cycleLength, ...intervals.map((c) => c.length))
  const valid = info && date <= m.todayIso && info.phase !== 'Phase unknown'
  return (
    <div className="safety">
      <section className="sheet safety-inputs">
        <div>
          <h2>Safety center</h2>
          <p>Compare a date with the estimated fertile window.</p>
        </div>
        <DateTriplet
          label="Date of intercourse"
          value={date}
          onChange={change}
        />
        <button className="btn btn-outline" onClick={edit}>
          <SlidersHorizontal size={16} /> Edit cycle
        </button>
      </section>
      {valid ? (
        <>
          <section className="sheet comparison">
            <div className="row">
              <div>
                <span className="panel-label">
                  Cycle day {info.day} · {label(date)}
                </span>
                <h2>
                  {info.fertile ? 'Inside' : 'Outside'} the estimated window
                </h2>
              </div>
              <button className="btn btn-primary" onClick={report}>
                Include in report <ArrowRight size={16} />
              </button>
            </div>
            <p>
              Ovulation can shift. Pregnancy is possible outside this window.
              Calendar dates cannot determine your individual risk.
            </p>
            <div className="comparison-grid">
              <div>
                <div className="chart-heading">
                  <CalendarDays size={18} />
                  Cycle timeline
                </div>
                <div
                  className="day-strip"
                  role="img"
                  aria-label={
                    'Cycle of ' +
                    length +
                    ' days. Estimated fertile days ' +
                    windowStart +
                    ' to ' +
                    windowEnd +
                    '. Selected day ' +
                    info.day
                  }
                >
                  {Array.from({ length }, (_, i) => (
                    <span
                      key={i}
                      data-period={i < m.bleedingDuration}
                      data-window={i + 1 >= windowStart && i + 1 <= windowEnd}
                      data-selected={i + 1 === info.day}
                      data-peak={i + 1 === peak}
                      title={label(dayDate(i + 1))}
                    />
                  ))}
                </div>
                <div className="strip-axis">
                  <span>{short(1)}</span>
                  <span>{short(length)}</span>
                </div>
                <div className="timing-key">
                  {[
                    ['Period', 'rose'],
                    ['Fertile window', 'amber'],
                    ['Ovulation', 'violet'],
                    ['Selected date', 'ink'],
                  ].map(([name, tone]) => (
                    <span key={name}>
                      <i className={tone} />
                      {name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="comparison-facts">
                <div>
                  Fertile window
                  <strong>
                    {short(windowStart)} – {short(windowEnd)}
                  </strong>
                </div>
                <div>
                  Estimated ovulation
                  <strong>
                    {short(peak)} · Day {peak}
                  </strong>
                </div>
                <div>
                  Cycle length<strong>{length} days</strong>
                </div>
                <div>
                  Luteal phase<strong>{m.lutealPhaseLength} days</strong>
                </div>
              </div>
            </div>
          </section>
          <div className="safety-graphs">
            <section className="sheet">
              <div className="chart-heading">
                <Activity size={19} />
                Hormones across the cycle
              </div>
              <p>
                Illustrative curves with your selected date and estimated
                fertile window marked.
              </p>
              <div className="timing-key">
                <span>
                  <i className="rose" />
                  Estrogen
                </span>
                <span>
                  <i className="violet" />
                  Progesterone
                </span>
              </div>
              <ResponsiveContainer width="100%" height={222}>
                <AreaChart
                  data={hormoneIllustration({
                    cycleLength: length,
                    ovulationDay: peak,
                  })}
                  margin={{ top: 20, right: 12, left: 12, bottom: 4 }}
                >
                  <defs>
                    {['#de4967', '#8464cb'].map((color, i) => (
                      <linearGradient
                        key={color}
                        id={'safe' + i}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={color}
                          stopOpacity={0.38}
                        />
                        <stop
                          offset="100%"
                          stopColor={color}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid
                    stroke="var(--border-subtle)"
                    vertical={false}
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    type="number"
                    dataKey="dayIndex"
                    domain={[1, length]}
                    ticks={[
                      1,
                      Math.round(length * 0.25),
                      Math.round(length / 2),
                      Math.round(length * 0.75),
                      length,
                    ]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
                  />
                  <ReferenceArea
                    x1={windowStart}
                    x2={windowEnd}
                    fill="#eca734"
                    fillOpacity={0.14}
                  />
                  <ReferenceLine
                    x={peak}
                    stroke="#8464cb"
                    strokeDasharray="4 3"
                  />
                  <ReferenceLine
                    x={info.day}
                    stroke="var(--text-strong)"
                    strokeWidth={1.8}
                  />
                  <Tooltip
                    content={({ active, label: day }) =>
                      active && day ? (
                        <div className="cycle-tip">
                          {short(Number(day))} · Day {day}
                          <br />
                          {Number(day) === peak
                            ? 'Estimated ovulation'
                            : Number(day) >= windowStart &&
                                Number(day) <= windowEnd
                              ? 'Estimated fertile window'
                              : 'Outside estimated window'}
                        </div>
                      ) : null
                    }
                  />
                  {['Estrogen', 'Progesterone'].map((key, i) => (
                    <Area
                      key={key}
                      dataKey={key}
                      type="monotone"
                      stroke={i ? '#8464cb' : '#de4967'}
                      strokeWidth={2.5}
                      fill={'url(#safe' + i + ')'}
                      isAnimationActive={false}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
              <small>
                Horizontal axis shows cycle days. Relative curves are
                educational and do not measure hormone levels or pregnancy
                probability.
              </small>
            </section>
            <section className="sheet">
              <div className="chart-heading">
                <CalendarDays size={18} />
                Biological timeline
              </div>
              <ol className="timing-list">
                {timeline
                  .sort((a, b) => a[1] - b[1])
                  .map(([name, day]) => (
                    <li
                      key={name}
                      className={name === 'Intercourse' ? 'selected' : ''}
                    >
                      <span>{name}</span>
                      <strong>{short(day)}</strong>
                    </li>
                  ))}
              </ol>
              <small>
                {start === m.lastPeriodDate
                  ? 'Based on your current cycle settings.'
                  : 'Based on the interval between recorded periods.'}
              </small>
            </section>
          </div>
        </>
      ) : (
        <section className="sheet">
          <h2>No estimate for this date</h2>
          <p>
            Choose a date in a recorded cycle of 21–40 days. Estimates pause
            when the next period is due.
          </p>
          <button
            className="btn btn-outline"
            onClick={() => change(m.lastPeriodDate)}
          >
            View last recorded start
          </button>
        </section>
      )}
      {intervals.length > 0 && (
        <section className="sheet">
          <div className="chart-heading">
            <Activity size={18} />
            Windows across cycles
          </div>
          <p>
            Compare the latest recorded intervals of 21–40 days, aligned by
            cycle day. Window estimates use your current luteal phase setting.
          </p>
          <div className="cycle-comparison">
            {intervals.map((c) => {
              const ov = c.length - m.lutealPhaseLength
              return (
                <div key={c.start}>
                  <strong>{label(c.start)}</strong>
                  <div
                    className="day-strip"
                    role="img"
                    aria-label={
                      c.length + ' days, estimated ovulation day ' + ov
                    }
                  >
                    {Array.from({ length: longest }, (_, i) => (
                      <span
                        key={i}
                        data-blank={i >= c.length}
                        data-period={i < m.bleedingDuration}
                        data-window={i + 1 >= ov - 5 && i + 1 <= ov + 1}
                        data-peak={i + 1 === ov}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="timing-key">
            <span>
              <i className="rose" />
              Period
            </span>
            <span>
              <i className="amber" />
              Fertile window
            </span>
            <span>
              <i className="violet" />
              Ovulation
            </span>
          </div>
        </section>
      )}
      <aside className="sheet safety-note">
        <ShieldCheck size={22} />
        <div>
          <strong>Time-sensitive guidance</strong>
          <p>
            If you had unprotected sex within the last five days and want to
            avoid pregnancy, ask a pharmacist or clinician about emergency
            contraception as soon as possible.
          </p>
        </div>
      </aside>
    </div>
  )
}
