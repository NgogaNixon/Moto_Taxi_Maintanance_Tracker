
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { cachedGet, errorText } from '../api.js'
import { statusClass } from '../requestStatus.js'

function RequestDetails() {
    const { id } = useParams()
    const [request, setRequest] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadRequest() {
            try {
                const result = await cachedGet(`/api/requests/${id}`)

                if (!active) return

                if (result.ok) {
                    setRequest(result.data)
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

        loadRequest()

        return () => {
            active = false
        }
    }, [id])

    return (
        <div className="request-page">
            <Link to="/requests" className="btn">
                Back to requests
            </Link>

            <h1 className="page-title">Request details</h1>

            {loading && <p>Loading request...</p>}

            {error && (
                <p className="request-error" role="alert">{error}</p>
            )}

            {!loading && !error && request && (
                <div className="request-card">
                    <h2>{request.serviceType}</h2>

                    <p><strong>Status:</strong> <span className={statusClass(request.status)}>{request.status}</span></p>
                    <p><strong>Priority:</strong> {request.priority || 'Normal'}</p>
                    <p><strong>Motorcycle:</strong> {request.motorcycle}</p>
                    <p><strong>Description:</strong> {request.description}</p>
                    <p>
                        <strong>Submitted:</strong>{' '}
                        {request.requestDate
                            ? new Date(request.requestDate).toLocaleString()
                            : 'Date unavailable'}
                    </p>
                    <p>
                        <strong>Admin notes:</strong>{' '}
                        {request.adminNotes || 'No notes yet'}
                    </p>
                    {request.garage && <p><strong>Garage:</strong> {request.garage}</p>}
                    {request.mechanic && <p><strong>Mechanic:</strong> {request.mechanic}</p>}
                    {request.completedAt && (
                        <p><strong>Completed:</strong> {new Date(request.completedAt).toLocaleDateString()}</p>
                    )}
                    {request.nextServiceDate && (
                        <p><strong>Next service:</strong> {new Date(request.nextServiceDate).toLocaleDateString()}</p>
                    )}
                </div>
            )}
        </div>
    )
}

export default RequestDetails

