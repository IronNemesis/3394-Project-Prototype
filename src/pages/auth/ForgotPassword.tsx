// UC-18 A1 Forgot password
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Send } from 'lucide-react'
import { sendPasswordReset } from '../../domain/ops'
import { Alert } from '../../components/ui'
import AuthScreen from '../../components/AuthScreen'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const r = sendPasswordReset(email)
    if (r.ok) setMsg(r.message ?? null)
  }
  return (
    <AuthScreen>
      <Link to="/" className="back">
        <ArrowLeft size={15} /> Back to sign in
      </Link>
      <h1>Reset your password</h1>
      <p className="lede">Enter your email and we’ll send you a link to set a new password.</p>
      <form className="stack mt-lg" onSubmit={submit}>
        {msg && <Alert kind="ok">{msg} Open the Demo panel → Email outbox to follow the link.</Alert>}
        <label className="field">
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <button className="btn primary lg block">
          <Send size={16} />
          Send reset link
        </button>
      </form>
    </AuthScreen>
  )
}
