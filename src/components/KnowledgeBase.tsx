import { Choice, SearchField } from './Controls'
import { useState, use } from 'react'
import './KnowledgeBase.css'
import {
  Languages,
  ArrowRight,
  Clock3,
  BookOpen,
  ArrowLeft,
} from 'lucide-react'
import { languageNames, type SupportedLanguage } from '../utils/translations'
import ReactMarkdown from 'react-markdown'
import { KNOWLEDGE_TOPICS } from '../data/knowledgeBaseData'

type Article = { id: string; markdown_content: string }
const sources = import.meta.glob<Article[]>('../data/reports*.json', {
  import: 'default',
})
const cache = new Map<SupportedLanguage, Promise<Article[]>>()
function loadArticles(lang: SupportedLanguage) {
  const source = '../data/reports' + (lang === 'en' ? '' : '-' + lang) + '.json'
  if (!cache.has(lang))
    cache.set(
      lang,
      sources[source]().catch(() => {
        return []
      }),
    )
  return cache.get(lang)!
}
import topicsMl from '../data/topics-ml.json'
import topicsTa from '../data/topics-ta.json'
import topicsHi from '../data/topics-hi.json'
import topicsEs from '../data/topics-es.json'
import topicsAr from '../data/topics-ar.json'

const TOPICS_MAP: Record<string, typeof topicsMl> = {
  ml: topicsMl,
  ta: topicsTa,
  hi: topicsHi,
  es: topicsEs,
  ar: topicsAr,
}

import type { UserProfile } from '../types'
import type { Metrics } from '../utils/calculator'
export default function KnowledgeBase({
  metrics,
  userProfile,
}: {
  metrics: Metrics
  userProfile: UserProfile | null
}) {
  const [lang, language] = useState<SupportedLanguage>('en')
  const [id, select] = useState('')
  const [query, search] = useState('')
  const topics = lang === 'en' ? KNOWLEDGE_TOPICS : TOPICS_MAP[lang]
  const reports = use(loadArticles(lang))
  const active = topics.find((t) => t.id === id)
  const filtered = topics.filter((t) =>
    (t.title + ' ' + t.content)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  const suggested =
    userProfile && metrics.goal === 'conceive'
      ? 'before-you-get-pregnant'
      : metrics.goal === 'avoid'
        ? 'ovulation-calculator'
        : ''
  function navigate(key: string) {
    select(key)
    window.scrollTo(0, 0)
  }
  return (
    <section className="library">
      <div className="library-tools">
        {active ? (
          <button className="btn btn-outline" onClick={() => navigate('')}>
            <ArrowLeft /> Back to library
          </button>
        ) : (
          <SearchField label="Search topics" value={query} onChange={search} />
        )}
        <Choice
          label="Reading language"
          value={lang}
          icon={<Languages size={18} />}
          onChange={(v) => {
            language(v as SupportedLanguage)
            search('')
          }}
          options={Object.entries(languageNames).map(([value, label]) => ({
            value,
            label,
          }))}
        />
      </div>
      <div lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        {active ? (
          <article className="sheet">
            <BookOpen className="book-symbol" />
            <h2>{active.title}</h2>
            <ReactMarkdown skipHtml components={{ img: () => null }}>
              {reports
                .find((r) => r.id === id)
                ?.markdown_content?.replace(/^#\s+.*?(?:\r?\n)+/, '') ||
                'Content unavailable.'}
            </ReactMarkdown>
          </article>
        ) : (
          <>
            {!reports.length && (
              <p>Articles couldn’t load. Reload the page to retry.</p>
            )}
            {!filtered.length && <p>No topics found.</p>}
            <div className="library-heading">
              <BookOpen size={20} />
              <h2>{query ? 'Search results' : 'Health library'}</h2>
              <small>
                {filtered.length} {filtered.length === 1 ? 'topic' : 'topics'}
              </small>
            </div>
            <div className="reading-list">
              {filtered
                .sort(
                  (a, b) =>
                    Number(b.id === suggested) - Number(a.id === suggested),
                )
                .map((t) => (
                  <button
                    className="reading-card"
                    key={t.id}
                    onClick={() => navigate(t.id)}
                  >
                    <span className="reading-icon">
                      {KNOWLEDGE_TOPICS.find((k) => k.id === t.id)?.icon}
                    </span>
                    <strong>{t.title}</strong>
                    <span className="excerpt">{t.content}</span>
                    <small>
                      <Clock3 size={14} />
                      {Math.ceil(
                        (
                          reports.find((r) => r.id === t.id)
                            ?.markdown_content || ''
                        ).split(/\s+/).length / 225,
                      )}{' '}
                      min
                    </small>
                    <ArrowRight className="reading-link" size={18} />
                  </button>
                ))}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
