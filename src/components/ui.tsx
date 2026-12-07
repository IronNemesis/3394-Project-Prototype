import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Lesson, LessonStatus, Result } from '../domain/types'
import { fmtDate, fmtDuration, fmtTime, fmtRange } from '../domain/time'
import { holds, instructorIds, lessonStatus, openCount, userById } from '../domain/rules'
import { useStore } from '../domain/store'

export function StatusBadge({ status }: { status: LessonStatus }) {
  const cls = status === 'Needs review' ? 'b-Needs' : `b-${status}`
  return <span className={`badge ${cls}`}>{status}</span>
}

export function Alert({ kind = 'info', children }: { kind?: 'info' | 'warn' | 'error' | 'ok'; children: ReactNode }) {
  const ico = { info: 'ℹ️', warn: '⚠️', error: '⛔', ok: '✅' }[kind]
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : undefined}>
      <span className="ico">{ico}</span>
      <div>{children}</div>
    </div>
  )
}

export function ResultAlert({ result }: { result: Result<unknown> | null }) {
  if (!result) return null
  if (result.ok) return result.message ? <Alert kind="ok">{result.message}</Alert> : null
  return (
    <Alert kind="error">
      {result.error}
      {result.details && result.details.length > 1 && (
        <ul>
          {result.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </Alert>
  )
}

export function Empty({ icon = '🌊', children }: { icon?: string; children: ReactNode }) {
  return (
    <div className="empty">
      <div className="big">{icon}</div>
      {children}
    </div>
  )
}

export function Countdown({ to }: { to: number }) {
  const { now } = useStore()
  const left = to - now
  return <span className={`countdown ${left < 6 * 3_600_000 ? 'hot' : ''}`}>{left <= 0 ? 'passed' : fmtDuration(left)}</span>
}

export function LessonRow({
  lesson,
  me,
  onClick,
  selected,
  extra,
  urgent,
}: {
  lesson: Lesson
  me?: string
  onClick?: () => void
  selected?: boolean
  extra?: ReactNode
  urgent?: boolean
}) {
  const { db, now } = useStore()
  const status = lessonStatus(lesson, now)
  const ids = instructorIds(lesson)
  const open = openCount(lesson)
  const mine = me ? holds(lesson, me) : false
  return (
    <button type="button" className={`lesson-row ${selected ? 'selected' : ''} ${mine ? 'mine' : ''} ${urgent ? 'urgent' : ''}`} onClick={onClick}>
      <div className="lesson-when">
        <div className="d">{fmtDate(lesson.start).split(',')[0]}</div>
        <div className="t">{fmtTime(lesson.start).replace(':00', '')}</div>
        <div className="d" style={{ textTransform: 'none' }}>{fmtDate(lesson.start).split(', ')[1]}</div>
      </div>
      <div className="lesson-main">
        <div className="title">
          {lesson.type}
          {mine && <span className="badge b-mine">You</span>}
          {lesson.positions.length > 1 && <span className="badge b-teal">{lesson.positions.length} instructors</span>}
        </div>
        <div className="meta">
          {fmtRange(lesson.start, lesson.end)} · {lesson.groupSize} student{lesson.groupSize === 1 ? '' : 's'} · {lesson.location || 'Location not provided'}
        </div>
        <div className="meta">
          {ids.length ? ids.map((id) => userById(db, id)?.name).join(' & ') : 'No instructor'}
          {open > 0 && ids.length > 0 && status !== 'Cancelled' && ` · ${open} open`}
        </div>
        {extra}
      </div>
      <div className="lesson-side">
        <StatusBadge status={status} />
      </div>
    </button>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* Toasts */
interface Toast {
  id: number
  text: string
  error?: boolean
}
const ToastCtx = createContext<(text: string, error?: boolean) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string, error?: boolean) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, error }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.error ? 'error' : ''}`}>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/** Show a Result as a toast. Returns result.ok. */
export function useResultToast() {
  const toast = useToast()
  return (r: Result<unknown>) => {
    if (r.ok) toast(r.message ?? 'Saved.')
    else toast(r.error, true)
    return r.ok
  }
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="tabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** On narrow screens the detail panel sits under the list: scroll it into view after a selection. */
export function revealDetail() {
  if (window.innerWidth >= 760) return
  setTimeout(() => document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
}
