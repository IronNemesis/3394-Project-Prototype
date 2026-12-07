// UC-20 steps 6–8 (invitation) and UC-18 A1 (password reset)
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../../auth'
import { PASSWORD_RULES, passwordProblems, setPasswordWithToken } from '../../domain/ops'
import { useStore } from '../../domain/store'
import { Alert } from '../../components/ui'

export default function SetPassword() {
  const { token = '' } = useParams()
  const { db, now } = useStore()
  const { signIn, signOut, user } = useAuth()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState<{ msg: string; list?: string[] } | null>(null)
  const tk = db.tokens.find((t) => t.token === token)
  const who = tk && db.users.find((u) => u.id === tk.userId)
  const expired = !tk || tk.used || tk.expiresAt < now

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pw !== pw2) return setErr({ msg: 'The passwords do not match.' })
    const r = setPasswordWithToken(token, pw)
    if (!r.ok) return setErr({ msg: r.error, list: r.details })
    if (user) signOut()
    signIn(r.value.userId)
    nav(r.value.kind === 'invite' ? '/availability' : '/', { replace: true })
  }
  const probs = passwordProblems(pw)

  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={submit}>
        <h1>{tk?.kind === 'invite' ? 'Welcome aboard!' : 'Set a new password'}</h1>
        {expired ? (
          <>
            <Alert kind="error">This link has expired or was already used. {tk?.kind === 'invite' ? 'Ask the owner to send a new invitation.' : 'Request a new reset link.'}</Alert>
            <Link to="/">← Back to sign in</Link>
          </>
        ) : (
          <>
            <p className="muted small">
              Setting the password for <b>{who?.name}</b> ({who?.email}).
            </p>
            {err && (
              <Alert kind="error">
                {err.msg}
                {err.list && (
                  <ul>
                    {err.list.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                )}
              </Alert>
            )}
            <label className="field">
              New password
              <input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
            </label>
            <label className="field">
              Confirm password
              <input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
            </label>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
              {PASSWORD_RULES.map((r) => (
                <li key={r} style={{ color: pw && probs.includes(r) ? 'var(--danger)' : pw ? 'var(--ok)' : undefined }}>
                  {r}
                </li>
              ))}
            </ul>
            <button className="btn primary block">Save password{tk?.kind === 'invite' ? ' & set availability' : ''}</button>
          </>
        )}
      </form>
    </div>
  )
}
