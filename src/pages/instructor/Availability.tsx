// UC-11 Edit Availability and Preferences
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMe } from '../../auth'
import { useStore } from '../../domain/store'
import { saveAvailability, validateAvailability } from '../../domain/ops'
import { AGE_GROUPS, SKILL_LEVELS, type Preferences, type WeeklyAvailability } from '../../domain/types'
import { DAY_NAMES, DAY_SHORT } from '../../domain/time'
import { Alert, LessonRow, useResultToast } from '../../components/ui'

// Show Monday first.
const ORDER = [1, 2, 3, 4, 5, 6, 0]

export default function Availability() {
  const me = useMe()
  const nav = useNavigate()
  const { db } = useStore()
  const toast = useResultToast()
  const [av, setAv] = useState<WeeklyAvailability>(() => structuredClone(me.availability))
  const [prefs, setPrefs] = useState<Preferences>(() => structuredClone(me.preferences))
  const [maxText, setMaxText] = useState(String(me.preferences.maxLessonsPerDay))
  const [errors, setErrors] = useState<string[]>([])
  const [outside, setOutside] = useState<string[]>([])
  const [copyFrom, setCopyFrom] = useState<number | null>(null)
  const [copyTo, setCopyTo] = useState<number[]>([])

  const setRange = (d: number, i: number, k: 'start' | 'end', v: string) =>
    setAv((a) => a.map((rs, di) => (di === d ? rs.map((r, ri) => (ri === i ? { ...r, [k]: v } : r)) : rs)))
  const addRange = (d: number) => setAv((a) => a.map((rs, di) => (di === d ? [...rs, { start: rs.length ? rs[rs.length - 1].end : '08:00', end: '17:00' }] : rs)))
  const removeRange = (d: number, i: number) => setAv((a) => a.map((rs, di) => (di === d ? rs.filter((_, ri) => ri !== i) : rs)))
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const doCopy = () => {
    if (copyFrom == null) return
    setAv((a) => a.map((rs, di) => (copyTo.includes(di) ? structuredClone(a[copyFrom]) : rs)))
    setCopyFrom(null)
    setCopyTo([])
  }

  const save = () => {
    const p = { ...prefs, maxLessonsPerDay: Number(maxText) }
    const errs = validateAvailability(av, p)
    setErrors(errs)
    if (errs.length) return
    const r = saveAvailability(me.id, av, p)
    if (r.ok) {
      toast(r)
      setOutside(r.value)
    } else setErrors(r.details ?? [r.error])
  }

  const outsideLessons = outside.map((id) => db.lessons.find((l) => l.id === id)!).filter(Boolean)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Availability & preferences</h1>
          <p>The hours you can teach each week. The owner's suggestions and your Available lessons use these.</p>
        </div>
        <button className="btn primary" onClick={save}>
          Save
        </button>
      </div>
      {!me.hasSetAvailability && <Alert kind="info">Welcome! Enter the hours you can teach each week, then save. You can change them any time.</Alert>}
      {errors.length > 0 && (
        <Alert kind="error">
          Fix these entries before saving:
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}
      {outsideLessons.length > 0 && (
        <div className="card stack-sm">
          <Alert kind="warn">These lessons fall outside your new availability. They stay assigned to you until the owner changes them – let Justin know.</Alert>
          <div className="lesson-list">
            {outsideLessons.map((l) => (
              <LessonRow key={l.id} lesson={l} me={me.id} onClick={() => nav(`/lesson/${l.id}`)} />
            ))}
          </div>
        </div>
      )}
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h2>Weekly hours</h2>
          {ORDER.map((d) => (
            <div key={d} className="avail-row">
              <div>
                <div className="bold">{DAY_NAMES[d]}</div>
                <button className="btn ghost sm" style={{ paddingLeft: 0 }} onClick={() => (setCopyFrom(d), setCopyTo([]))} disabled={!av[d].length}>
                  Copy to…
                </button>
              </div>
              <div>
                {av[d].length === 0 && <div className="small muted" style={{ marginBottom: 6 }}>Not available</div>}
                {av[d].map((r, i) => (
                  <div key={i} className="range">
                    <input type="time" step={900} value={r.start} onChange={(e) => setRange(d, i, 'start', e.target.value)} aria-label={`${DAY_NAMES[d]} start`} />
                    <span>to</span>
                    <input type="time" step={900} value={r.end} onChange={(e) => setRange(d, i, 'end', e.target.value)} aria-label={`${DAY_NAMES[d]} end`} />
                    <button className="btn ghost sm" onClick={() => removeRange(d, i)} aria-label="Remove">
                      ✕
                    </button>
                  </div>
                ))}
                <button className="btn sm" onClick={() => addRange(d)}>
                  + Add hours
                </button>
                {copyFrom === d && (
                  <div className="note mt stack-sm">
                    <div className="small bold">Copy {DAY_NAMES[d]}'s hours to:</div>
                    <div className="chips">
                      {ORDER.filter((x) => x !== d).map((x) => (
                        <button key={x} className={`chip-toggle ${copyTo.includes(x) ? 'on' : ''}`} onClick={() => setCopyTo(toggle(copyTo, x))}>
                          {DAY_SHORT[x]}
                        </button>
                      ))}
                    </div>
                    <div className="row">
                      <button className="btn sm primary" disabled={!copyTo.length} onClick={doCopy}>
                        Copy
                      </button>
                      <button className="btn sm" onClick={() => setCopyFrom(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="card stack">
          <h2>Preferences</h2>
          <p className="small muted" style={{ marginTop: -8 }}>
            Used for suggestions only – you may still be assigned lessons outside them.
          </p>
          <div className="stack-sm">
            <div className="small bold muted">Age groups</div>
            <div className="chips">
              {AGE_GROUPS.map((g) => (
                <button key={g} className={`chip-toggle ${prefs.ageGroups.includes(g) ? 'on' : ''}`} onClick={() => setPrefs({ ...prefs, ageGroups: toggle(prefs.ageGroups, g) })}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div className="stack-sm">
            <div className="small bold muted">Skill levels</div>
            <div className="chips">
              {SKILL_LEVELS.map((s) => (
                <button key={s} className={`chip-toggle ${prefs.skillLevels.includes(s) ? 'on' : ''}`} onClick={() => setPrefs({ ...prefs, skillLevels: toggle(prefs.skillLevels, s) })}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <label className="field" style={{ maxWidth: 200 }}>
            Most lessons per day
            <input type="number" min={1} step={1} value={maxText} onChange={(e) => setMaxText(e.target.value)} />
          </label>
          <button className="btn primary" onClick={save}>
            Save availability & preferences
          </button>
        </div>
      </div>
    </div>
  )
}
