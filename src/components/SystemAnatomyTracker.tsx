import { useRef, useMemo, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Brain, Heart, Shield, Flame, Droplets, Activity, Target, ChevronDown, ChevronUp } from 'lucide-react';
import type { CycleMetrics } from '../types';

interface SystemAnatomyTrackerProps {
  metrics: CycleMetrics;
  overridePhase?: string;
}

interface BodySystem {
  id: string;
  icon: React.ReactNode;
  name: string;
  status: string;
  description: string;
  intensity: number; // 0 to 100
  color: string;
}

export default function SystemAnatomyTracker({ metrics, overridePhase }: SystemAnatomyTrackerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const phase = overridePhase || metrics.currentPhase;
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const systems = useMemo<BodySystem[]>(() => {
    switch (phase) {
      case 'menstruation':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Resetting',
            description: 'Baseline estrogen and progesterone. Restorative sleep and mild activity are optimal.',
            intensity: 35,
            color: '#ec4899'
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Delicate',
            description: 'Reduced sebum production; hydration and gentle skin barriers are recommended.',
            intensity: 45,
            color: '#fb923c'
          },
          {
            id: 'reproductive',
            icon: <Droplets size={18} />,
            name: 'Reproductive',
            status: 'Shedding',
            description: 'Prostaglandin release triggers uterine lining clearance and baseline reset.',
            intensity: 90,
            color: '#e11d48'
          }
        ];
      case 'follicular':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'High Clarity',
            description: 'Rising estrogen enhances dopamine receptor sensitivity, boosting focus and motivation.',
            intensity: 85,
            color: '#ec4899'
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Hydrated',
            description: 'Estrogen boosts natural hyaluronic acid and collagen synthesis for a healthy glow.',
            intensity: 85,
            color: '#fb923c'
          },
          {
            id: 'metabolism',
            icon: <Activity size={18} />,
            name: 'Musculoskeletal',
            status: 'High Endurance',
            description: 'Enhanced insulin sensitivity and faster recovery; prime window for strength conditioning.',
            intensity: 80,
            color: '#f97316'
          }
        ];
      case 'ovulation':
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Peak Vitality',
            description: 'Estrogen and LH peak simultaneously, promoting confidence, verbal fluency, and high energy.',
            intensity: 100,
            color: '#ec4899'
          },
          {
            id: 'reproductive',
            icon: <Target size={18} />,
            name: 'Reproductive',
            status: 'Egg Release',
            description: 'Mature follicle rupture triggered by LH surge. Cervical mucus reaches maximum fertility.',
            intensity: 95,
            color: '#e11d48'
          },
          {
            id: 'cardio',
            icon: <Heart size={18} />,
            name: 'Cardiovascular',
            status: 'Elevated BBT',
            description: 'Slight dip followed by sustained 0.4°F rise in basal body temperature.',
            intensity: 80,
            color: '#ef4444'
          }
        ];
      case 'luteal':
      default:
        return [
          {
            id: 'brain',
            icon: <Brain size={18} />,
            name: 'Neurological',
            status: 'Calming',
            description: 'Progesterone stimulates GABA receptors, inducing a calming sedative effect.',
            intensity: 65,
            color: '#ec4899'
          },
          {
            id: 'metabolism',
            icon: <Flame size={18} />,
            name: 'Metabolic',
            status: 'Increased Demand',
            description: 'Resting energy expenditure increases by up to 200–300 kcal/day.',
            intensity: 90,
            color: '#f97316'
          },
          {
            id: 'skin',
            icon: <Shield size={18} />,
            name: 'Integumentary',
            status: 'Sebum Active',
            description: 'Progesterone stimulates sebaceous activity; gentle clarifying routines help prevent congestion.',
            intensity: 75,
            color: '#fb923c'
          }
        ];
    }
  }, [phase]);

  useGSAP(() => {
    if (!containerRef.current) return;
    gsap.fromTo('.system-node',
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.35, stagger: 0.08, ease: 'power2.out' }
    );
  }, { scope: containerRef, dependencies: [systems] });

  return (
    <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', width: '100%', padding: '0.25rem 0' }}>
      {systems.map((sys) => (
        <div key={sys.id} className="system-node" style={{ width: '100%' }}>
          <div 
            onClick={() => setExpandedId(expandedId === sys.id ? null : sys.id)}
            style={{ 
              background: 'var(--bg-inset)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-lg)',
              padding: '0.85rem 1rem',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ 
                  width: '2.25rem', height: '2.25rem', borderRadius: '50%', 
                  background: `${sys.color}15`, color: sys.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {sys.icon}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-strong)' }}>{sys.name}</h4>
                  <span style={{ 
                    fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                    color: sys.color, marginTop: '0.1rem'
                  }}>
                    {sys.status}
                  </span>
                </div>
              </div>
              <div style={{ color: 'var(--text-muted)' }}>
                {expandedId === sys.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>
            
            {expandedId === sys.id && (
              <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', animation: 'fadeIn 0.2s ease' }}>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  {sys.description}
                </p>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem' }}>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>Activity</span>
                  <div style={{ flex: 1, height: '4px', background: 'var(--panel-bg)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${sys.intensity}%`, height: '100%', background: sys.color, borderRadius: '2px' }} />
                  </div>
                  <span style={{ fontSize: '0.6875rem', color: sys.color, fontWeight: 700, minWidth: '24px', textAlign: 'right' }}>{sys.intensity}%</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
