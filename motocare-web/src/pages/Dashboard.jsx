import { Link } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import { menuItems } from '../menu.js'

function Dashboard() {
  const { user } = useAuth()

  const shortcuts = menuItems.filter(
    (item) => item.path !== '/dashboard' && item.roles.includes(user.role)
  )

  return (
    <div>
      <h1 className="page-title">Hello, {user.fullName}</h1>
      <p className="page-sub">Where do you want to go?</p>

      <div className="shortcuts">
        {shortcuts.map((item) => (
          <Link key={item.path} to={item.path} className="shortcut">
            <span className="plate small">{item.short}</span>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  )
}

export default Dashboard
