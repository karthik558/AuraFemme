import React, { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import './CinematicPreloader.css';

interface Props {
  onComplete: () => void;
  themeMode: 'dark' | 'light';
}

export function CinematicPreloader({ onComplete, themeMode }: Props) {
  const [phase, setPhase] = useState<'animating' | 'dissolving'>('animating');
  const containerRef = useRef<HTMLDivElement>(null);
  const blobsRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const dissolveTimer = setTimeout(() => setPhase('dissolving'), 1000); 
    const completeTimer = setTimeout(() => {
      onCompleteRef.current?.();
    }, 1400);

    return () => {
      clearTimeout(dissolveTimer);
      clearTimeout(completeTimer);
    };
  }, []);

  useGSAP(() => {
    if (phase === 'dissolving') {
      gsap.to(containerRef.current, { opacity: 0, filter: 'blur(20px)', duration: 0.5, ease: 'power2.inOut' });
    }
  }, [phase]);

  useGSAP(() => {
    const tops = gsap.utils.toArray('.dna-top', blobsRef.current);
    const bottoms = gsap.utils.toArray('.dna-bottom', blobsRef.current);

    tops.forEach((top: any, i) => {
      gsap.fromTo(top, 
        { y: -40, scale: 0.8, opacity: 0.6 },
        { y: 40, scale: 1.2, opacity: 1, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i * 0.2 }
      );
    });

    bottoms.forEach((bottom: any, i) => {
      gsap.fromTo(bottom, 
        { y: 40, scale: 1.2, opacity: 1 },
        { y: -40, scale: 0.8, opacity: 0.6, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut', delay: i * 0.2 }
      );
    });
  }, { scope: blobsRef });

  const themeColor = '#c52233';
  const bgColor = themeMode === 'light' ? '#ffffff' : '#0a0a0a';

  return (
    <div 
      ref={containerRef}
      className="cinematic-preloader-wrapper"
      style={{ '--accent-primary': themeColor, background: bgColor } as React.CSSProperties}
    >
      <div className="preloader-content">
        <div className="dna-spinner-container" ref={blobsRef}>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="dna-strand-node" style={{ left: `${i * 24}px` }}>
              <div className="dna-blob dna-top" />
              <div className="dna-bar" />
              <div className="dna-blob dna-bottom" />
            </div>
          ))}
        </div>
        <div className="preloader-brand-title">AURA FEMME</div>
        <div className="preloader-subtitle">Clinical Cycle Intelligence</div>
      </div>
    </div>
  );
}
