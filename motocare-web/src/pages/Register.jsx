import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, errorText } from '../api.js'
import { passwordChecks } from '../passwordRules.js'
import '../auth.css'
import '../password.css'

function Register() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const checks = passwordChecks(password, email)
  const metCount = checks.filter((c) => c.ok).length
  const strength = metCount === checks.length ? 'good' : metCount >= 4 ? 'mid' : 'low'

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (metCount < checks.length) {
      setError('Please meet all the password rules.')
      return
    }
    if (password !== confirm) {
      setError('The passwords do not match.')
      return
    }

    setBusy(true)
    const result = await api('/api/auth/register', 'POST', { fullName, email, password })
    setBusy(false)

    if (result.ok) {
      navigate('/login', { state: { registered: true } })
    } else {
      setError(errorText(result))
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-box" onSubmit={handleSubmit}>
        <h1>Create account</h1>
        <p>Register to request services and follow the repairs of your motorcycles.</p>

        <label htmlFor="fullName">Full name</label>
        <input
          id="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {password.length > 0 && (
          <div aria-live="polite">
            <div className={`pw-bar ${strength}`}>
              <span style={{ width: (metCount / checks.length) * 100 + '%' }}></span>
            </div>
            <ul className="pw-list">
              {checks.map((check) => (
                <li key={check.label} className={check.ok ? 'met' : ''}>
                  {check.ok ? '✓ ' : '○ '}
                  {check.label}
                </li>
              ))}
            </ul>
          </div>
        )}

        <label htmlFor="confirm">Confirm password</label>
        <input
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Please wait...' : 'Register'}
        </button>

        <div className="auth-links">
          <Link to="/login">I already have an account</Link> | <Link to="/">Home</Link>
        </div>
      </form>
    </div>
  )
}

export default Register