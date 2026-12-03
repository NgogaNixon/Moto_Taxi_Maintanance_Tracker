import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { useAuth } from '../AuthContext.jsx'
import { errorText } from '../api.js'
import '../auth.css'
import '../mfa.css'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [mfa, setMfa] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    const result = await login(email, password, mfa ? code : '')
    setBusy(false)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    if (result.data.mfaRequired) {
      setMfa(result.data)
      setCode('')
      return
    }

    navigate('/dashboard')
  }

  function goBack() {
    setMfa(null)
    setCode('')
    setError('')
  }

  if (mfa) {
    return (
      <div className="auth-page">
        <form className="auth-box" onSubmit={handleSubmit}>
          <h1>Enter your code</h1>

          {mfa.setupKey ? (
            <div>
              <p>
                First time on this account: scan this code with an authenticator app, such
                as Google Authenticator or Microsoft Authenticator.
              </p>
              <div className="qr-box">
                <QRCodeSVG value={mfa.otpauthUri} size={168} />
              </div>
              <p>Or type this key into the app by hand:</p>
              <code className="setup-key">{mfa.setupKey}</code>
            </div>
          ) : (
            <p>Open your authenticator app and enter the 6-digit code for MotoCare.</p>
          )}

          <label htmlFor="code">6-digit code</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="[0-9]{6}"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Please wait...' : 'Verify and login'}
          </button>

          <div className="auth-links">
            <button type="button" className="link-btn" onClick={goBack}>Back</button>
          </div>
        </form>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <form className="auth-box" onSubmit={handleSubmit}>
        <h1>Login</h1>
        <p>Welcome back to MotoCare.</p>

        {location.state && location.state.registered && (
          <div className="auth-success">Account created. You can log in now.</div>
        )}

        {location.state && location.state.idle && (
          <div className="auth-success">You were logged out because you were away for a while.</div>
        )}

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
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        {error && <div className="auth-error">{error}</div>}

        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Please wait...' : 'Login'}
        </button>

        <div className="auth-links">
          <Link to="/register">Create an account</Link> | <Link to="/">Home</Link>
        </div>
      </form>
    </div>
  )
}

export default Login