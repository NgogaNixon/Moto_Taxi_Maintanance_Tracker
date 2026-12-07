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
import Motorcycles from './pages/motorcycles/Motorcycles.jsx'
import Garages from './pages/motorcycles/Garages.jsx'
import ManageUsers from './pages/motorcycles/ManageUsers.jsx'

// Member 3 imports go here
import Request from './pages/Request.jsx'
import NewRequest from './pages/NewRequest.jsx'
import RequestDetails from './pages/RequestDetails.jsx'
import Jobs from './pages/Jobs.jsx'


// Member 4 imports go here
import SpareParts from './pages/SpareParts.jsx'
import RepairParts from './pages/RepairParts.jsx'
import Reports from './pages/Reports.jsx'
import MyRepairs from './pages/MyRepairs.jsx'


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
                        <Route element={<RequireAuth roles={['Admin', 'Mechanic', 'Owner']} />}>
                            <Route path="/motorcycles" element={<Motorcycles />} />
                        </Route>
                        <Route element={<RequireAuth roles={['Admin', 'Mechanic']} />}>
                            <Route path="/garages" element={<Garages />} />
                        </Route>
                        <Route element={<RequireAuth roles={['Admin']} />}>
                            <Route path="/users" element={<ManageUsers />} />
                        </Route>

                        {/* Member 3 routes go here */}
                        <Route element={<RequireAuth roles={['Admin', 'Owner']} />}>
                            <Route path="/requests" element={<Request />} />
                            <Route path="/requests/:id" element={<RequestDetails />} />
                        </Route>
                        <Route element={<RequireAuth roles={['Owner']} />}>
                            <Route path="/requests/new" element={<NewRequest />} />
                        </Route>
                        <Route element={<RequireAuth roles={['Mechanic']} />}>
                            <Route path="/jobs" element={<Jobs />} />
                        </Route>


                        {/* Member 4 routes go here */}
                        <Route element={<RequireAuth roles={['Admin', 'Mechanic']} />}>
                            <Route path="/parts" element={<SpareParts />} />
                        </Route>

                        {/* Member 4's Repair Parts routes for Mechanics */}
                        <Route element={<RequireAuth roles={['Mechanic']} />}>
                            <Route path="/repairs/parts" element={<RepairParts />} />
                            <Route path="/repairs/:repairId/parts" element={<RepairParts />} />
                        </Route>

                        {/* Member 4's NEW Reports route for Admins */}
                        <Route element={<RequireAuth roles={['Admin']} />}>
                            <Route path="/reports" element={<Reports />} />
                        </Route>

                        <Route element={<RequireAuth roles={['Owner']} />}>
                            <Route path="/my-repairs" element={<MyRepairs />} />
                        </Route>


                        <Route path="*" element={<NotBuilt />} />
                    </Route>
                </Route>
            </Routes>
        </AuthProvider>
    )
}

export default App


