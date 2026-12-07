import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, clearCache, errorText } from '../api.js'
import { statusClass } from '../requestStatus.js'
import './motorcycles/motorcycles.css'

const filters = ['Pending', 'Assigned', 'In progress', 'Completed', 'Rejected', 'All']

const emptyForm = { garageId: '', mechanicId: '', adminNotes: '' }

function fetchPage(status, page) {
    return api(`/api/requests/admin?status=${encodeURIComponent(status)}&page=${page}`)
}

function AdminRequests() {
    const [requests, setRequests] = useState([])
    const [counts, setCounts] = useState({})
    const [total, setTotal] = useState(0)
    const [page, setPage] = useState(1)
    const [garages, setGarages] = useState([])
    const [mechanics, setMechanics] = useState([])
    const [filter, setFilter] = useState('Pending')
    const [openId, setOpenId] = useState(null)
    const [form, setForm] = useState(emptyForm)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [busy, setBusy] = useState(false)
    const [loaded, setLoaded] = useState(false)
    const [lookupsLoaded, setLookupsLoaded] = useState(false)

    useEffect(() => {
        Promise.all([api('/api/garages'), api('/api/users')]).then(([garagesResult, usersResult]) => {
            if (garagesResult.ok) setGarages(garagesResult.data)
            if (usersResult.ok) setMechanics(usersResult.data.filter((u) => u.role === 'Mechanic'))
            setLookupsLoaded(true)
        })
    }, [])

    useEffect(() => {
        fetchPage(filter, 1).then((result) => {
            showPage(result, 1)
            setLoaded(true)
        })
    }, [filter])

    function showPage(result, number) {
        if (!result.ok) {
            setError(errorText(result))
            return
        }
        const byStatus = {}
        result.data.counts.forEach((c) => {
            byStatus[c.status] = c.count
        })
        setCounts(byStatus)
        setTotal(result.data.total)
        setPage(number)
        setRequests((old) => (number === 1 ? result.data.items : [...old, ...result.data.items]))
    }

    async function showMore() {
        setBusy(true)
        showPage(await fetchPage(filter, page + 1), page + 1)
        setBusy(false)
    }

    async function reload() {
        showPage(await fetchPage(filter, 1), 1)
    }

    function openForm(id) {
        setOpenId(id)
        setForm(emptyForm)
        setError('')
        setMessage('')
    }

    function closeForm() {
        setOpenId(null)
        setForm(emptyForm)
        setError('')
    }

    function handleChange(e) {
        setForm({ ...form, [e.target.name]: e.target.value })
    }

    async function handleAssign(e, item) {
        e.preventDefault()
        setError('')
        setBusy(true)

        const result = await api(`/api/requests/${item.id}/assign`, 'PUT', {
            garageId: Number(form.garageId),
            mechanicId: Number(form.mechanicId),
            adminNotes: form.adminNotes,
        })

        setBusy(false)

        if (!result.ok) {
            setError(errorText(result))
            return
        }

        const garage = garages.find((g) => g.id === Number(form.garageId))
        const mechanic = mechanics.find((m) => m.id === Number(form.mechanicId))

        await reload()
        setMessage(`${item.motorcycle} assigned to ${mechanic.fullName} at ${garage.name}.`)
        clearCache()
        closeForm()
    }

    async function handleReject(item) {
        setError('')

        if (!form.adminNotes.trim()) {
            setError('Write a note so the owner knows why the request is rejected.')
            return
        }

        setBusy(true)
        const result = await api(`/api/requests/${item.id}/reject`, 'PUT', { adminNotes: form.adminNotes })
        setBusy(false)

        if (!result.ok) {
            setError(errorText(result))
            return
        }

        await reload()
        setMessage(`Request for ${item.motorcycle} rejected.`)
        clearCache()
        closeForm()
    }

    function countFor(value) {
        return value === 'All'
            ? Object.values(counts).reduce((sum, n) => sum + n, 0)
            : counts[value] || 0
    }

    const shown = requests
    const canAssign = garages.length > 0 && mechanics.length > 0

    return (
        <div className="request-page moto-page">
            <div className="request-heading">
                <div>
                    <h1 className="page-title">Service requests</h1>
                    <p className="page-sub">Send each new request to a garage and a mechanic, or reject it.</p>
                </div>
            </div>

            {error && !openId && <div className="moto-msg moto-msg-error" role="alert">{error}</div>}
            {message && <div className="moto-msg moto-msg-ok" role="status">{message}</div>}

            {lookupsLoaded && !canAssign && (
                <div className="moto-msg moto-msg-error">
                    Before you can assign requests, add at least one <Link to="/garages">garage</Link> and
                    one <Link to="/users">mechanic</Link>.
                </div>
            )}

            {!loaded ? (
                <p className="page-note">Loading requests...</p>
            ) : (
                <>
                    <div className="moto-toolbar">
                        <div className="moto-filter" role="group" aria-label="Show requests by status">
                            {filters.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    aria-pressed={filter === value}
                                    onClick={() => setFilter(value)}
                                >
                                    {value}
                                    <span className="moto-count">{countFor(value)}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {shown.length === 0 ? (
                        <div className="request-empty">
                            <p>No {filter === 'All' ? '' : filter.toLowerCase() + ' '}requests.</p>
                        </div>
                    ) : (
                        <div className="request-list">
                            {shown.map((item) => (
                                <article className="request-card" key={item.id}>
                                    <div className="request-card-top">
                                        <h2>{item.serviceType}</h2>
                                        <span className={statusClass(item.status)}>{item.status}</span>
                                    </div>

                                    <p>
                                        <span className="moto-plate">{item.motorcycle}</span>{' '}
                                        <strong>{item.ownerName}</strong>
                                    </p>
                                    <p><strong>Priority:</strong> {item.priority || 'Normal'}</p>
                                    <p><strong>Description:</strong> {item.description}</p>
                                    <p className="request-date">
                                        Submitted: {new Date(item.requestDate).toLocaleDateString()}
                                    </p>
                                    {item.garage && (
                                        <p><strong>Garage:</strong> {item.garage} · <strong>Mechanic:</strong> {item.mechanic}</p>
                                    )}
                                    {item.adminNotes && <p><strong>Your notes:</strong> {item.adminNotes}</p>}

                                    {item.status === 'Pending' && openId !== item.id && (
                                        <button className="btn" onClick={() => openForm(item.id)} disabled={!canAssign}>
                                            Assign or reject
                                        </button>
                                    )}

                                    {openId === item.id && (
                                        <form className="moto-form" onSubmit={(e) => handleAssign(e, item)}>
                                            <div>
                                                <label htmlFor="garageId">Garage</label>
                                                <select id="garageId" name="garageId" value={form.garageId} onChange={handleChange} required>
                                                    <option value="">Choose a garage</option>
                                                    {garages.map((g) => (
                                                        <option key={g.id} value={g.id}>{g.name} ({g.location})</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label htmlFor="mechanicId">Mechanic</label>
                                                <select id="mechanicId" name="mechanicId" value={form.mechanicId} onChange={handleChange} required>
                                                    <option value="">Choose a mechanic</option>
                                                    {mechanics.map((m) => (
                                                        <option key={m.id} value={m.id}>{m.fullName}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="moto-form-wide">
                                                <label htmlFor="adminNotes">Notes for the owner</label>
                                                <input
                                                    id="adminNotes"
                                                    name="adminNotes"
                                                    value={form.adminNotes}
                                                    onChange={handleChange}
                                                    maxLength={1000}
                                                    placeholder="Needed to reject"
                                                />
                                            </div>

                                            {error && <div className="moto-msg moto-msg-error moto-form-msg" role="alert">{error}</div>}

                                            <div className="moto-form-actions">
                                                <button type="submit" className="btn" disabled={busy}>
                                                    {busy ? 'Saving...' : 'Assign'}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-outline moto-btn-delete"
                                                    onClick={() => handleReject(item)}
                                                    disabled={busy}
                                                >
                                                    Reject
                                                </button>
                                                <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
                                            </div>
                                        </form>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}

                    {shown.length < total && (
                        <p>
                            <button className="btn btn-outline" onClick={showMore} disabled={busy}>
                                {busy ? 'Loading...' : `Show more (${total - shown.length} left)`}
                            </button>
                        </p>
                    )}
                </>
            )}
        </div>
    )
}

export default AdminRequests
