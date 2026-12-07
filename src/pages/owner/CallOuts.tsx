// UC-4 Address Instructor Call-Out (Priority – Category B, approval/escalation workflow)
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../../domain/store'
import { activeInstructors, holds, instructorIds, suggestInstructors, userById } from '../../domain/rules'
import { coverCallOutLesson, recordCallOut } from '../../domain/ops'
import { addDays, dayKey, fmtDate, fmtDateTime, fromDayKey } from '../../domain/time'
import { Alert, Empty, LessonRow, useResultToast, revealDetail } from '../../components/ui'
import type { CallOut, Lesson } from '../../domain/types'

export default function CallOuts() {
  const { db, now } = useStore()
  const toast = useResultToast()
  const [who, setWho] = useState('')
  const [from, setFrom] = useState(dayKey(now))
  const [to, setTo] = useState(dayKey(now))
  const [error, setError] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const record = () => {
    setError(null)
    const dates: string[] = []
    for (let d = fromDayKey(from); d <= fromDayKey(to) && dates.length < 31; d = addDays(d, 1)) dates.push(dayKey(d))
    if (fromDayKey(to) < fromDayKey(from)) return setError('The end date must be on or after the start date.')
    const r = recordCallOut(who, dates)
    if (!r.ok) return setError(r.error)
    toast(r)
    setActiveId(r.value)
    revealDetail()
  }

  const callOuts = [...db.callOuts].sort((a, b) => b.recordedAt - a.recordedAt)
  const active = db.callOuts.find((c) => c.id === activeId)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Instructor call-outs</h1>
          <p>Record a sick call and find coverage for each affected lesson.</p>
        </div>
      </div>
      <div className="split">
        <div className="stack">
          <div className="card stack">
            <h2>Record a call-out</h2>
            <label className="field">
              Instructor
              <select value={who} onChange={(e) => setWho(e.target.value)}>
                <option value="">Choose…</option>
                {activeInstructors(db).map((u) => {
                  const n = db.lessons.filter((l) => !l.cancelled && l.start > now && holds(l, u.id)).length
                  return (
                    <option key={u.id} value={u.id}>
                      {u.name} ({n} upcoming)
                    </option>
                  )
                })}
              </select>
            </label>
            <div className="grid grid-2">
              <label className="field">
                From
                <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label className="field">
                To
                <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </label>
            </div>
            {error && <Alert kind="error">{error}</Alert>}
            <button className="btn primary" disabled={!who} onClick={record}>
              Record call-out
            </button>
          </div>
          <div className="card">
            <h2>Call-outs</h2>
            {callOuts.length === 0 ? (
              <Empty icon="💪">No call-outs recorded.</Empty>
            ) : (
              <div className="stack-sm mt">
                {callOuts.map((c) => {
                  const p = progress(db.lessons, c)
                  return (
                    <button key={c.id} className={`lesson-row ${c.id === activeId ? 'selected' : ''}`} style={{ gridTemplateColumns: '1fr auto' }} onClick={() => (setActiveId(c.id), revealDetail())}>
                      <div>
                        <div className="bold">{userById(db, c.instructorId)?.name}</div>
                        <div className="small muted">
                          {c.dates.map((d) => fmtDate(fromDayKey(d))).join(', ')}
                        </div>
                      </div>
                      {c.resolvedAt ? <span className="badge b-Accepted">Resolved</span> : <span className="badge b-Unassigned">{p.remaining} to cover</span>}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
        <div id="detail">{active ? <CallOutPanel key={active.id} co={active} /> : <div className="card"><Empty icon="🤒">Record a call-out or pick one to cover its lessons.</Empty></div>}</div>
      </div>
    </div>
  )
}

function progress(lessons: Lesson[], c: CallOut) {
  const ls = c.lessonIds.map((id) => lessons.find((l) => l.id === id)!).filter(Boolean)
  const remaining = ls.filter((l) => !l.cancelled && holds(l, c.instructorId)).length
  return { total: ls.length, remaining, covered: ls.length - remaining }
}

function CallOutPanel({ co }: { co: CallOut }) {
  const { db } = useStore()
  const sick = userById(db, co.instructorId)!
  const lessons = co.lessonIds.map((id) => db.lessons.find((l) => l.id === id)!).filter(Boolean).sort((a, b) => a.start - b.start)
  const p = progress(db.lessons, co)
  const [selId, setSelId] = useState<string | null>(lessons.find((l) => holds(l, co.instructorId))?.id ?? null)
  const sel = lessons.find((l) => l.id === selId)
  return (
    <div className="stack">
      <div className="card">
        <div className="card-head">
          <div>
            <h2>{sick.name} called out</h2>
            <div className="small muted">
              {co.dates.map((d) => fmtDate(fromDayKey(d))).join(', ')} · recorded {fmtDateTime(co.recordedAt)}
            </div>
          </div>
          <div className="stat" style={{ textAlign: 'right' }}>
            <span className="n">
              {p.covered}/{p.total}
            </span>
            <span className="l">lessons covered</span>
          </div>
        </div>
        {co.resolvedAt ? <Alert kind="ok">All of {sick.name.split(' ')[0]}'s affected lessons are covered. Call-out resolved {fmtDateTime(co.resolvedAt)}.</Alert> : <Alert kind="warn">{p.remaining} lesson{p.remaining > 1 ? 's' : ''} still on {sick.name.split(' ')[0]}'s schedule. Select each one to find a replacement.</Alert>}
        <div className="lesson-list mt">
          {lessons.map((l) => {
            const still = holds(l, co.instructorId)
            const others = instructorIds(l).filter((id) => id !== co.instructorId)
            return (
              <LessonRow
                key={l.id}
                lesson={l}
                selected={l.id === selId}
                onClick={() => setSelId(l.id)}
                extra={still ? <span className="badge b-red">Needs coverage</span> : <span className="badge b-Accepted">Covered{others.length ? ` – ${others.map((id) => userById(db, id)?.name).join(' & ')}` : ' – open to claim'}</span>}
              />
            )
          })}
        </div>
      </div>
      {sel && holds(sel, co.instructorId) && <Replace co={co} lesson={sel} onDone={() => setSelId(lessons.find((l) => l.id !== sel.id && holds(l, co.instructorId))?.id ?? null)} />}
    </div>
  )
}

function Replace({ co, lesson, onDone }: { co: CallOut; lesson: Lesson; onDone: () => void }) {
  const { db } = useStore()
  const toast = useResultToast()
  const [pick, setPick] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const suggestions = suggestInstructors(db, lesson)
  const coInstructor = instructorIds(lesson).filter((id) => id !== co.instructorId)
  const go = (to: string | null) => {
    const r = coverCallOutLesson(co.id, lesson.id, to)
    if (!r.ok) return setErr(r.error)
    toast(r)
    setPick('')
    setErr(null)
    onDone()
  }
  return (
    <div className="card stack">
      <h2>
        Replacement for {fmtDate(lesson.start)} {lesson.type}
      </h2>
      {coInstructor.length > 0 && <Alert kind="info">{userById(db, coInstructor[0])?.name} stays on this lesson; only {userById(db, co.instructorId)?.name} is replaced.</Alert>}
      {suggestions.length === 0 ? (
        <Alert kind="warn">No instructor is free at this time. Open it to the Available list – if nobody claims it before your alert window, you'll be alerted to reschedule with the client.</Alert>
      ) : (
        <div className="stack-sm">
          {suggestions.map((s) => (
            <label key={s.user.id} className={`suggest ${pick === s.user.id ? 'on' : ''}`}>
              <input type="radio" checked={pick === s.user.id} onChange={() => setPick(s.user.id)} />
              <div style={{ flex: 1 }}>
                <div className="row" style={{ gap: 6 }}>
                  <b>{s.user.name}</b>
                  <span className="badge b-gray">{s.weekCount} this week</span>
                </div>
                <div className="tiny muted">
                  Prefers {s.user.preferences.ageGroups.join(', ')} · {s.user.preferences.skillLevels.join(', ')} · max {s.user.preferences.maxLessonsPerDay}/day
                </div>
                {s.mismatches.map((m) => (
                  <div key={m} className="tiny" style={{ color: 'var(--warn)' }}>
                    ⚠ {m}
                  </div>
                ))}
              </div>
            </label>
          ))}
        </div>
      )}
      {err && <Alert kind="error">{err}</Alert>}
      <div className="row">
        <button className="btn primary" disabled={!pick} onClick={() => go(pick)}>
          Assign replacement
        </button>
        <button className="btn" onClick={() => go(null)}>
          Ask for volunteers (open to Available)
        </button>
        <Link className="btn ghost right" to={`/lesson/${lesson.id}`}>
          Lesson details
        </Link>
      </div>
    </div>
  )
}
