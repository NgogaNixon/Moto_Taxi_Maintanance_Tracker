
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { cachedGet, errorText } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import AdminRequests from './AdminRequests.jsx'
import { statusClass } from '../requestStatus.js'

function Request() {
    const { user } = useAuth()
    return user.role === 'Admin' ? <AdminRequests /> : <OwnerRequests />
}

function OwnerRequests() {
    const [requests, setRequests] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadRequests() {
            try {
                const result = await cachedGet('/api/requests')

                if (!active) return

                if (result.ok) {
                    setRequests(Array.isArray(result.data) ? result.data : [])
                } else {
                    setError(errorText(result))
                }
            } catch {
                if (active) {
                    setError('Unable to connect to the server.')
                }
            } finally {
                if (active) setLoading(false)
            }
        }

        loadRequests()

        return () => {
            active = false
        }
    }, [])

    return (
        <div className="request-page">
            <div className="request-heading">
                <div>
                    <h1 className="page-title">Service requests</h1>
                    <p className="page-sub">
                        Track maintenance requests for your motorcycles.
                    </p>
                </div>

                <Link to="/requests/new" className="btn">
                    + New request
                </Link>
            </div>

            {loading && <p>Loading your requests...</p>}

            {error && (
                <p className="request-error" role="alert">{error}</p>
            )}

            {!loading && !error && requests.length === 0 && (
                <div className="request-empty">
                    <h2>No requests yet</h2>
                    <p>Your submitted service requests will appear here.</p>
                    <Link to="/requests/new" className="btn">
                        Request a service
                    </Link>
                </div>
            )}

            {!loading && !error && requests.length > 0 && (
                <div className="request-list">
                    {requests.map((item) => (
                        <article className="request-card" key={item.id}>
                            <div className="request-card-top">
                                <h2>{item.serviceType}</h2>
                                <span className={statusClass(item.status)}>
                                    {item.status}
                                </span>
                            </div>

                            <p>
                                <strong>Motorcycle:</strong> {item.motorcycle}
                            </p>

                            <p>
                                <strong>Priority:</strong> {item.priority || 'Normal'}
                            </p>

                            <p>
                                <strong>Description:</strong> {item.description}
                            </p>

                            <p className="request-date">
                                Submitted: {item.requestDate
                                    ? new Date(item.requestDate).toLocaleDateString()
                                    : 'Date unavailable'}
                            </p>
                            <Link
                                to={`/requests/${item.id}`}
                                className="btn"
                            >
                                View details
                            </Link>
                        </article>
                    ))}
                </div>
            )}
        </div>
    )
}

export default Request
