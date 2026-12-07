// UC-18 Log In
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth'
import { login } from '../../domain/ops'
import { useStore } from '../../domain/store'
import { DEMO_PASSWORD } from '../../domain/seed'
import { Alert } from '../../components/ui'

export default function Login() {
  const { signIn, notice } = useAuth()
  const { db } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = login(email, password)
    if (r.ok) signIn(r.value)
    else setError(r.error)
  }

  const quick = (em: string) => {
    setEmail(em)
    setPassword(DEMO_PASSWORD)
    setError(null)
  }

  const people = db.users.filter((u) => u.active && u.password)
  return (
    <div className="login-wrap">
      <div className="login-card stack">
        <div>
          <div className="brand">
            <img src="./favicon.svg" alt="" width={28} height={28} /> Central Coast Surf School
          </div>
          <p className="muted small">Lesson scheduling · sign in to see your lessons</p>
        </div>
        {notice && <Alert kind="info">{notice}</Alert>}
        {error && <Alert kind="error">{error}</Alert>}
        <form className="stack" onSubmit={submit}>
          <label className="field">
            Email
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="field">
            Password
            <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          <button className="btn primary block" type="submit">
            Sign in
          </button>
          <Link to="/forgot" className="small">
            Forgot your password?
          </Link>
        </form>
        <div className="divider" />
        <div className="stack-sm">
          <div className="small bold">Prototype demo accounts</div>
          <p className="tiny muted">Click a person to fill in their sign-in (password “{DEMO_PASSWORD}”), then Sign in. Open a second browser tab to be the owner and an instructor at once.</p>
          <div className="demo-users">
            {people.map((u) => (
              <button key={u.id} type="button" onClick={() => quick(u.email)}>
                <b>{u.name}</b>
                {u.role === 'owner' ? 'Owner' : 'Instructor'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
