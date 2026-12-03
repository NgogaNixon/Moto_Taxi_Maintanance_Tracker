import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'

function RequireAuth({ roles }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <p className="center-note">Loading...</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/access-denied" replace />
  }

  return <Outlet />
}

export default RequireAuth