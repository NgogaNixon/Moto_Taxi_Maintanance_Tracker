import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, clearCache, errorText } from '../api.js'
import { money } from '../format.js'
import { statusClass } from '../requestStatus.js'
import './motorcycles/motorcycles.css'

function formFor(job) {
    return {
        labourCost: job.labourCost ? String(job.labourCost) : '',
        notes: job.notes || '',
        nextServiceDate: '',
    }
}

function Jobs() {
    const [jobs, setJobs] = useState([])
    const [forms, setForms] = useState({})
    const [showDone, setShowDone] = useState(false)
    const [errorId, setErrorId] = useState(null)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [busyId, setBusyId] = useState(null)
    const [loaded, setLoaded] = useState(false)

    useEffect(() => {
        api('/api/jobs').then((result) => {
            if (result.ok) {
                setJobs(result.data)
                const start = {}
                result.data.forEach((job) => {
                    start[job.id] = formFor(job)
                })
                setForms(start)
            } else {
                setError(errorText(result))
            }
            setLoaded(true)
        })
    }, [])

    function handleChange(id, e) {
        setForms({ ...forms, [id]: { ...forms[id], [e.target.name]: e.target.value } })
    }

    async function save(job, complete) {
        const form = forms[job.id]
        setError('')
        setErrorId(null)
        setMessage('')
        setBusyId(job.id)

        const result = await api(`/api/jobs/${job.id}`, 'PUT', {
            labourCost: Number(form.labourCost) || 0,
            notes: form.notes,
            complete,
            nextServiceDate: complete && form.nextServiceDate ? form.nextServiceDate : null,
        })

        setBusyId(null)

        if (!result.ok) {
            setErrorId(job.id)
            setError(errorText(result))
            return
        }

        setJobs(jobs.map((j) => (j.id === job.id
            ? {
                ...j,
                labourCost: Number(form.labourCost) || 0,
                notes: form.notes.trim() || null,
                status: complete ? 'Completed' : 'In progress',
                completedAt: complete ? new Date().toISOString() : null,
                nextServiceDate: complete && form.nextServiceDate ? form.nextServiceDate : null,
            }
            : j)))
        setMessage(complete ? `Job for ${job.plate} completed.` : `Job for ${job.plate} saved.`)
        clearCache()
    }

    const openJobs = jobs.filter((j) => !j.completedAt)
    const doneJobs = jobs.filter((j) => j.completedAt)
    const shown = showDone ? doneJobs : openJobs
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

    return (
        <div className="request-page moto-page">
            <div className="request-heading">
                <div>
                    <h1 className="page-title">My jobs</h1>
                    <p className="page-sub">Repairs the admin assigned to you. Record labour and parts, then mark the job completed.</p>
                </div>
            </div>

            {error && !errorId && <div className="moto-msg moto-msg-error" role="alert">{error}</div>}
            {message && <div className="moto-msg moto-msg-ok" role="status">{message}</div>}

            {!loaded ? (
                <p className="page-note">Loading jobs...</p>
            ) : (
                <>
                    <div className="moto-toolbar">
                        <div className="moto-filter" role="group" aria-label="Show jobs">
                            <button type="button" aria-pressed={!showDone} onClick={() => setShowDone(false)}>
                                Open<span className="moto-count">{openJobs.length}</span>
                            </button>
                            <button type="button" aria-pressed={showDone} onClick={() => setShowDone(true)}>
                                Completed<span className="moto-count">{doneJobs.length}</span>
                            </button>
                        </div>
                    </div>

                    {shown.length === 0 ? (
                        <div className="request-empty">
                            <p>{showDone ? 'No completed jobs yet.' : 'No open jobs. New jobs appear here when the admin assigns them to you.'}</p>
                        </div>
                    ) : (
                        <div className="request-list">
                            {shown.map((job) => (
                                <article className="request-card" key={job.id}>
                                    <div className="request-card-top">
                                        <h2>{job.serviceType}</h2>
                                        <span className={statusClass(job.status)}>{job.status}</span>
                                    </div>

                                    <p>
                                        <span className="moto-plate">{job.plate}</span> {job.model}
                                    </p>
                                    <p><strong>Garage:</strong> {job.garage}</p>
                                    <p><strong>Priority:</strong> {job.priority || 'Normal'}</p>
                                    <p><strong>Problem:</strong> {job.description}</p>
                                    {job.adminNotes && <p><strong>Admin notes:</strong> {job.adminNotes}</p>}

                                    {job.completedAt ? (
                                        <>
                                            <p>
                                                <strong>Labour:</strong> {money(job.labourCost)} · <strong>Parts:</strong>{' '}
                                                {money(job.partsTotal)} · <strong>Total:</strong> {money(job.labourCost + job.partsTotal)}
                                            </p>
                                            {job.notes && <p><strong>Your notes:</strong> {job.notes}</p>}
                                            <p className="request-date">
                                                Completed: {new Date(job.completedAt).toLocaleDateString()}
                                                {job.nextServiceDate && ` · Next service: ${new Date(job.nextServiceDate).toLocaleDateString()}`}
                                            </p>
                                        </>
                                    ) : (
                                        <form className="moto-form" onSubmit={(e) => { e.preventDefault(); save(job, false) }}>
                                            <div>
                                                <label htmlFor={`labour-${job.id}`}>Labour cost (RWF)</label>
                                                <input
                                                    id={`labour-${job.id}`}
                                                    name="labourCost"
                                                    type="number"
                                                    min="0"
                                                    step="1"
                                                    value={forms[job.id].labourCost}
                                                    onChange={(e) => handleChange(job.id, e)}
                                                />
                                            </div>

                                            <div>
                                                <label htmlFor={`next-${job.id}`}>Next service date</label>
                                                <input
                                                    id={`next-${job.id}`}
                                                    name="nextServiceDate"
                                                    type="date"
                                                    min={tomorrow}
                                                    value={forms[job.id].nextServiceDate}
                                                    onChange={(e) => handleChange(job.id, e)}
                                                />
                                                <p className="moto-hint">Saved when you mark the job completed.</p>
                                            </div>

                                            <div className="moto-form-wide">
                                                <label htmlFor={`notes-${job.id}`}>Work done</label>
                                                <input
                                                    id={`notes-${job.id}`}
                                                    name="notes"
                                                    value={forms[job.id].notes}
                                                    onChange={(e) => handleChange(job.id, e)}
                                                    maxLength={1000}
                                                />
                                            </div>

                                            <p className="moto-form-wide">
                                                <strong>Parts used so far:</strong> {money(job.partsTotal)}{' '}
                                                <Link to={`/repairs/${job.id}/parts`}>Record parts used</Link>
                                            </p>

                                            {errorId === job.id && (
                                                <div className="moto-msg moto-msg-error moto-form-msg" role="alert">{error}</div>
                                            )}

                                            <div className="moto-form-actions">
                                                <button type="submit" className="btn btn-outline" disabled={busyId === job.id}>
                                                    Save
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn"
                                                    disabled={busyId === job.id}
                                                    onClick={() => save(job, true)}
                                                >
                                                    Mark completed
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

export default Jobs
