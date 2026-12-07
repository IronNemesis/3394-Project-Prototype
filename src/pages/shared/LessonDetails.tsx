// UC-10 View Lesson Details, plus the owner's actions on a lesson:
// UC-16 Cancel or Reschedule Lesson, UC-14 Edit Lesson History, and reviewing an incomplete booking.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMe } from '../../auth'
import { useStore } from '../../domain/store'
import { checkFree, holds, instructorIds, instructors, isOpen, lessonStatus, repeatClientMatches, userById } from '../../domain/rules'
import { acceptLesson, cancelLesson, editLessonRecord, markReviewed, openToAvailable, removeFromLesson, rescheduleLesson } from '../../domain/ops'
import { dayKey, fmtDate, fmtDateLong, fmtDateTime, fmtRange, toHM } from '../../domain/time'
import { Alert, Countdown, Modal, StatusBadge, useResultToast } from '../../components/ui'
import type { Lesson, Result } from '../../domain/types'

const NP = <span className="muted">Not provided</span>

export default function LessonDetails() {
  const { id } = useParams()
  const me = useMe()
  const { db, now } = useStore()
  const nav = useNavigate()
  const toast = useResultToast()
  const [modal, setModal] = useState<'reschedule' | 'cancel' | 'edit' | null>(null)
  const lesson = db.lessons.find((l) => l.id === id)
  if (!lesson) return <Alert kind="error">Lesson not found.</Alert>

  const isOwner = me.role === 'owner'
  const status = lessonStatus(lesson, now)
  const past = lesson.start <= now
  const mine = holds(lesson, me.id)
  const myPos = lesson.positions.find((p) => p.instructorId === me.id)
  const canSeeNotes = isOwner || mine || lesson.notes.some((n) => n.authorId === me.id)
  const matches = isOwner ? repeatClientMatches(db, lesson) : []
  const freeForMe = !isOwner && lesson.positions.some((p) => p.state === 'available') && checkFree(db, me, lesson.start, lesson.end, lesson.id).ok && !mine

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <button className="btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => nav(-1)}>
            ← Back
          </button>
          <h1 className="mt">
            {lesson.type}
          </h1>
          <p>
            {fmtDateLong(lesson.start)} · {fmtRange(lesson.start, lesson.end)}
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {lesson.cancelled && (
        <Alert kind="error">
          Cancelled {fmtDateTime(lesson.cancelled.at)} by {lesson.cancelled.by}. Reason: {lesson.cancelled.reason}.
        </Alert>
      )}
      {lesson.missingFields.length > 0 && (
        <Alert kind="warn">
          FareHarbor did not provide: {lesson.missingFields.join(', ')}. {isOwner && 'Check the booking in FareHarbor, then mark it reviewed.'}
          {isOwner && (
            <div className="mt">
              <button className="btn sm" onClick={() => toast(markReviewed(lesson.id))}>
                Mark reviewed
              </button>
            </div>
          )}
        </Alert>
      )}
      {isOwner && lesson.fareHarborNotUpdated && <Alert kind="error">FareHarbor not updated – make this change in FareHarbor yourself.</Alert>}

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2>Booking</h2>
          <dl className="kv mt">
            <dt>Date</dt>
            <dd>{fmtDate(lesson.start)}</dd>
            <dt>Time</dt>
            <dd>{fmtRange(lesson.start, lesson.end)}</dd>
            <dt>Lesson type</dt>
            <dd>
              {lesson.type} <span className="muted small">({lesson.type === 'Group Lesson' ? 'public group' : lesson.type === 'Kayak Tour' ? 'tour' : 'private'})</span>
            </dd>
            <dt>Group size</dt>
            <dd>
              {lesson.groupSize}
              {lesson.actualStudents != null && <span className="muted small"> · actual {lesson.actualStudents}</span>}
            </dd>
            <dt>Meeting location</dt>
            <dd>{lesson.location || NP}</dd>
            <dt>Clients</dt>
            <dd>
              {lesson.clients.length
                ? lesson.clients.map((c, i) => (
                    <div key={i}>
                      {c.firstName} {c.lastName}{' '}
                      <span className="muted small">
                        · age {c.age ?? 'not provided'} · {c.skillLevel ?? 'skill not provided'}
                      </span>
                    </div>
                  ))
                : NP}
            </dd>
            <dt>Customer notes</dt>
            <dd>{lesson.customerNotes || <span className="muted">None</span>}</dd>
            {isOwner && (
              <>
                <dt>Contact</dt>
                <dd>{lesson.contact && lesson.contact.name ? `${lesson.contact.name} · ${lesson.contact.phone} · ${lesson.contact.email}` : NP}</dd>
                <dt>FareHarbor #</dt>
                <dd>
                  {lesson.bookingNumber} <span className="muted small">· via {lesson.source}</span>
                </dd>
              </>
            )}
          </dl>
          {!isOwner && <p className="tiny muted mt">Client contact details are only visible to the owner.</p>}
        </div>

        <div className="stack">
          <div className="card stack-sm">
            <h2>Instructors</h2>
            {lesson.positions.map((p, i) => {
              const u = userById(db, p.instructorId)
              return (
                <div key={p.id} className="row note">
                  <span className="small muted">#{i + 1}</span>
                  <b>{u ? u.name : 'Open'}</b>
                  {p.instructorId === me.id && <span className="badge b-mine">You</span>}
                  <span className={`badge b-${p.state === 'accepted' ? 'Accepted' : p.state === 'assigned' ? 'Assigned' : p.state === 'available' ? 'Available' : 'Unassigned'}`}>{p.state === 'unassigned' ? 'Unassigned' : p.state[0].toUpperCase() + p.state.slice(1)}</span>
                  {p.notificationFailed && isOwner && <span className="badge b-red">Notification failed</span>}
                  {p.state === 'assigned' && p.deadline && !lesson.cancelled && (
                    <span className="small">
                      accept by {fmtDateTime(p.deadline)} (<Countdown to={p.deadline} />)
                    </span>
                  )}
                  {isOwner && !past && !lesson.cancelled && p.instructorId && (
                    <button className="btn sm ghost right" onClick={() => toast(removeFromLesson(lesson.id, p.instructorId!, null))}>
                      Remove → open
                    </button>
                  )}
                </div>
              )
            })}
            <p className="tiny muted">One instructor per 5 students.</p>
          </div>

          <div className="card stack-sm">
            <h2>Actions</h2>
            <div className="row">
              {isOwner && !past && !lesson.cancelled && (
                <>
                  {lesson.positions.some(isOpen) && lesson.missingFields.length === 0 && (
                    <Link className="btn primary" to={`/assign?lesson=${lesson.id}`}>
                      Assign instructor
                    </Link>
                  )}
                  {lesson.positions.some((p) => p.state === 'unassigned') && lesson.missingFields.length === 0 && (
                    <button className="btn" onClick={() => toast(openToAvailable(lesson.id))}>
                      Open to Available
                    </button>
                  )}
                  <button className="btn" onClick={() => setModal('reschedule')}>
                    Reschedule
                  </button>
                  <button className="btn danger" onClick={() => setModal('cancel')}>
                    Cancel lesson
                  </button>
                </>
              )}
              {isOwner && past && (
                <button className="btn" onClick={() => setModal('edit')}>
                  Edit lesson record
                </button>
              )}
              {!isOwner && myPos?.state === 'assigned' && !lesson.cancelled && (
                <button className="btn primary" onClick={() => toast(acceptLesson(lesson.id, me.id))}>
                  ✓ Accept lesson
                </button>
              )}
              {freeForMe && (
                <Link className="btn primary" to="/available">
                  Claim in Available lessons
                </Link>
              )}
              {!isOwner && past && mine && !lesson.cancelled && (
                <Link className="btn" to={`/notes?lesson=${lesson.id}`}>
                  Log lesson notes
                </Link>
              )}
              <Link className="btn ghost" to={`/day/${dayKey(lesson.start)}`}>
                Daily schedule
              </Link>
            </div>
          </div>
        </div>
      </div>

      {matches.length > 0 && (
        <div className="card stack-sm">
          <h2>🔁 Previous lessons for these clients</h2>
          <p className="small muted">Matched by first and last name only.</p>
          {matches.map((m) => (
            <div key={m.clientName} className="note">
              <b>{m.clientName}</b> – {fmtDate(m.lesson.start)} {m.lesson.type} with {m.instructorIds.map((x) => userById(db, x)?.name).join(' & ') || 'no instructor'}
              {m.lesson.notes.map((n) => (
                <div key={n.id} className="small mt">
                  “{n.text}” <span className="muted">– {userById(db, n.authorId)?.name}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {canSeeNotes && lesson.notes.length > 0 && (
        <div className="card stack-sm">
          <h2>Lesson notes</h2>
          {lesson.notes.map((n) => (
            <div key={n.id} className="note">
              {n.text || <span className="muted">(no text)</span>}
              <div className="tiny muted mt">
                {userById(db, n.authorId)?.name} · {fmtDateTime(n.editedAt ?? n.at)}
                {n.actualStudents != null && ` · ${n.actualStudents} students`}
              </div>
            </div>
          ))}
        </div>
      )}

      {isOwner && (
        <div className="card">
          <h2>Change history</h2>
          {lesson.changes.length === 0 && lesson.releases.length === 0 ? (
            <p className="small muted mt">No changes.</p>
          ) : (
            <div className="timeline mt">
              {[...lesson.changes].reverse().map((c, i) => (
                <div key={i}>
                  <b>{c.field}</b>: {c.old && <s className="muted">{c.old}</s>} {c.old && '→'} {c.new}
                  <div className="tiny muted">
                    {fmtDateTime(c.at)} · {c.by}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {modal === 'reschedule' && <RescheduleModal lesson={lesson} onClose={() => setModal(null)} />}
      {modal === 'cancel' && <CancelModal lesson={lesson} onClose={() => setModal(null)} />}
      {modal === 'edit' && <EditRecordModal lesson={lesson} onClose={() => setModal(null)} />}
    </div>
  )
}

function RescheduleModal({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const toast = useResultToast()
  const [date, setDate] = useState(dayKey(lesson.start))
  const [time, setTime] = useState(toHM(lesson.start))
  const [keep, setKeep] = useState(false)
  const [r, setR] = useState<Result | null>(null)
  const held = instructorIds(lesson)
  const save = () => {
    const res = rescheduleLesson(lesson.id, date, time, keep)
    setR(res)
    if (res.ok) {
      toast(res)
      onClose()
    }
  }
  return (
    <Modal title="Reschedule lesson" onClose={onClose}>
      <div className="stack">
        <p className="small muted">Arrange the new time with the client first. The lesson keeps its length.</p>
        <div className="grid grid-2">
          <label className="field">
            New date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="field">
            New start time
            <input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        {held.length > 0 && (
          <label className="check">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /> Keep the same instructor{held.length > 1 ? 's' : ''} (they must re-accept)
          </label>
        )}
        <p className="tiny muted">
          {keep ? 'The system checks they are free at the new time.' : 'Assigned instructors are removed and emailed; the lesson goes back to Unassigned (or Available if it is under 24 hours away).'}
        </p>
        {r && !r.ok && <Alert kind="error">{r.error}</Alert>}
        <button className="btn primary" onClick={save}>
          Reschedule
        </button>
      </div>
    </Modal>
  )
}

function CancelModal({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const toast = useResultToast()
  const [reason, setReason] = useState('Weather')
  const [other, setOther] = useState('')
  const [r, setR] = useState<Result | null>(null)
  const save = () => {
    const res = cancelLesson(lesson.id, reason === 'Other' ? other : reason)
    setR(res)
    if (res.ok) {
      toast(res)
      onClose()
    }
  }
  return (
    <Modal title="Cancel lesson" onClose={onClose}>
      <div className="stack">
        <label className="field">
          Reason
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            <option>No instructor available</option>
            <option>Weather</option>
            <option>Client request</option>
            <option>Other</option>
          </select>
        </label>
        {reason === 'Other' && <input type="text" placeholder="Reason" value={other} onChange={(e) => setOther(e.target.value)} />}
        {r && !r.ok && <Alert kind="error">{r.error}</Alert>}
        <Alert kind="warn">Assigned instructors are removed and emailed, and the booking is marked cancelled in FareHarbor.</Alert>
        <button className="btn danger" onClick={save}>
          Cancel this lesson
        </button>
      </div>
    </Modal>
  )
}

function EditRecordModal({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const { db } = useStore()
  const toast = useResultToast()
  const [ids, setIds] = useState<string[]>(instructorIds(lesson).length ? instructorIds(lesson) : [''])
  const [actual, setActual] = useState(lesson.actualStudents != null ? String(lesson.actualStudents) : '')
  const [status, setStatus] = useState<'Completed' | 'Cancelled'>(lesson.cancelled ? 'Cancelled' : 'Completed')
  const [note, setNote] = useState('')
  const [r, setR] = useState<Result | null>(null)
  const save = () => {
    const res = editLessonRecord(lesson.id, { instructorIds: ids.filter(Boolean), actualStudents: actual, status, ownerNote: note })
    setR(res)
    if (res.ok) {
      toast(res)
      onClose()
    }
  }
  return (
    <Modal title="Edit lesson record" onClose={onClose}>
      <div className="stack">
        <p className="small muted">Correct who taught this lesson and what happened. Every change is recorded with your name, the time, and the previous value.</p>
        <div className="stack-sm">
          <div className="small bold muted">Instructor(s) of record – choose a substitute if someone else taught</div>
          {ids.map((v, i) => (
            <div key={i} className="row">
              <select value={v} onChange={(e) => setIds(ids.map((x, j) => (j === i ? e.target.value : x)))} style={{ flex: 1 }}>
                <option value="">None</option>
                {instructors(db).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
              {ids.length > 1 && (
                <button className="btn ghost sm" onClick={() => setIds(ids.filter((_, j) => j !== i))}>
                  ✕
                </button>
              )}
            </div>
          ))}
          <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setIds([...ids, ''])}>
            + Add instructor
          </button>
        </div>
        <div className="grid grid-2">
          <label className="field">
            Actual students
            <input type="number" min={0} value={actual} onChange={(e) => setActual(e.target.value)} />
          </label>
          <label className="field">
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as 'Completed' | 'Cancelled')}>
              <option>Completed</option>
              <option>Cancelled</option>
            </select>
          </label>
        </div>
        <label className="field">
          Add a note (optional)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        {r && !r.ok && <Alert kind="error">{r.error}</Alert>}
        <button className="btn primary" onClick={save}>
          Save corrections
        </button>
      </div>
    </Modal>
  )
}
