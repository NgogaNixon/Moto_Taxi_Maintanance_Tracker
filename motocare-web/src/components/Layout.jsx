import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import { menuItems } from '../menu.js'
import { SIZES, getSizeIndex, setSizeIndex, getTheme, setTheme } from '../preferences.js'
import { useIdleLogout } from '../useIdleLogout.js'
import '../layout.css'
import '../request.css'

function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [theme, setThemeState] = useState(getTheme())
  const [sizeIndex, setSizeState] = useState(getSizeIndex())

  useIdleLogout(async () => {
    await logout()
    navigate('/login', { state: { idle: true } })
  }, 15)

  const links = menuItems.filter((item) => item.roles.includes(user.role))
  const showRequestButton =
    user.role === 'Owner' && !location.pathname.startsWith('/requests/new')

  function toggleMenu() {
    if (window.innerWidth < 800) {
      setDrawerOpen(!drawerOpen)
    } else {
      setCollapsed(!collapsed)
    }
  }

  function changeSize(step) {
    const next = Math.min(SIZES.length - 1, Math.max(0, sizeIndex + step))
    setSizeIndex(next)
    setSizeState(next)
  }

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    setThemeState(next)
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className={`shell ${collapsed ? 'is-collapsed' : ''} ${drawerOpen ? 'drawer-open' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="plate">MC</span>
          <span className="side-text">MotoCare</span>
        </div>
        <nav>
          {links.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className="side-link"
              title={item.label}
              onClick={() => setDrawerOpen(false)}
            >
              <span className="plate small">{item.short}</span>
              <span className="side-text">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {drawerOpen && <div className="backdrop" onClick={() => setDrawerOpen(false)}></div>}

      <div className="main-area">
        <header className="app-bar">
          <button className="icon-btn" onClick={toggleMenu} aria-label="Open or close the menu">
            Menu
          </button>
          <div className="app-tools">
            <button className="icon-btn" onClick={() => changeSize(-1)} aria-label="Smaller text">
              A-
            </button>
            <button className="icon-btn" onClick={() => changeSize(1)} aria-label="Larger text">
              A+
            </button>
            <button className="icon-btn" onClick={toggleTheme}>
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <span className="user-chip">
              {user.fullName}
              <span className="plate small">{user.role}</span>
            </span>
            <button className="icon-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>

      {showRequestButton && (
        <Link to="/requests/new" className="fab">
          Request a service
        </Link>
      )}
    </div>
  )
}

export default Layout