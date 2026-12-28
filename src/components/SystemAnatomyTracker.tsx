import { useRef, useMemo, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  Brain,
  Heart,
  Shield,
  Flame,
  Droplets,
  Activity,
  Target,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import type { Metrics as CycleMetrics } from '../utils/calculator'

interface SystemAnatomyTrackerProps {
  metrics: CycleMetrics
  overridePhase?: string
}

interface BodySystem {
  id: string
  icon: React.ReactNode
  name: string
  status: string
  description: string
  color: string
}

export default function SystemAnatomyTracker({
  metrics,
  overridePhase,
}: SystemAnatomyTrackerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const phase = overridePhase || metrics.currentPhase
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const systems = useMemo<BodySystem[]>(() => {
    switch (phase) {
      case 'menstruation':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Headaches',
            description:
              'Hormone changes around menstruation can trigger headaches in some people.',
            color: '#ec4899',
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Sensitivity',
            description:
              'Skin sensitivity varies. You can use your daily notes to compare changes across cycles.',
            color: '#fb923c',
          },
          {
            id: 'reproductive',
            icon: <Droplets size={18} />,
            name: 'Reproductive',
            status: 'Uterine lining',
            description:
              'Falling hormone levels trigger shedding of the uterine lining. Prostaglandins can cause cramps.',
            color: '#e11d48',
          },
        ]
      case 'follicular':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Hormone signals',
            description:
              'The pituitary gland releases follicle-stimulating hormone, which supports follicle growth in the ovaries.',
            color: '#ec4899',
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Skin changes',
            description:
              'Estrogen can influence skin hydration. Individual experiences vary.',
            color: '#fb923c',
          },
          {
            id: 'metabolism',
            icon: <Activity size={18} />,
            name: 'Musculoskeletal',
            status: 'Activity',
            description:
              'Some people notice changes in energy during this phase. Adjust activity based on how you feel.',
            color: '#f97316',
          },
        ]
      case 'ovulation':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'LH surge',
            description:
              'The pituitary gland releases a surge of luteinizing hormone before ovulation.',
            color: '#ec4899',
          },
          {
            id: 'reproductive',
            icon: <Target size={18} />,
            name: 'Reproductive',
            status: 'Egg release',
            description:
              'A mature follicle can release an egg. Cervical mucus often becomes clearer and more slippery in the days beforehand.',
            color: '#e11d48',
          },
          {
            id: 'cardio',
            icon: <Heart size={18} />,
            name: 'Cardiovascular',
            status: 'Pulse changes',
            description:
              'Resting heart rate can vary across the cycle. It cannot confirm ovulation on its own.',
            color: '#ef4444',
          },
        ]
      case 'luteal':
      default:
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Mood and sleep',
            description:
              'Some people notice changes in sleep or mood before their period.',
            color: '#ec4899',
          },
          {
            id: 'metabolism',
            icon: <Flame size={18} />,
            name: 'Metabolic',
            status: 'Appetite',
            description:
              'Hunger and food preferences may change in the second half of the cycle.',
            color: '#f97316',
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Breakouts',
            description:
              'Changes in oil production can contribute to breakouts before a period.',
            color: '#fb923c',
          },
        ]
    }
  }, [phase])

  useGSAP(
    () => {
      if (!containerRef.current) return
      gsap.fromTo(
        '.system-node',
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: 'power2.out' },
      )
    },
    { scope: containerRef, dependencies: [systems] },
  )

  return (
    <div ref={containerRef} className="system-grid">
      {systems.map((sys) => (
        <div key={sys.id} className="system-node" style={{ width: '100%' }}>
          <button
            type="button"
            aria-expanded={expandedId === sys.id}
            onClick={() => setExpandedId(expandedId === sys.id ? null : sys.id)}
            style={{
              width: '100%',
              textAlign: 'start',
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '0.85rem 1rem',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div
                  style={{
                    width: '2.25rem',
                    height: '2.25rem',
                    borderRadius: '50%',
                    background: `${sys.color}15`,
                    color: sys.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {sys.icon}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      color: 'var(--text-strong)',
                    }}
                  >
                    {sys.name}
                  </h4>
                  <span
                    style={{
                      fontSize: '0.6875rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: sys.color,
                      marginTop: '0.1rem',
                    }}
                  >
                    {sys.status}
                  </span>
                </div>
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {expandedId === sys.id ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </div>
            </div>

            {expandedId === sys.id && (
              <div
                style={{
                  marginTop: '0.75rem',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border-subtle)',
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.8125rem',
                    color: 'var(--text-muted)',
                    lineHeight: 1.55,
                  }}
                >
                  {sys.description}
                </p>
              </div>
            )}
          </button>
        </div>
      ))}
    </div>
  )
}
