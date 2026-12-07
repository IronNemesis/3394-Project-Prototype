// UC-18 A1 Forgot password
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordReset } from '../../domain/ops'
import { Alert } from '../../components/ui'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = sendPasswordReset(email)
    if (r.ok) setMsg(r.message ?? null)
  }
  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={submit}>
        <h1>Reset your password</h1>
        <p className="muted small">Enter your email and we will send you a link to set a new password.</p>
        {msg && <Alert kind="ok">{msg} (Open the 🧪 Demo panel → Outbox to follow the link.)</Alert>}
        <label className="field">
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn primary block">Send reset link</button>
        <Link to="/" className="small">
          ← Back to sign in
        </Link>
      </form>
    </div>
  )
}
