import { NavLink, Outlet } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  Clock,
  Hand,
  Inbox,
  LayoutDashboard,
  LogOut,
  NotebookPen,
  UserCog,
  UserMinus,
  Users,
  Sun as Today,
  PauseCircle,
  CloudOff,
  FlaskConical,
} from 'lucide-react'
import { useAuth, useMe } from '../auth'
import { useStore } from '../domain/store'
import { fmtDateTime, fmtDuration } from '../domain/time'
import { freeInstructorsFor, isUpcoming, openCount } from '../domain/rules'
import Logo from './Logo'
import { initials } from './initials'
import ThemeToggle from './ThemeToggle'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  count?: number
  mobile?: boolean
  short?: string
  section: string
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
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, count: alerts, mobile: true, section: 'Overview' },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays, mobile: true, section: 'Overview' },
      { to: '/assign', label: 'Assign lessons', short: 'Assign', icon: UserCog, count: unassigned, mobile: true, section: 'Staffing' },
      { to: '/callout', label: 'Call-outs', icon: UserMinus, mobile: true, section: 'Staffing' },
      { to: '/instructors', label: 'Instructors', icon: Users, mobile: true, section: 'Staffing' },
      { to: '/history', label: 'Lesson history', icon: BookOpen, section: 'Records' },
    ]
  } else {
    const awaiting = db.lessons.filter((l) => !l.cancelled && l.positions.some((p) => p.instructorId === me.id && p.state === 'assigned')).length
    const available = db.lessons.filter((l) => isUpcoming(l, now) && l.positions.some((p) => p.state === 'available') && freeInstructorsFor(db, l).some((u) => u.id === me.id)).length
    items = [
      { to: '/awaiting', label: 'Awaiting acceptance', short: 'Accept', icon: Inbox, count: awaiting, mobile: true, section: 'My lessons' },
      { to: '/available', label: 'Available lessons', short: 'Open', icon: Hand, count: available, mobile: true, section: 'My lessons' },
      { to: '/day', label: 'My day', short: 'Today', icon: Today, mobile: true, section: 'My lessons' },
      { to: '/calendar', label: 'Calendar', icon: CalendarRange, mobile: true, section: 'Schedule' },
      { to: '/availability', label: 'Availability', icon: Clock, mobile: true, section: 'Schedule' },
      { to: '/notes', label: 'Lesson notes', icon: NotebookPen, section: 'Records' },
      { to: '/history', label: 'Lesson history', icon: BookOpen, section: 'Records' },
    ]
  }
  const sections = [...new Set(items.map((i) => i.section))]
  const role = me.role === 'owner' ? 'Owner' : 'Instructor'
  const offset = db.demo.clockOffset

  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand">
          <Logo on="dark" />
          <div>
            <b>Central Coast Surf</b>
            <span>Lesson scheduling</span>
          </div>
        </NavLink>
        <nav aria-label="Main">
          {sections.map((s) => (
            <div key={s}>
              <div className="section">{s}</div>
              {items
                .filter((i) => i.section === s)
                .map((i) => (
                  <NavLink key={i.to} to={i.to}>
                    <i.icon size={17} />
                    {i.label}
                    {!!i.count && <span className="navcount">{i.count}</span>}
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>
        <div className="me">
          <span className="avatar">{initials(me.name)}</span>
          <div className="who">
            <b>{me.name}</b>
            <span>{role}</span>
          </div>
          <button onClick={() => signOut()} aria-label="Sign out" title="Sign out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <NavLink to="/" className="brand-sm">
            <Logo />
            <span className="brand-text">CC Surf</span>
          </NavLink>
          <span className="pill demo" title="Simulated clock – change it in the Demo panel">
            <FlaskConical size={14} />
            <span className="hide-sm">Demo time</span>
            <b>{fmtDateTime(now)}</b>
            {offset !== 0 && <span className="hide-sm">· +{fmtDuration(offset)}</span>}
          </span>
          {db.demo.schedulerPaused && (
            <span className="pill danger" title="Scheduled check paused">
              <PauseCircle size={14} />
              <span className="hide-sm">Scheduled check paused</span>
            </span>
          )}
          {db.demo.fareHarborApiDown && (
            <span className="pill danger" title="FareHarbor API down – using email fallback">
              <CloudOff size={14} />
              <span className="hide-sm">FareHarbor API down</span>
            </span>
          )}
          <div className="spacer" />
          <ThemeToggle />
          <button className="icon-btn hide-lg" onClick={() => signOut()} aria-label="Sign out" title="Sign out">
            <LogOut size={16} />
          </button>
        </header>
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
              <i.icon size={20} />
              {i.short ?? i.label}
              {!!i.count && <span className="navcount">{i.count}</span>}
            </NavLink>
          ))}
      </nav>
    </div>
  )
}
