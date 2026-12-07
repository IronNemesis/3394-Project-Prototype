// UC-9 View Daily Schedule
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMe } from '../../auth'
import { useStore } from '../../domain/store'
import { holds, instructorIds, lessonStatus, userById } from '../../domain/rules'
import { addDays, dayKey, fmtDateLong, fmtRange, fromDayKey } from '../../domain/time'
import { Empty, LessonRow } from '../../components/ui'

export default function DailySchedule() {
  const me = useMe()
  const { db, now } = useStore()
  const nav = useNavigate()
  const { date = dayKey(now) } = useParams()
  const [onlyMine, setOnlyMine] = useState(false)
  const day = fromDayKey(date)

  const all = db.lessons.filter((l) => dayKey(l.start) === date).sort((a, b) => a.start - b.start)
  const lessons = onlyMine ? all.filter((l) => holds(l, me.id)) : all
  const active = all.filter((l) => !l.cancelled)
  const staff = [...new Set(active.flatMap(instructorIds))].map((id) => userById(db, id)!).sort((a, b) => a.name.localeCompare(b.name))
  const go = (n: number) => nav(`/day/${dayKey(addDays(day, n))}`)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{fmtDateLong(day)}</h1>
          <p>
            {active.length} group{active.length === 1 ? '' : 's'} · {staff.length} instructor{staff.length === 1 ? '' : 's'} working
          </p>
        </div>
        <div className="row">
          <button className="btn sm" onClick={() => go(-1)}>
            ← Prev
          </button>
          <input type="date" value={date} onChange={(e) => e.target.value && nav(`/day/${e.target.value}`)} style={{ width: 'auto' }} />
          <button className="btn sm" onClick={() => go(1)}>
            Next →
          </button>
        </div>
      </div>
      {me.role === 'instructor' && (
        <label className="check small">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Only my lessons
        </label>
      )}
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2>Lessons</h2>
          {lessons.length === 0 ? (
            <Empty icon="🏝️">{onlyMine ? "You have no lessons this day." : 'No lessons this day.'}</Empty>
          ) : (
            <div className="lesson-list mt">
              {lessons.map((l) => {
                const status = lessonStatus(l, now)
                const priv = l.type !== 'Group Lesson' && l.type !== 'Kayak Tour'
                return (
                  <LessonRow
                    key={l.id}
                    lesson={l}
                    me={me.id}
                    onClick={() => nav(`/lesson/${l.id}`)}
                    extra={
                      <div className="row" style={{ gap: 4, marginTop: 2 }}>
                        <span className={`badge ${priv ? 'b-mine' : 'b-teal'}`}>{priv ? 'Private' : l.type === 'Kayak Tour' ? 'Tour' : 'Public group'}</span>
                        {l.positions.length > 1 && status !== 'Cancelled' && <span className="badge b-Needs">Needs {l.positions.length} instructors</span>}
                      </div>
                    }
                  />
                )
              })}
            </div>
          )}
        </div>
        <div className="card">
          <h2>Who's working</h2>
          {staff.length === 0 ? (
            <Empty icon="😴">No instructors scheduled.</Empty>
          ) : (
            <div className="stack-sm mt">
              {staff.map((u) => {
                const theirs = active.filter((l) => holds(l, u.id))
                return (
                  <div key={u.id} className="note">
                    <div className="row">
                      <b>{u.name}</b>
                      {u.id === me.id && <span className="badge b-mine">You</span>}
                      <span className="small muted right">{theirs.length} lesson{theirs.length > 1 ? 's' : ''}</span>
                    </div>
                    {theirs.map((l) => (
                      <div key={l.id} className="small">
                        {fmtRange(l.start, l.end)} · {l.type} ({l.groupSize}) · {l.location.split(' – ')[0]}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
