
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, cachedGet, clearCache, errorText } from '../api.js'

function NewRequest() {
    const navigate = useNavigate()

    const [motorcycles, setMotorcycles] = useState([])
    const [motorcycleId, setMotorcycleId] = useState('')
    const [serviceType, setServiceType] = useState('')
    const [description, setDescription] = useState('')
    const [priority, setPriority] = useState('Normal')
    const [loading, setLoading] = useState(true)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        let active = true

        async function loadMotorcycles() {
            try {
                const result = await cachedGet('/api/motorcycles')

                if (!active) return

                if (result.ok) {
                    const data = Array.isArray(result.data) ? result.data : []
                    setMotorcycles(data)

                    if (data.length > 0) {
                        setMotorcycleId(String(data[0].id))
                    }
                } else {
                    setError(errorText(result))
                }
            } catch {
                if (active) {
                    setError('Unable to load your motorcycles. Please try again.')
                }
            } finally {
                if (active) setLoading(false)
            }
        }

        loadMotorcycles()

        return () => {
            active = false
        }
    }, [])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')

        if (!motorcycleId || !serviceType || !description.trim()) {
            setError('Please complete all required fields.')
            return
        }

        setBusy(true)

        try {
            const result = await api('/api/requests', 'POST', {
                motorcycleId: Number(motorcycleId),
                serviceType,
                description: description.trim(),
                priority
            })

            if (result.ok) {
                clearCache('/api/requests')
                navigate('/requests')
            } else {
                setError(errorText(result))
            }
        } catch {
            setError('Unable to submit your request. Please try again.')
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="request-page">
            <div className="request-heading">
                <div>
                    <h1 className="page-title">Request a service</h1>
                    <p className="page-sub">
                        Tell us what maintenance your motorcycle needs.
                    </p>
                </div>
            </div>

            <div className="request-form-card">
                {loading ? (
                    <p>Loading your motorcycles...</p>
                ) : (
                    <>
                            {motorcycles.length === 0 && !error && (
                                <div className="request-empty">
                                    <h2>Your motorcycle list is empty</h2>

                                    <p>
                                        You need to register a motorcycle before requesting
                                        maintenance or repairs.
                                    </p>

                                    <p>
                                        Once your motorcycle is registered, return here to
                                        submit your service request.
                                    </p>

                                    <Link to="/motorcycles" className="btn">
                                        Go to motorcycles
                                    </Link>

                                    <Link to="/requests" className="btn btn-outline">
                                        Back to service requests
                                    </Link>
                                </div>
                            )}

                        {motorcycles.length > 0 && (
                            <form onSubmit={handleSubmit}>
                                <label htmlFor="motorcycle">Select motorcycle</label>
                                <select
                                    id="motorcycle"
                                    value={motorcycleId}
                                    onChange={(e) => setMotorcycleId(e.target.value)}
                                    required
                                >
                                    {motorcycles.map((bike) => (
                                        <option key={bike.id} value={bike.id}>
                                            {bike.plateNumber} — {bike.model} ({bike.year})
                                        </option>
                                    ))}
                                </select>

                                <label htmlFor="serviceType">Service type</label>
                                <select
                                    id="serviceType"
                                    value={serviceType}
                                    onChange={(e) => setServiceType(e.target.value)}
                                    required
                                >
                                    <option value="">Choose a service</option>
                                    <option value="General maintenance">General maintenance</option>
                                    <option value="Engine repair">Engine repair</option>
                                    <option value="Brake repair">Brake repair</option>
                                    <option value="Tyre replacement">Tyre replacement</option>
                                    <option value="Electrical repair">Electrical repair</option>
                                    <option value="Oil change">Oil change</option>
                                    <option value="Other">Other</option>
                                </select>

                                <label htmlFor="priority">Priority</label>
                                <select
                                    id="priority"
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value)}
                                >
                                    <option value="Normal">Normal</option>
                                    <option value="High">High</option>
                                    <option value="Urgent">Urgent</option>
                                </select>

                                <label htmlFor="description">Describe the problem</label>
                                <textarea
                                    id="description"
                                    rows="5"
                                    maxLength="1000"
                                    placeholder="Explain what maintenance or repair your motorcycle needs..."
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    required
                                />

                                <p className="request-hint">
                                    {description.length}/1000 characters
                                </p>

                                {error && (
                                    <div className="request-error" role="alert">
                                        {error}
                                    </div>
                                )}

                                <div className="request-form-actions">
                                    <button type="submit" className="btn" disabled={busy}>
                                        {busy ? 'Submitting...' : 'Submit request'}
                                    </button>

                                    <Link to="/requests" className="btn btn-outline">
                                        Cancel
                                    </Link>
                                </div>
                            </form>
                        )}

                        {motorcycles.length === 0 && error && (
                            <div className="request-error" role="alert">
                                {error}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    )
}

export default NewRequest

