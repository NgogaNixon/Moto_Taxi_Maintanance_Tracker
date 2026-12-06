import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './AuthContext.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import Layout from './components/Layout.jsx'
import Welcome from './pages/Welcome.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AccessDenied from './pages/AccessDenied.jsx'

// Member 2 imports go here



import Request from './pages/Request.jsx'
import NewRequest from './pages/NewRequest.jsx'
import RequestDetails from './pages/RequestDetails.jsx'


// Member 4 imports go here


function NotBuilt() {
  return <p className="page-note">This page is not built yet.</p>
}

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/access-denied" element={<AccessDenied />} />

            {/* Member 2 routes go here */}


                      <Route path="/requests" element={<Request />} />
                      <Route path="/requests/new" element={<NewRequest />} />
                      <Route path="/requests/:id" element={<RequestDetails />} />


            {/* Member 4 routes go here */}


            <Route path="*" element={<NotBuilt />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App