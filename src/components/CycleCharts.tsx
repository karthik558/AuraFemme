import { useState } from 'react'
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import type { DailyLog } from '../types'
import './CycleCharts.css'

const colors = ['#e35170', '#149ab0', '#e69020', '#aa66cc']
const defaults = ['Cramps', 'Bloating', 'Fatigue', 'Headache', 'Nausea', 'Acne']
const tooltip = {
  background: 'var(--bg-card)',
  border: '1px solid var(--panel-border)',
  borderRadius: 12,
  color: 'var(--text-main)',
}

export function PhaseRing({
  segments,
  length,
}: {
  segments: { label: string; value: number }[]
  length: number
}) {
  return (
    <div className="phase-ring">
      <div className="phase-donut">
        <ResponsiveContainer width="100%" height={172}>
          <PieChart>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="label"
              innerRadius={51}
              outerRadius={76}
              stroke="var(--bg-card)"
              strokeWidth={3}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {segments.map((s, i) => (
                <Cell key={s.label} fill={colors[i]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltip}
              itemStyle={{ color: 'var(--text-strong)' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div>
          <strong>{length}</strong>days
        </div>
      </div>
      <div className="ring-labels">
        {segments.map((s, i) => (
          <span key={s.label}>
            <i style={{ background: colors[i] }} />
            {s.label}
            <b>{s.value}d</b>
          </span>
        ))}
      </div>
    </div>
  )
}

export function SymptomChart({ entries }: { entries: DailyLog[] }) {
  const [list, setList] = useState(false)
  const totals = new Map<string, number>()
  for (const entry of entries)
    for (const symptom of new Set(entry.symptoms)) {
      if (!symptom.endsWith('Intercourse'))
        totals.set(symptom, (totals.get(symptom) ?? 0) + 1)
    }
  const data = [...new Set([...totals.keys(), ...defaults])]
    .map((subject) => ({ subject, days: totals.get(subject) ?? 0 }))
    .sort((a, b) => b.days - a.days)
  return (
    <div className="symptom-chart">
      <div className="chart-tabs">
        {['Radar', 'Counts'].map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={list === !!i}
            onClick={() => setList(!!i)}
          >
            {name}
          </button>
        ))}
      </div>
      {list ? (
        <div className="count-list">
          {data
            .filter((d) => d.days || !totals.size)
            .map((d) => (
              <div key={d.subject}>
                {d.subject}
                <b>{d.days}</b>
                <span>
                  <i
                    style={{
                      width: (100 * d.days) / Math.max(1, entries.length) + '%',
                    }}
                  />
                </span>
              </div>
            ))}
        </div>
      ) : (
        <div
          className="radar-wrap"
          role="img"
          aria-label={data
            .slice(0, 6)
            .map((d) => d.subject + ' ' + d.days)
            .join(', ')}
        >
          <ResponsiveContainer width="100%" height={204}>
            <RadarChart data={data.slice(0, 6)} outerRadius="62%">
              <PolarGrid stroke="var(--border-highlight)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                tickFormatter={(v) =>
                  v === 'Tender Breasts' ? 'Tenderness' : v
                }
              />
              <PolarRadiusAxis
                tickCount={5}
                domain={[0, Math.max(1, entries.length)]}
                tick={false}
                axisLine={false}
              />
              <Radar
                dataKey="days"
                name="Days logged"
                stroke="#168576"
                fill="#26ab94"
                strokeWidth={2}
                fillOpacity={0.27}
                dot={{ r: 3, fill: '#168576' }}
                isAnimationActive={false}
              />
              <Tooltip
                contentStyle={tooltip}
                itemStyle={{ color: 'var(--text-strong)' }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="chart-caption">
        {totals.size
          ? 'Days reported across ' +
            entries.length +
            (entries.length === 1 ? ' entry' : ' entries') +
            (totals.size > 6 && !list ? ' · top six shown' : '')
          : 'Log symptoms to see your pattern here.'}
      </p>
    </div>
  )
}
