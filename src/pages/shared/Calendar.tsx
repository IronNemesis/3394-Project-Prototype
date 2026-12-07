// UC-8 View Calendar
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMe } from '../../auth'
import { useStore } from '../../domain/store'
import { holds, instructorIds, instructors, lessonStatus, userById } from '../../domain/rules'
import { DAY_SHORT, addDays, dayKey, fmtDate, fmtMonth, fmtTime, startOfMonth, startOfWeek } from '../../domain/time'
import { Empty, Tabs } from '../../components/ui'
import type { Lesson, LessonStatus } from '../../domain/types'

const STATUSES: LessonStatus[] = ['Unassigned', 'Assigned', 'Accepted', 'Available', 'Completed', 'Cancelled', 'Needs review']

export default function CalendarPage() {
  const me = useMe()
  const { db, now } = useStore()
  const nav = useNavigate()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [anchor, setAnchor] = useState(now)
  const [who, setWho] = useState<string>('all')
  const [status, setStatus] = useState<string>('all')

  const filter = (l: Lesson) =>
    (who === 'all' || (who === 'me' ? holds(l, me.id) : holds(l, who))) && (status === 'all' || lessonStatus(l, now) === status)

  const dayLessons = (d: number) => db.lessons.filter((l) => dayKey(l.start) === dayKey(d)).filter(filter).sort((a, b) => a.start - b.start)
  const working = (ls: Lesson[]) => new Set(ls.filter((l) => !l.cancelled).flatMap(instructorIds)).size
  const groups = (ls: Lesson[]) => ls.filter((l) => !l.cancelled).length

  const start = view === 'week' ? startOfWeek(anchor) : startOfWeek(startOfMonth(anchor))
  const days = Array.from({ length: view === 'week' ? 7 : 42 }, (_, i) => addDays(start, i))
  const month = new Date(anchor).getMonth()
  const step = (n: number) => setAnchor(view === 'week' ? addDays(anchor, 7 * n) : new Date(new Date(anchor).getFullYear(), month + n, 1).getTime())
  const total = days.reduce((s, d) => s + dayLessons(d).length, 0)
  const title = view === 'week' ? `${fmtDate(days[0])} – ${fmtDate(days[6])}` : fmtMonth(anchor)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Calendar</h1>
          <p>Every lesson, shared by the owner and all instructors. {me.role === 'instructor' && 'Your lessons are outlined.'}</p>
        </div>
        <Tabs value={view} onChange={setView} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
      </div>
      <div className="card row">
        <button className="btn sm" onClick={() => step(-1)} aria-label="Previous">
          ←
        </button>
        <button className="btn sm" onClick={() => setAnchor(now)}>
          Today
        </button>
        <button className="btn sm" onClick={() => step(1)} aria-label="Next">
          →
        </button>
        <h2 style={{ marginRight: 'auto' }}>{title}</h2>
        <select value={who} onChange={(e) => setWho(e.target.value)} style={{ width: 'auto' }} aria-label="Instructor filter">
          <option value="all">All lessons</option>
          {me.role === 'instructor' && <option value="me">My lessons</option>}
          {instructors(db).map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 'auto' }} aria-label="Status filter">
          <option value="all">Any status</option>
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {total === 0 && <Empty icon="📭">No lessons are scheduled in this period.</Empty>}
      {view === 'week' ? (
        <div className="cal-week">
          {days.map((d) => {
            const ls = dayLessons(d)
            return (
              <div key={d} className={`cal-day ${dayKey(d) === dayKey(now) ? 'today' : ''}`}>
                <div className="cal-day-head" onClick={() => nav(`/day/${dayKey(d)}`)}>
                  <span>
                    <span className="muted small">{DAY_SHORT[new Date(d).getDay()]}</span> <span className="n">{new Date(d).getDate()}</span>
                  </span>
                  <span className="cal-counts">
                    {groups(ls)} group{groups(ls) === 1 ? '' : 's'} · {working(ls)} instr.
                  </span>
                </div>
                {ls.map((l) => {
                  const st = lessonStatus(l, now)
                  const ids = instructorIds(l)
                  return (
                    <div key={l.id} className={`cal-chip c-${st.split(' ')[0]} ${holds(l, me.id) ? 'mine' : ''}`} onClick={() => nav(`/lesson/${l.id}`)} title={st}>
                      <b>{fmtTime(l.start)}</b> {l.type}
                      <div className="muted">
                        {l.groupSize} · {ids.length ? ids.map((id) => userById(db, id)?.name.split(' ')[0]).join(' & ') : 'no instructor'} · {st}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="cal-month">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <div key={d} className="dow">
              {DAY_SHORT[d]}
            </div>
          ))}
          {days.map((d) => {
            const ls = dayLessons(d)
            const open = ls.filter((l) => ['Unassigned', 'Available'].includes(lessonStatus(l, now))).length
            return (
              <div key={d} className={`cal-cell ${new Date(d).getMonth() !== month ? 'other' : ''} ${dayKey(d) === dayKey(now) ? 'today' : ''}`} onClick={() => nav(`/day/${dayKey(d)}`)}>
                <div className="n">{new Date(d).getDate()}</div>
                {groups(ls) > 0 && (
                  <>
                    <div>{groups(ls)} groups</div>
                    <div className="muted">{working(ls)} instructors</div>
                    {open > 0 && <div style={{ color: 'var(--warn)', fontWeight: 700 }}>{open} open</div>}
                    {ls.some((l) => holds(l, me.id)) && <span className="dot" style={{ background: 'var(--navy)' }} title="You're teaching" />}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}
      <div className="row tiny muted">
        {STATUSES.map((s) => (
          <span key={s} className={`cal-chip c-${s.split(' ')[0]}`} style={{ cursor: 'default' }}>
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
