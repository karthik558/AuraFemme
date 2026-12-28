import React, { useState, useId, memo } from 'react';
import './BioAuraVisualizer.css';

export interface BioAuraVisualizerProps {
  phase?: string; // 'menstruation' | 'follicular' | 'ovulation' | 'luteal'
  cycleDay?: number;
  cycleLength?: number;
  isPregnancyMode?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showMeta?: boolean;
  interactive?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const BioAuraVisualizer = memo(function BioAuraVisualizer({
  phase = 'menstruation',
  cycleDay = 14,
  cycleLength = 28,
  isPregnancyMode = false,
  size = 'hero',
  showMeta = true,
  interactive = true,
  className = '',
  style
}: BioAuraVisualizerProps) {
  const [isPulsing, setIsPulsing] = useState(false);
  const filterId = useId().replace(/:/g, '');

  const normalizedPhase = phase.toLowerCase();
  const phaseClass = isPregnancyMode 
    ? 'pregnancy-mode' 
    : `phase-${normalizedPhase}`;

  const validLength = Math.max(20, cycleLength || 28);
  const cyclePercent = Math.min(1, Math.max(0, cycleDay / validLength));
  const progressCircumference = 2 * Math.PI * 170;
  const progressStrokeDashoffset = progressCircumference * (1 - cyclePercent);

  const handleInteract = () => {
    if (!interactive) return;
    setIsPulsing(true);
    setTimeout(() => setIsPulsing(false), 800);
  };

  const getPhaseTitle = () => {
    if (isPregnancyMode) return 'Gestation Mode';
    switch (normalizedPhase) {
      case 'menstruation': return 'Menstrual Phase';
      case 'follicular': return 'Follicular Phase';
      case 'ovulation': return 'Ovulation Phase';
      case 'luteal': return 'Luteal Phase';
      default: return 'Awaiting start';
    }
  };

  const getPhaseSubtitle = () => {
    if (isPregnancyMode) return 'Development & Gestation Tracking';
    switch (normalizedPhase) {
      case 'menstruation': return 'Uterine reset & baseline rest';
      case 'follicular': return 'Rising estrogen & peak focus';
      case 'ovulation': return 'Peak fertility & vitality window';
      case 'luteal': return 'Progesterone calm & recovery';
      default: return 'Record your next period to update estimates';
    }
  };

  return (
    <div 
      className={`bio-aura-container ${phaseClass} size-${size} ${className}`}
      style={style}
    >
      <div 
        className={`bio-aura-svg-wrap ${isPulsing ? 'interactive-burst' : ''}`}
        onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();handleInteract()}}}
        onClick={handleInteract}
        role="button"
        tabIndex={0}
        aria-label={`Cycle visualizer for ${getPhaseTitle()} day ${cycleDay}`}
      >
        <svg 
          className="bio-aura-svg" 
          viewBox="0 0 400 400" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Luminous Glow Filters */}
            <filter id={`heavyGlow-${filterId}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur1" />
              <feGaussianBlur in="SourceGraphic" stdDeviation="22" result="blur2" />
              <feMerge>
                <feMergeNode in="blur2" />
                <feMergeNode in="blur1" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id={`softGlow-${filterId}`} x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Radiant Multi-Stop Gradients */}
            <radialGradient id={`dropletGrad-${filterId}`} cx="45%" cy="38%" r="62%">
              <stop offset="0%" stopColor="var(--aura-stroke)" stopOpacity="1" />
              <stop offset="35%" stopColor="var(--aura-core-1)" stopOpacity="0.95" />
              <stop offset="70%" stopColor="var(--aura-core-2)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--aura-core-3)" stopOpacity="0.98" />
            </radialGradient>

            <radialGradient id={`auraAtmosphere-${filterId}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--aura-core-1)" stopOpacity="0.32" />
              <stop offset="45%" stopColor="var(--aura-core-2)" stopOpacity="0.15" />
              <stop offset="85%" stopColor="var(--aura-core-3)" stopOpacity="0.03" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>

            <linearGradient id={`feminineLineGrad-${filterId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--aura-stroke)" stopOpacity="0.95" />
              <stop offset="50%" stopColor="var(--aura-core-1)" stopOpacity="0.75" />
              <stop offset="100%" stopColor="var(--aura-secondary)" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id={`sheenHighlight-${filterId}`} x1="20%" y1="10%" x2="80%" y2="90%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="30%" stopColor="var(--aura-stroke)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </linearGradient>

            <linearGradient id={`orbitGrad1-${filterId}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--aura-stroke)" stopOpacity="0.85" />
              <stop offset="50%" stopColor="var(--aura-core-1)" stopOpacity="0.15" />
              <stop offset="100%" stopColor="var(--aura-secondary)" stopOpacity="0.75" />
            </linearGradient>

            <linearGradient id={`orbitGrad2-${filterId}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="var(--aura-secondary)" stopOpacity="0.8" />
              <stop offset="50%" stopColor="var(--aura-core-2)" stopOpacity="0.1" />
              <stop offset="100%" stopColor="var(--aura-stroke)" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* 1. AMBIENT LIVING ATMOSPHERE */}
          <circle 
            cx="200" 
            cy="200" 
            r="185" 
            fill={`url(#auraAtmosphere-${filterId})`} 
            className="bio-aura-atmosphere"
          />

          {/* 2. DYNAMIC CYCLE PROGRESS ARC */}
          <circle
            cx="200"
            cy="200"
            r="170"
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="1.5"
            strokeDasharray="2 6"
            opacity="0.3"
          />
          <circle
            cx="200"
            cy="200"
            r="170"
            fill="none"
            stroke="var(--aura-stroke)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={progressCircumference}
            strokeDashoffset={progressStrokeDashoffset}
            transform="rotate(-90 200 200)"
            filter={`url(#softGlow-${filterId})`}
            opacity="0.85"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />

          {/* 3. FLUID HARMONIC RESONANCE RIPPLES */}
          <circle 
            cx="200" 
            cy="200" 
            r="142" 
            fill="none" 
            stroke="var(--aura-stroke)" 
            className="bio-wave-resonance-1"
          />
          <circle 
            cx="200" 
            cy="200" 
            r="142" 
            fill="none" 
            stroke="var(--aura-secondary)" 
            className="bio-wave-resonance-2"
          />

          {/* 4. HORMONAL ORBITAL PATHS */}
          <g className="bio-orbital-ring-1">
            <ellipse 
              cx="200" 
              cy="200" 
              rx="155" 
              ry="72" 
              fill="none" 
              stroke={`url(#orbitGrad1-${filterId})`} 
              strokeWidth="1.5" 
              strokeDasharray="16 12 6 8"
              transform="rotate(-28 200 200)"
              filter={`url(#softGlow-${filterId})`}
            />
            <circle cx="355" cy="200" r="4.5" fill="var(--aura-stroke)" filter={`url(#heavyGlow-${filterId})`} />
          </g>

          <g className="bio-orbital-ring-2">
            <ellipse 
              cx="200" 
              cy="200" 
              rx="145" 
              ry="64" 
              fill="none" 
              stroke={`url(#orbitGrad2-${filterId})`} 
              strokeWidth="1.5" 
              strokeDasharray="22 14 8 10"
              transform="rotate(38 200 200)"
            />
            <circle cx="55" cy="200" r="3.5" fill="var(--aura-secondary)" filter={`url(#softGlow-${filterId})`} />
          </g>

          {/* 5. SACRED FEMININE CURVES & SILHOUETTE */}
          <g className="bio-feminine-path" filter={`url(#softGlow-${filterId})`}>
            {/* Elegant stylized feminine profile and neckline */}
            <path
              d="M 200 110
                 C 215 110, 226 120, 226 134
                 C 226 145, 219 153, 212 158
                 C 218 163, 223 173, 221 186
                 C 219 198, 211 207, 204 216
                 C 197 225, 194 238, 196 250
                 C 198 264, 207 276, 216 286
                 C 220 290, 223 294, 220 298
                 C 216 302, 209 299, 203 294
                 C 191 283, 181 267, 179 249
                 C 177 231, 182 217, 189 207
                 C 195 198, 200 189, 200 179
                 C 200 169, 194 161, 188 156
                 C 182 151, 177 142, 177 131
                 C 177 117, 187 110, 200 110 Z"
              fill="none"
              stroke={`url(#feminineLineGrad-${filterId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.88"
            />

            {/* Graceful fluid hair lock contours cascading into the aura */}
            <path
              d="M 180 126 
                 C 158 132, 138 152, 132 180 
                 C 126 208, 138 236, 152 260 
                 C 160 274, 170 288, 176 304"
              fill="none"
              stroke="var(--aura-stroke)"
              strokeWidth="1.5"
              opacity="0.6"
              strokeLinecap="round"
            />
            <path
              d="M 184 118 
                 C 152 122, 124 144, 116 178 
                 C 108 212, 122 250, 138 278 
                 C 148 296, 160 314, 168 330"
              fill="none"
              stroke="var(--aura-secondary)"
              strokeWidth="1.25"
              opacity="0.4"
              strokeLinecap="round"
            />
          </g>

          {/* 6. LIVING FLUID BLOOD DROPLET CORE */}
          <g className="bio-droplet-core" filter={`url(#heavyGlow-${filterId})`}>
            {/* Sculpted organic liquid teardrop */}
            <path
              d="M 200 134
                 C 232 176, 258 206, 258 238
                 C 258 270, 232 294, 200 294
                 C 168 294, 142 270, 142 238
                 C 142 206, 168 176, 200 134 Z"
              fill={`url(#dropletGrad-${filterId})`}
              opacity="0.92"
            />

            {/* Liquid specular glass reflection highlight */}
            <path
              d="M 194 148
                 C 214 178, 230 198, 234 224
                 C 236 238, 232 252, 222 262
                 C 220 250, 222 236, 218 222
                 C 214 206, 200 186, 192 163 Z"
              fill={`url(#sheenHighlight-${filterId})`}
              opacity="0.82"
            />

            {/* Bottom curvature glow highlight */}
            <path
              d="M 164 254 
                 C 174 270, 186 278, 200 278 
                 C 214 278, 226 270, 236 254
                 C 225 264, 213 270, 200 270
                 C 187 270, 175 264, 164 254 Z"
              fill="#ffffff"
              opacity="0.32"
            />

            {/* Satellite orbiting micro-droplet */}
            <circle cx="250" cy="184" r="4.5" fill="var(--aura-stroke)" opacity="0.9" filter={`url(#softGlow-${filterId})`} />
            <circle cx="150" cy="226" r="3.5" fill="var(--aura-secondary)" opacity="0.8" filter={`url(#softGlow-${filterId})`} />
          </g>
        </svg>
      </div>

      {/* 7. CLEAN ELEGANT METADATA LABEL */}
      {showMeta && (
        <div className="bio-aura-meta">
          <div className="bio-aura-badge">
            <span className="bio-aura-day">Day {cycleDay}</span>
            <span className="bio-aura-divider" />
            <span className="bio-aura-phase">{getPhaseTitle()}</span>
          </div>
          <span className="bio-aura-caption">{getPhaseSubtitle()}</span>
        </div>
      )}
    </div>
  );
});

export default BioAuraVisualizer;
