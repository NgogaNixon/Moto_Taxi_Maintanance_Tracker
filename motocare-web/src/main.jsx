import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import DisplayControls from './components/DisplayControls.jsx'
import { applyPreferences } from './preferences.js'
import './index.css'

applyPreferences()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <DisplayControls />
    </BrowserRouter>
  </StrictMode>,
)