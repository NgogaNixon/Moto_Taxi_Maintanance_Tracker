import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../../AuthContext.jsx'
import '../../auth.css'
import './motorcycles.css'

function PageShell({ title, roles, children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="center-note">Loading...</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!roles.includes(user.role)) {
    return (
      <div className="moto-page">
        <h1>No access</h1>
        <p>You do not have access to this page.</p>
        <Link to="/dashboard" className="btn btn-big">Back to dashboard</Link>
      </div>
    )
  }

  return (
    <div className="moto-page">
      <div className="moto-header">
        <h1>{title}</h1>
        <Link to="/dashboard" className="btn btn-outline">Dashboard</Link>
      </div>
      {children}
    </div>
  )
}

export default PageShell
