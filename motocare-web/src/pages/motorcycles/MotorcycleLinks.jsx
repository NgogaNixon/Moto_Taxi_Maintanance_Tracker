import { Link } from 'react-router-dom'
import { useAuth } from '../../AuthContext.jsx'
import './motorcycles.css'

function MotorcycleLinks() {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  return (
    <div className="moto-links">
      <Link to="/motorcycles" className="btn btn-outline">
        {user.role === 'Owner' ? 'My motorcycles' : 'Motorcycles'}
      </Link>
      <Link to="/garages" className="btn btn-outline">Garages</Link>
      {user.role === 'Admin' && (
        <Link to="/users" className="btn btn-outline">Manage users</Link>
      )}
    </div>
  )
}

export default MotorcycleLinks
