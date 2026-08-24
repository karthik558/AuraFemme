import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowLeft, Clock, Globe, ChevronDown } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { KNOWLEDGE_TOPICS } from '../data/knowledgeBaseData';

import reportsDataEn from '../data/reports.json';
import reportsDataMl from '../data/reports-ml.json';
import reportsDataTa from '../data/reports-ta.json';
import reportsDataHi from '../data/reports-hi.json';
import reportsDataEs from '../data/reports-es.json';
import reportsDataAr from '../data/reports-ar.json';

import topicsMl from '../data/topics-ml.json';
import topicsTa from '../data/topics-ta.json';
import topicsHi from '../data/topics-hi.json';
import topicsEs from '../data/topics-es.json';
import topicsAr from '../data/topics-ar.json';

const REPORTS_MAP: Record<string, any[]> = {
  en: reportsDataEn,
  ml: reportsDataMl,
  ta: reportsDataTa,
  hi: reportsDataHi,
  es: reportsDataEs,
  ar: reportsDataAr
};

const TOPICS_MAP: Record<string, any[]> = {
  ml: topicsMl,
  ta: topicsTa,
  hi: topicsHi,
  es: topicsEs,
  ar: topicsAr
};

import './KnowledgeBase.css';
import type { UserProfile, CycleMetrics } from '../types';

type SupportedLanguage = 'en' | 'ml' | 'ta' | 'hi' | 'es' | 'ar';

export interface KnowledgeBaseProps {
  onArticleChange?: (isOpen: boolean) => void;
  userProfile?: UserProfile | null;
  metrics?: CycleMetrics;
  qualityScore?: number;
}

export function KnowledgeBase({ onArticleChange, userProfile, metrics, qualityScore }: KnowledgeBaseProps) {
  const [activeArticle, setActiveArticle] = useState<string | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const [lang, setLang] = useState<SupportedLanguage>('en');

  const handleSetArticle = useCallback((id: string | null) => {
    setActiveArticle(id);
    onArticleChange?.(!!id);
  }, [onArticleChange]);

  const reportsData = REPORTS_MAP[lang] || REPORTS_MAP['en'];

  const localizedTopics = useMemo(() => {
    return KNOWLEDGE_TOPICS.map(baseTopic => {
      if (lang === 'en' || !TOPICS_MAP[lang]) return baseTopic;
      const localized = TOPICS_MAP[lang].find((t: any) => t.id === baseTopic.id);
      return localized ? { ...baseTopic, title: localized.title, content: localized.content } : baseTopic;
    });
  }, [lang]);

  const recommendations = useMemo(() => {
    if (!userProfile || !metrics) return [];

    const scoredTopics = localizedTopics.map(topic => {
      let score = 0;

      if (metrics.goal === 'conceive' && ['ovulation-calculator', 'before-you-get-pregnant'].includes(topic.id)) score += 4;
      if (metrics.goal === 'avoid' && ['ovulation-calculator'].includes(topic.id)) score += 2;

      if (metrics.currentPhase === 'menstruation' && ['features-and-fact-sheets'].includes(topic.id)) score += 2;
      if (qualityScore !== undefined && qualityScore < 50 && ['features-and-fact-sheets'].includes(topic.id)) score += 3;

      return { ...topic, score };
    });

    return scoredTopics.filter(t => t.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
  }, [userProfile, metrics, localizedTopics, qualityScore]);

  const activeTopicData = useMemo(() => {
    return localizedTopics.find(t => t.id === activeArticle);
  }, [localizedTopics, activeArticle]);

  const rawMarkdown = useMemo(() => {
    return reportsData.find((r: any) => r.id === activeArticle)?.markdown_content;
  }, [reportsData, activeArticle]);

  const markdownContent = useMemo(() => {
    return rawMarkdown?.replace(/^#\s+.*?(?:\r?\n)+/, '');
  }, [rawMarkdown]);

  const topicRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (activeTopicData && topicRef.current) {
      gsap.fromTo(topicRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
      );
      document.querySelector('.main-content')?.scrollTo({ top: 0 });
    }
  }, [activeTopicData]);

  // High-performance direct DOM scroll progress tracking (zero React state re-renders during scroll!)
  useEffect(() => {
    if (!activeTopicData) return;

    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const doc = document.documentElement;
          const totalHeight = doc.scrollHeight - window.innerHeight;
          if (totalHeight > 0 && progressBarRef.current) {
            const progress = (window.scrollY / totalHeight) * 100;
            progressBarRef.current.style.width = `${Math.min(100, Math.max(0, progress))}%`;
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeTopicData]);

  const getReadingTime = useCallback((id: string) => {
    const md = reportsData.find((r: any) => r.id === id)?.markdown_content || '';
    const words = md.trim().split(/\s+/).length;
    const minutes = Math.ceil(words / 225);
    return minutes > 0 ? `${minutes} min read` : '1 min read';
  }, [reportsData]);

  if (activeTopicData) {
    return (
      <div
        ref={topicRef}
        className="article-view-wrapper"
      >
        {/* Fixed Progress Bar at top */}
        <div className="article-global-progress">
          <div ref={progressBarRef} className="article-progress-bar" style={{ width: '0%' }} />
        </div>

        {/* Back Button */}
        <button className="article-simple-back-btn" onClick={() => handleSetArticle(null)} aria-label="Back to Library">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Library</span>
        </button>

        <div className="article-reading-container">
          <div className="article-hero-premium">
            <h1 className="article-hero-title-premium">{activeTopicData.title}</h1>
            <div className="article-hero-meta">
              <span className="meta-badge"><Clock className="w-3.5 h-3.5" /> {getReadingTime(activeTopicData.id)}</span>
              <span className="meta-badge">Peer-reviewed</span>
            </div>
          </div>

          <div className="article-body-premium extended-markdown">
            {markdownContent ? (
              <ReactMarkdown>{markdownContent}</ReactMarkdown>
            ) : (
              <p>Content currently unavailable.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="knowledge-base-container">
      <div className="panel-header" style={{ alignItems: 'center', display: 'flex', paddingBottom: '1.25rem', marginBottom: '1.25rem', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 className="panel-title">Clinical Library</h2>
          <p className="metric-helper" style={{ maxWidth: '42rem' }}>Evidence-based protocols, peer-reviewed deep dives, and extended health literature.</p>
        </div>
        <div className="premium-lang-switcher">
          <Globe className="w-4 h-4 icon-glow" />
          <select
            className="lang-select-hidden"
            value={lang}
            onChange={(e) => setLang(e.target.value as SupportedLanguage)}
            aria-label="Select Language"
          >
            <option value="en">English</option>
            <option value="ml">മലയാളം</option>
            <option value="ta">தமிழ்</option>
            <option value="hi">हिन्दी</option>
            <option value="es">Español</option>
            <option value="ar">العربية</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 icon-muted" />
        </div>
      </div>
      
      <div className="reference-grid" ref={topicRef}>
        {/* Pinned Top Read */}
        {localizedTopics.length > 0 && (
          <div style={{ gridColumn: '1 / -1', marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-strong)', marginBottom: '0.85rem' }}>
              Featured Read
            </h3>
            <button
              className="reference-card-premium featured-read"
              onClick={() => handleSetArticle(localizedTopics[0].id)}
            >
              <div className="card-top-row">
                <div className="card-icon-wrapper-premium featured-icon">
                  {localizedTopics[0].icon}
                </div>
                <div className="card-reading-time">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{getReadingTime(localizedTopics[0].id)}</span>
                </div>
              </div>
              <h3 className="card-title-premium" style={{ fontSize: '1.35rem' }}>{localizedTopics[0].title}</h3>
              <p className="card-excerpt-premium" style={{ fontSize: '0.95rem' }}>{localizedTopics[0].content}</p>
            </button>
          </div>
        )}

        {recommendations.length > 0 && (
          <div style={{ gridColumn: '1 / -1', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-strong)', marginBottom: '0.85rem' }}>Recommended For You</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
              {recommendations.map((topic) => (
                <button
                  key={`rec-${topic.id}`}
                  className="reference-card-premium recommended-card"
                  onClick={() => handleSetArticle(topic.id)}
                >
                  <div className="card-top-row">
                    <div className="card-icon-wrapper-premium">
                      {topic.icon}
                    </div>
                    <div className="card-reading-time">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{getReadingTime(topic.id)}</span>
                    </div>
                  </div>
                  <h3 className="card-title-premium">{topic.title}</h3>
                  <p className="card-excerpt-premium">{topic.content}</p>
                </button>
              ))}
            </div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-strong)', marginTop: '2rem', marginBottom: '0.85rem' }}>All Topics</h3>
          </div>
        )}

        {localizedTopics.slice(1).map((topic) => (
          <button
            key={topic.id}
            className="reference-card-premium"
            onClick={() => handleSetArticle(topic.id)}
          >
            <div className="card-top-row">
              <div className="card-icon-wrapper-premium">
                {topic.icon}
              </div>
              <div className="card-reading-time">
                <Clock className="w-3.5 h-3.5" />
                <span>{getReadingTime(topic.id)}</span>
              </div>
            </div>
            <h3 className="card-title-premium">{topic.title}</h3>
            <p className="card-excerpt-premium">{topic.content}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
