import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import './CinematicPreloader.css';

interface Props {
  onComplete: () => void;
  themeMode: 'dark' | 'light';
}

export function CinematicPreloader({ onComplete, themeMode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          onCompleteRef.current?.();
        }
      });

      // Quick smooth entrance & exit (600ms total, fast and responsive)
      tl.fromTo('.preloader-content', 
        { opacity: 0, y: 8, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.25, ease: 'power2.out' }
      );

      tl.to({}, { duration: 0.35 });

      tl.to(containerRef.current, {
        opacity: 0,
        duration: 0.25,
        ease: 'power2.inOut'
      });

    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`cinematic-preloader-wrapper ${themeMode}`}
      role="status"
      aria-label="Loading AuraFemme"
    >
      <div className="preloader-content">
        <div className="preloader-emblem">
          <div className="preloader-pulse-ring" />
          <svg className="preloader-drop-svg" viewBox="0 0 100 100" fill="none">
            <defs>
              <radialGradient id="preloaderDropGrad" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#fb7185" />
                <stop offset="40%" stopColor="#e11d48" />
                <stop offset="100%" stopColor="#881337" />
              </radialGradient>
            </defs>
            <path
              d="M 50 16 
                 C 68 40, 82 58, 82 72 
                 C 82 88, 68 96, 50 96 
                 C 32 96, 18 88, 18 72 
                 C 18 58, 32 40, 50 16 Z"
              fill="url(#preloaderDropGrad)"
            />
            <path
              d="M 46 26 
                 C 58 44, 68 56, 70 70 
                 C 71 76, 68 82, 64 86 
                 C 62 78, 63 70, 60 62 
                 C 56 50, 48 40, 44 32 Z"
              fill="#ffffff"
              opacity="0.6"
            />
          </svg>
        </div>
        <div style={{ textAlign: 'center' }}>
          <h2 className="preloader-brand-title">AURA FEMME</h2>
          <p className="preloader-subtitle">Cycle Intelligence</p>
        </div>
      </div>
    </div>
  );
}

export default CinematicPreloader;
