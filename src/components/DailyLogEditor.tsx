import { confirmAction } from '../utils/confirmAction'
import './DailyLogEditor.css'
import { CalendarPlus, Trash2, X } from 'lucide-react'
import React, { useState } from 'react'
import type { DailyLog } from '../types'
import { formatUtcDateLabel } from '../utils/calculator'

interface DailyLogEditorProps {
  dateIso: string
  existingLog: DailyLog | null
  onSave: (log: DailyLog) => void
  onDelete?: () => void
  onClose: () => void
  isGuest?: boolean
  userProfile?: import('../types').UserProfile | null
}

const SYMPTOMS = [
  'Cramps',
  'Headache',
  'Bloating',
  'Fatigue',
  'Spotting',
  'Tender Breasts',
  'Acne',
  'Nausea',
  'Unprotected Intercourse',
  'Protected Intercourse',
]
const MOODS = [
  'Calm',
  'Happy',
  'Energetic',
  'Anxious',
  'Sad',
  'Irritable',
  'Sensitive',
]

export const DailyLogEditor = React.memo(function DailyLogEditor({
  dateIso,
  existingLog,
  onSave,
  onDelete,
  onClose,
  isGuest,
}: DailyLogEditorProps) {
  const [symptoms, setSymptoms] = useState<string[]>(
    existingLog?.symptoms || [],
  )
  const [mood, setMood] = useState<string | null>(existingLog?.mood || null)
  const [notes, setNotes] = useState(existingLog?.notes || '')

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym],
    )
  }

  const handleSave = () => {
    onSave({
      dateIso,
      symptoms,
      mood,
      notes,
    })
    onClose()
  }

  return (
    <div className="glass-card log-editor-panel">
      <div className="log-header">
        <div>
          <h3 className="log-title">
            <CalendarPlus className="log-icon" /> Log Entry
          </h3>
          <p className="log-date">{formatUtcDateLabel(dateIso)}</p>
        </div>
        <button
          onClick={onClose}
          className="log-close-btn"
          aria-label="Close editor"
        >
          <X size={20} />
        </button>
      </div>

      <div className="log-section">
        <p className="log-label">Physical Symptoms</p>
        <div className="chip-group">
          {SYMPTOMS.map((sym) => (
            <button
              key={sym}
              type="button"
              className={`chip ${symptoms.includes(sym) ? 'chip-active' : ''}`}
              aria-pressed={symptoms.includes(sym)}
              onClick={() => toggleSymptom(sym)}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      <div className="log-section">
        <p className="log-label">Mood</p>
        <div className="chip-group">
          {MOODS.map((m) => (
            <button
              key={m}
              type="button"
              className={`chip ${mood === m ? 'chip-active' : ''}`}
              aria-pressed={mood === m}
              onClick={() => setMood(m === mood ? null : m)}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="log-section">
        <p className="log-label">Personal Notes</p>
        <textarea
          aria-label="Personal notes"
          className="log-textarea"
          placeholder="How are you feeling today?"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </div>

      <div
        className="log-editor-actions"
        style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}
      >
        {existingLog && onDelete && (
          <button
            className="btn btn-outline"
            style={{
              color: 'var(--tone-danger)',
              borderColor: 'rgba(197, 34, 51, 0.3)',
            }}
            onClick={async () => {
              if (
                await confirmAction(
                  'Delete this daily entry and its notes?',
                  'Delete entry',
                )
              ) {
                onDelete()
                onClose()
              }
            }}
            disabled={isGuest}
          >
            <Trash2 size={16} />
            Delete Log
          </button>
        )}
        <button
          className="btn btn-primary"
          style={{ flex: 1 }}
          onClick={handleSave}
          disabled={isGuest || (!notes.trim() && !mood && !symptoms.length)}
        >
          {isGuest ? 'Guest Users Cannot Save' : 'Save Log'}
        </button>
      </div>
    </div>
  )
})
