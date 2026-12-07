import { NavLink, Outlet } from 'react-router-dom'
import { useAuth, useMe } from '../auth'
import { useStore } from '../domain/store'
import { fmtDateTime, fmtDuration } from '../domain/time'
import { freeInstructorsFor, isUpcoming, openCount } from '../domain/rules'

interface NavItem {
  to: string
  label: string
  ico: string
  count?: number
  mobile?: boolean
  short?: string
}

export default function Layout() {
  const me = useMe()
  const { signOut } = useAuth()
  const { db, now } = useStore()

  let items: NavItem[]
  if (me.role === 'owner') {
    const needs = db.lessons.filter((l) => isUpcoming(l, now) && openCount(l) > 0 && l.missingFields.length === 0)
    const alerts = needs.filter((l) => l.start - now <= db.settings.alertWindowHours * 3_600_000).length
    const unassigned = db.lessons.filter((l) => isUpcoming(l, now) && l.missingFields.length === 0 && l.positions.some((p) => p.state === 'unassigned')).length
    items = [
      { to: '/dashboard', label: 'Dashboard', ico: '📊', count: alerts, mobile: true },
      { to: '/assign', label: 'Assign lessons', ico: '🧑‍🏫', count: unassigned, mobile: true },
      { to: '/calendar', label: 'Calendar', ico: '📅', mobile: true },
      { to: '/callout', label: 'Call-outs', ico: '🤒', mobile: true },
      { to: '/history', label: 'Lesson history', ico: '📚' },
      { to: '/instructors', label: 'Instructors', ico: '👥', mobile: true },
    ]
  } else {
    const awaiting = db.lessons.filter((l) => !l.cancelled && l.positions.some((p) => p.instructorId === me.id && p.state === 'assigned')).length
    const available = db.lessons.filter((l) => isUpcoming(l, now) && l.positions.some((p) => p.state === 'available') && freeInstructorsFor(db, l).some((u) => u.id === me.id)).length
    items = [
      { to: '/awaiting', label: 'Awaiting acceptance', ico: '✅', count: awaiting, mobile: true },
      { to: '/available', label: 'Available lessons', ico: '🙋', count: available, mobile: true },
      { to: '/calendar', label: 'Calendar', ico: '📅', mobile: true },
      { to: `/day`, label: 'My day', short: 'Today', ico: '🏄', mobile: true },
      { to: '/notes', label: 'Lesson notes', ico: '📝' },
      { to: '/availability', label: 'Availability', ico: '🕒', mobile: true },
      { to: '/history', label: 'Lesson history', ico: '📚' },
    ]
  }

  const offset = db.demo.clockOffset
  return (
    <div className="shell">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <img src="./favicon.svg" alt="" />
          <span>
            CC Surf School <small>· Scheduling</small>
          </span>
        </NavLink>
        <div className="spacer" />
        <div className="userchip">
          <span>
            {me.name.split(' ')[0]} <span className="role">({me.role === 'owner' ? 'Owner' : 'Instructor'})</span>
          </span>
          <button onClick={() => signOut()}>Sign out</button>
        </div>
      </header>
      <div className="demo-clock">
        <span>
          🕒 Demo time: <b>{fmtDateTime(now)}</b>
          {offset !== 0 && <> (+{fmtDuration(offset)} ahead of real time)</>}
        </span>
        {db.demo.schedulerPaused && <span className="badge b-red">Scheduled check paused</span>}
        {db.demo.fareHarborApiDown && <span className="badge b-red">FareHarbor API down – using email fallback</span>}
      </div>
      <div className="body">
        <nav className="sidenav" aria-label="Main">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to}>
              <span>{i.ico}</span>
              {i.label}
              {!!i.count && <span className="navcount">{i.count}</span>}
            </NavLink>
          ))}
        </nav>
        <main className="content">
          <Outlet />
        </main>
      </div>
      <nav className="bottomnav" aria-label="Main mobile">
        {items
          .filter((i) => i.mobile)
          .slice(0, 5)
          .map((i) => (
            <NavLink key={i.to} to={i.to}>
              <span className="ico">{i.ico}</span>
              {i.short ?? i.label.split(' ')[0]}
              {!!i.count && <span className="navcount">{i.count}</span>}
            </NavLink>
          ))}
      </nav>
    </div>
  )
}
