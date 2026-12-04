import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { SIZES, getSizeIndex, setSizeIndex, getTheme, setTheme } from '../preferences.js'
import '../display.css'

const PUBLIC_PATHS = ['/', '/login', '/register']

function DisplayControls() {
  const location = useLocation()
  const [, refresh] = useState(0)

  if (!PUBLIC_PATHS.includes(location.pathname)) {
    return null
  }

  const theme = getTheme()
  const sizeIndex = getSizeIndex()

  function changeSize(step) {
    const next = Math.min(SIZES.length - 1, Math.max(0, sizeIndex + step))
    setSizeIndex(next)
    refresh((n) => n + 1)
  }

  function toggleTheme() {
    setTheme(theme === 'light' ? 'dark' : 'light')
    refresh((n) => n + 1)
  }

  return (
    <div className="display-controls" role="group" aria-label="Display settings">
      <button
        type="button"
        onClick={() => changeSize(-1)}
        disabled={sizeIndex === 0}
        aria-label="Smaller text"
      >
        A-
      </button>
      <button
        type="button"
        onClick={() => changeSize(1)}
        disabled={sizeIndex === SIZES.length - 1}
        aria-label="Larger text"
      >
        A+
      </button>
      <button type="button" onClick={toggleTheme}>
        {theme === 'light' ? 'Dark' : 'Light'}
      </button>
    </div>
  )
}

export default DisplayControls