import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'

function Dashboard() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <p className="center-note">Loading...</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="center-note">
      <h1>Hello, {user.fullName}</h1>
      <p>Your role: {user.role}</p>
      <button className="btn" onClick={handleLogout}>Logout</button>
    </div>
  )
}

export default Dashboard