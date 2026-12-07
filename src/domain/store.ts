// Browser-only persistence. The whole database lives in localStorage so the prototype
// needs no server; open two tabs as two different users to see changes sync live.
import { useSyncExternalStore } from 'react'
import type { DB } from './types'
import { runScheduler } from './scheduler'
import { seed } from './seed'

const KEY = 'ccss-scheduling-db-v3'

interface Snapshot {
  db: DB
  now: number
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed.schema === 3) return parsed
    }
  } catch {
    /* fall through to a fresh seed */
  }
  const fresh = seed(Date.now())
  localStorage.setItem(KEY, JSON.stringify(fresh))
  return fresh
}

let snap: Snapshot = (() => {
  const db = load()
  return { db, now: Date.now() + db.demo.clockOffset }
})()
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

function publish(db: DB) {
  snap = { db, now: Date.now() + db.demo.clockOffset }
  emit()
}

function persist(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db))
  publish(db)
}

export const getSnapshot = () => snap
export const getDB = () => snap.db
export const clock = (db: DB = snap.db) => Date.now() + db.demo.clockOffset

export function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Apply a change to a copy of the database, run the scheduled checks, then save. */
export function commit<T>(fn: (draft: DB, now: number) => T): T {
  const draft = structuredClone(snap.db)
  const t = clock(draft)
  const result = fn(draft, t)
  runScheduler(draft, clock(draft))
  persist(draft)
  return result
}

/** Replace the database outright (demo reset). */
export function replaceDB(db: DB) {
  persist(db)
}

export function freshSeed() {
  persist(seed(Date.now()))
}

// Timer: re-render clocks and run the scheduled checks every 10 seconds.
setInterval(() => {
  const draft = structuredClone(snap.db)
  if (runScheduler(draft, clock(draft))) persist(draft)
  else publish(snap.db)
}, 10_000)

// Another tab saved a change: pick it up.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return
  try {
    publish(JSON.parse(e.newValue) as DB)
  } catch {
    /* ignore */
  }
})

export function useStore(): Snapshot {
  return useSyncExternalStore(subscribe, getSnapshot)
}
