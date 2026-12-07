// UC-15 View Owner Dashboard
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore } from '../../domain/store'
import { activeInstructors, checkFree, freeInstructorsFor, holds, instructorsRequired, isUpcoming, lessonStatus, openCount, withinAvailability } from '../../domain/rules'
import { DAY, DAY_SHORT, HOUR, addDays, dayKey, fmtDate, fmtDateTime, fmtDuration, fromDayKey, startOfDay } from '../../domain/time'
import { Alert, Countdown, Empty, LessonRow } from '../../components/ui'
import type { Lesson } from '../../domain/types'

export default function Dashboard() {
  const { db, now } = useStore()
  const nav = useNavigate()
  const open = (l: Lesson) => nav(`/lesson/${l.id}`)
  const [from, setFrom] = useState(dayKey(now))
  const [to, setTo] = useState(dayKey(addDays(now, 6)))
  const [focus, setFocus] = useState('')

  const upcoming = db.lessons.filter((l) => isUpcoming(l, now)).sort((a, b) => a.start - b.start)
  const windowMs = db.settings.alertWindowHours * HOUR
  const alerts = upcoming.filter((l) => openCount(l) > 0 && l.missingFields.length === 0 && l.start - now <= windowMs)
  const unassigned = upcoming.filter((l) => lessonStatus(l, now) === 'Unassigned')
  const awaiting = upcoming
    .filter((l) => l.positions.some((p) => p.state === 'assigned'))
    .sort((a, b) => minDeadline(a) - minDeadline(b))
  const available = upcoming.filter((l) => lessonStatus(l, now) === 'Available')
  const review = upcoming.filter((l) => l.missingFields.length > 0)
  const failed = upcoming.filter((l) => l.positions.some((p) => p.notificationFailed && p.instructorId) || l.fareHarborNotUpdated)

  const rangeStart = fromDayKey(from)
  const rangeEnd = fromDayKey(to) + DAY
  const days = useMemo(() => {
    const out: number[] = []
    for (let d = rangeStart; d < rangeEnd && out.length < 31; d = addDays(d, 1)) out.push(d)
    return out
  }, [rangeStart, rangeEnd])

  const inst = activeInstructors(db)
  const workload = inst
    .map((u) => ({ u, n: db.lessons.filter((l) => !l.cancelled && holds(l, u.id) && l.start >= rangeStart && l.start < rangeEnd).length }))
    .sort((a, b) => b.n - a.n)
  const maxLoad = Math.max(1, ...workload.map((w) => w.n))

  const demand = days.map((d) => {
    const ls = db.lessons.filter((l) => !l.cancelled && dayKey(l.start) === dayKey(d))
    const need = ls.reduce((s, l) => s + instructorsRequired(l.groupSize), 0)
    // An instructor counts as available that day if they have any weekly availability on that weekday and have not called out.
    const avail = inst.filter((u) => u.availability[new Date(d).getDay()].length > 0 && !db.callOuts.some((c) => c.instructorId === u.id && c.dates.includes(dayKey(d)))).length
    return { d, need, avail, lessons: ls.length }
  })
  const maxBar = Math.max(1, ...demand.map((x) => Math.max(x.need, x.avail)))
  const focusUser = inst.find((u) => u.id === focus)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>What needs attention, how work is spread, and upcoming demand.</p>
        </div>
        <Link className="btn primary" to="/assign">
          Assign lessons{unassigned.length ? ` (${unassigned.length})` : ''}
        </Link>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>⚠️ Needs an instructor soon</h2>
          <span className="small muted">Alert window: lessons starting within {db.settings.alertWindowHours} hours</span>
        </div>
        {alerts.length === 0 ? (
          <Alert kind="ok">All lessons inside the alert window are covered.</Alert>
        ) : (
          <div className="lesson-list">
            {alerts.map((l) => {
              const free = freeInstructorsFor(db, l).length
              return (
                <LessonRow
                  key={l.id}
                  lesson={l}
                  urgent
                  onClick={() => open(l)}
                  extra={
                    <div className="small" style={{ color: 'var(--danger)', fontWeight: 600 }}>
                      Starts in {fmtDuration(l.start - now)} · {openCount(l)} open position{openCount(l) > 1 ? 's' : ''} · {free === 0 ? 'no instructors free – reschedule with the client' : `${free} instructor${free > 1 ? 's' : ''} free`}
                    </div>
                  }
                />
              )
            })}
          </div>
        )}
      </div>

      {(review.length > 0 || failed.length > 0) && (
        <div className="card stack-sm">
          <h2>Problems to check</h2>
          {review.map((l) => (
            <Alert key={l.id} kind="warn">
              Booking #{l.bookingNumber} ({fmtDate(l.start)}) is missing: {l.missingFields.join(', ')}. <Link to={`/lesson/${l.id}`}>Review</Link>
            </Alert>
          ))}
          {failed.map((l) => (
            <Alert key={l.id} kind="error">
              {l.fareHarborNotUpdated ? `FareHarbor not updated for booking #${l.bookingNumber} – make the change in FareHarbor.` : `Notification failed for booking #${l.bookingNumber} – call the instructor.`} <Link to={`/lesson/${l.id}`}>Open</Link>
            </Alert>
          ))}
        </div>
      )}

      <div className="grid grid-3">
        <StatusList title="Unassigned" count={unassigned.length} empty="Nothing to assign.">
          {unassigned.slice(0, 6).map((l) => (
            <LessonRow key={l.id} lesson={l} onClick={() => nav(`/assign?lesson=${l.id}`)} />
          ))}
        </StatusList>
        <StatusList title="Awaiting acceptance" count={awaiting.length} empty="No assignments waiting.">
          {awaiting.slice(0, 6).map((l) => (
            <LessonRow
              key={l.id}
              lesson={l}
              onClick={() => open(l)}
              extra={
                <div className="small">
                  Deadline in <Countdown to={minDeadline(l)} />
                </div>
              }
            />
          ))}
        </StatusList>
        <StatusList title="Available (open to claim)" count={available.length} empty="No open lessons.">
          {available.slice(0, 6).map((l) => (
            <LessonRow key={l.id} lesson={l} onClick={() => open(l)} />
          ))}
        </StatusList>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Workload and demand</h2>
          <div className="row">
            <label className="field">
              From
              <input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
            </label>
            <label className="field">
              To
              <input type="date" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="grid grid-2">
          <div>
            <h3 className="small muted" style={{ marginBottom: 8 }}>
              LESSONS PER INSTRUCTOR · click a name for details
            </h3>
            <div className="stack-sm">
              {workload.map(({ u, n }) => (
                <button key={u.id} className="row" onClick={() => setFocus(focus === u.id ? '' : u.id)} style={{ border: 0, background: focus === u.id ? 'var(--teal-soft)' : 'transparent', padding: '3px 6px', borderRadius: 6, cursor: 'pointer', textAlign: 'left' }}>
                  <span style={{ width: 120 }} className="small">
                    {u.name}
                  </span>
                  <span style={{ flex: 1, background: '#eef2f4', borderRadius: 4, height: 14 }}>
                    <span style={{ display: 'block', width: `${(n / maxLoad) * 100}%`, background: 'var(--teal)', height: 14, borderRadius: 4 }} />
                  </span>
                  <span className="small bold" style={{ width: 24, textAlign: 'right' }}>
                    {n}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <h3 className="small muted" style={{ marginBottom: 8 }}>
              INSTRUCTORS NEEDED VS AVAILABLE
            </h3>
            <div className="demand" style={{ gridTemplateColumns: `repeat(${Math.min(days.length, 14)}, 1fr)` }}>
              {demand.slice(0, 14).map((x) => {
                const short = x.need > x.avail
                return (
                  <div key={x.d} className="demand-col" title={`${fmtDate(x.d)}: ${x.need} needed, ${x.avail} available, ${x.lessons} lessons`}>
                    <div className="demand-bars">
                      <div className={short ? 'bar-short' : 'bar-need'} style={{ height: `${(x.need / maxBar) * 100}%`, minHeight: 2 }} />
                      <div className="bar-avail" style={{ height: `${(x.avail / maxBar) * 100}%`, minHeight: 2 }} />
                    </div>
                    <b>
                      {x.need}/{x.avail}
                    </b>
                    <span className="muted">{DAY_SHORT[new Date(x.d).getDay()]}</span>
                    <span className="muted">{new Date(x.d).getDate()}</span>
                    {short && <span className="badge b-red">Short</span>}
                  </div>
                )
              })}
            </div>
            <div className="row tiny muted mt">
              <span>
                <span className="dot bar-need" /> needed
              </span>
              <span>
                <span className="dot bar-avail" /> available
              </span>
              <span>
                <span className="dot bar-short" /> more needed than available
              </span>
            </div>
          </div>
        </div>
        {focusUser && (
          <div className="note mt">
            <div className="row">
              <b>{focusUser.name}</b>
              <span className="muted small">
                {focusUser.email} · {focusUser.phone}
              </span>
              <button className="btn sm ghost right" onClick={() => setFocus('')}>
                Close
              </button>
            </div>
            <div className="small mt">
              <b>Weekly availability:</b>{' '}
              {focusUser.availability.map((r, i) => (r.length ? `${DAY_SHORT[i]} ${r.map((x) => `${x.start}–${x.end}`).join(', ')}` : null)).filter(Boolean).join(' · ') || 'None entered'}
            </div>
            <div className="lesson-list mt">
              {db.lessons
                .filter((l) => !l.cancelled && holds(l, focusUser.id) && l.start >= rangeStart && l.start < rangeEnd)
                .sort((a, b) => a.start - b.start)
                .map((l) => (
                  <LessonRow key={l.id} lesson={l} onClick={() => open(l)} extra={!withinAvailability(focusUser, l.start, l.end) || !checkFree(db, focusUser, l.start, l.end, l.id).ok ? <span className="badge b-red">Outside availability</span> : undefined} />
                ))}
            </div>
          </div>
        )}
      </div>
      <p className="tiny muted">Updated {fmtDateTime(now)} · start of today {fmtDate(startOfDay(now))}</p>
    </div>
  )
}

function minDeadline(l: Lesson) {
  return Math.min(...l.positions.filter((p) => p.state === 'assigned').map((p) => p.deadline ?? Infinity))
}

function StatusList({ title, count, empty, children }: { title: string; count: number; empty: string; children: React.ReactNode }) {
  return (
    <div className="card" style={{ marginTop: 0 }}>
      <div className="card-head">
        <h2>{title}</h2>
        <span className="badge b-gray">{count}</span>
      </div>
      {count === 0 ? <Empty icon="🏖️">{empty}</Empty> : <div className="lesson-list">{children}</div>}
    </div>
  )
}
