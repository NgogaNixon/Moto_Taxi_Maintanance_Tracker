import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import { errorText } from '../api.js'
import '../auth.css'

function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)

    const result = await login(email, password)
    setBusy(false)

    if (result.ok) {
      navigate('/dashboard')
    } else {
      setError(errorText(result))
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-box" onSubmit={handleSubmit}>
        <h1>Login</h1>
        <p>Welcome back to MotoCare.</p>

        {location.state && location.state.registered && (
          <div className="auth-success">Account created. You can log in now.</div>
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