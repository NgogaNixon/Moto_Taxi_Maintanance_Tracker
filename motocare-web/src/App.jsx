import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import Welcome from './pages/Welcome.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Motorcycles from './pages/motorcycles/Motorcycles.jsx'
import Garages from './pages/motorcycles/Garages.jsx'
import ManageUsers from './pages/motorcycles/ManageUsers.jsx'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/motorcycles" element={<Motorcycles />} />
        <Route path="/garages" element={<Garages />} />
        <Route path="/users" element={<ManageUsers />} />
      </Routes>
    </AuthProvider>
  )
}

export default App