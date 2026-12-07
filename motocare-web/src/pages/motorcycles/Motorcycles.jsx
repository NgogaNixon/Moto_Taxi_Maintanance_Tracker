import { useEffect, useState } from 'react'
import { useAuth } from '../../AuthContext.jsx'
import { api, errorText } from '../../api.js'
import './motorcycles.css'

const emptyForm = { plateNumber: '', model: '', year: '', ownerId: '' }
const maxYear = new Date().getFullYear() + 1

function cleanPlate(plate) {
  return plate.replace(/\s/g, '').toUpperCase()
}

function countText(count) {
  return count === 1 ? '1 motorcycle' : `${count} motorcycles`
}

function Motorcycles() {
  const { user } = useAuth()
  const isAdmin = user.role === 'Admin'
  const isOwner = user.role === 'Owner'
  const canEdit = isAdmin || isOwner

  const [motorcycles, setMotorcycles] = useState([])
  const [owners, setOwners] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    api('/api/motorcycles').then((result) => {
      if (result.ok) {
        setMotorcycles(result.data)
      } else {
        setError(errorText(result))
      }
      setLoaded(true)
    })

    if (isAdmin) {
      api('/api/users?role=Owner').then((result) => {
        if (result.ok) {
          setOwners(result.data)
        }
      })
    }
  }, [isAdmin])

  function openAdd() {
    setForm(emptyForm)
    setEditingId(null)
    setConfirmId(null)
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function openEdit(motorcycle) {
    setForm({
      plateNumber: motorcycle.plateNumber,
      model: motorcycle.model,
      year: String(motorcycle.year),
      ownerId: String(motorcycle.ownerId),
    })
    setEditingId(motorcycle.id)
    setConfirmId(null)
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function closeForm() {
    setError('')
    setShowForm(false)
    setEditingId(null)
    setForm(emptyForm)
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setBusy(true)

    const body = {
      plateNumber: form.plateNumber,
      model: form.model,
      year: Number(form.year),
      ownerId: isAdmin ? Number(form.ownerId) : null,
    }

    const result = editingId
      ? await api(`/api/motorcycles/${editingId}`, 'PUT', body)
      : await api('/api/motorcycles', 'POST', body)

    setBusy(false)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    const ownerId = isAdmin ? Number(form.ownerId) : user.id
    const owner = owners.find((o) => o.id === ownerId)

    const saved = {
      id: editingId || result.data.id,
      plateNumber: cleanPlate(form.plateNumber),
      model: form.model.trim(),
      year: Number(form.year),
      ownerId,
      ownerName: owner ? owner.fullName : user.fullName,
    }

    if (editingId) {
      setMotorcycles(motorcycles.map((m) => (m.id === editingId ? saved : m)))
    } else {
      setMotorcycles([...motorcycles, saved].sort((a, b) => a.plateNumber.localeCompare(b.plateNumber)))
    }

    setMessage(editingId ? `${saved.plateNumber} saved.` : `${saved.plateNumber} added.`)
    closeForm()
  }

  async function handleDelete(motorcycle) {
    setError('')
    setMessage('')

    const result = await api(`/api/motorcycles/${motorcycle.id}`, 'DELETE')
    setConfirmId(null)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setMotorcycles(motorcycles.filter((m) => m.id !== motorcycle.id))
    setMessage(`${motorcycle.plateNumber} deleted.`)
  }

  const term = cleanPlate(search)
  const shown = motorcycles.filter((m) => m.plateNumber.includes(term))
  const editing = motorcycles.find((m) => m.id === editingId)

  let subText = `${countText(motorcycles.length)} registered in MotoCare.`
  if (isOwner) {
    subText = motorcycles.length === 0
      ? 'Add your motorcycle so you can request services for it.'
      : `${countText(motorcycles.length)} registered to you.`
  }

  return (
    <div className="moto-page">
      <div className="moto-head">
        <div>
          <h1 className="page-title">{isOwner ? 'My motorcycles' : 'Motorcycles'}</h1>
          {loaded && <p className="page-sub">{subText}</p>}
        </div>
        {canEdit && !showForm && (
          <button className="btn" onClick={openAdd}>Add motorcycle</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form" onSubmit={handleSave}>
          <h2>{editing ? `Edit ${editing.plateNumber}` : 'Add a motorcycle'}</h2>

          <div>
            <label htmlFor="plateNumber">Plate number</label>
            <input
              id="plateNumber"
              name="plateNumber"
              className="moto-plate-input"
              placeholder="RAD 123 A"
              value={form.plateNumber}
              onChange={handleChange}
              maxLength={20}
              autoComplete="off"
              required
            />
            <p className="moto-hint">Spaces are removed when you save.</p>
          </div>

          <div>
            <label htmlFor="model">Model</label>
            <input
              id="model"
              name="model"
              placeholder="TVS King"
              value={form.model}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </div>

          <div>
            <label htmlFor="year">Year</label>
            <input
              id="year"
              name="year"
              type="number"
              min={1980}
              max={maxYear}
              value={form.year}
              onChange={handleChange}
              required
            />
          </div>

          {isAdmin && (
            <div>
              <label htmlFor="ownerId">Owner</label>
              <select id="ownerId" name="ownerId" value={form.ownerId} onChange={handleChange} required>
                <option value="">Choose an owner</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>{o.fullName}</option>
                ))}
              </select>
            </div>
          )}

          {error && <div className="moto-msg moto-msg-error moto-form-msg" role="alert">{error}</div>}

          <div className="moto-form-actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save changes' : 'Add motorcycle'}
            </button>
            <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && !showForm && <div className="moto-msg moto-msg-error" role="alert">{error}</div>}
      {message && <div className="moto-msg moto-msg-ok" role="status">{message}</div>}

      {!loaded ? (
        <p className="page-note">Loading motorcycles...</p>
      ) : motorcycles.length === 0 ? (
        <div className="moto-empty">
          <h2>No motorcycles yet</h2>
          <p>
            {isOwner
              ? 'Add your motorcycle first. Then you can request a service and follow its repairs.'
              : 'Motorcycles appear here once owners add them.'}
          </p>
          {canEdit && !showForm && (
            <button className="btn" onClick={openAdd}>Add motorcycle</button>
          )}
        </div>
      ) : (
        <>
          <div className="moto-toolbar">
            <label htmlFor="plateSearch">Find a plate</label>
            <input
              id="plateSearch"
              type="search"
              className="moto-plate-input"
              placeholder="Type a plate number"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
            />
          </div>

          {shown.length === 0 ? (
            <div className="moto-empty">
              <p>
                No plate matches {term}.{' '}
                <button className="moto-link-btn" onClick={() => setSearch('')}>Show all motorcycles</button>
              </p>
            </div>
          ) : (
            <table className="moto-table">
              <thead>
                <tr>
                  <th>Plate</th>
                  <th>Model</th>
                  <th>Year</th>
                  {!isOwner && <th>Owner</th>}
                  {canEdit && <th><span className="visually-hidden">Actions</span></th>}
                </tr>
              </thead>
              <tbody>
                {shown.map((m) => (
                  <tr key={m.id} className={confirmId === m.id ? 'is-confirming' : ''}>
                    <td><span className="moto-plate">{m.plateNumber}</span></td>
                    <td className="moto-strong">{m.model}</td>
                    <td data-label="Year">{m.year}</td>
                    {!isOwner && <td className="moto-muted" data-label="Owner">{m.ownerName}</td>}
                    {canEdit && (
                      <td>
                        {confirmId === m.id ? (
                          <span className="moto-actions">
                            <span className="moto-confirm-text">Delete {m.plateNumber}? This cannot be undone.</span>
                            <button className="btn moto-btn-danger moto-btn-small" onClick={() => handleDelete(m)}>
                              Delete
                            </button>
                            <button
                              className="btn btn-outline moto-btn-small"
                              onClick={() => setConfirmId(null)}
                              autoFocus
                            >
                              Keep
                            </button>
                          </span>
                        ) : (
                          <span className="moto-actions">
                            <button
                              className="btn btn-outline moto-btn-small"
                              onClick={() => openEdit(m)}
                              aria-label={`Edit ${m.plateNumber}`}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-outline moto-btn-small moto-btn-delete"
                              onClick={() => setConfirmId(m.id)}
                              aria-label={`Delete ${m.plateNumber}`}
                            >
                              Delete
                            </button>
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </div>
  )
}

export default Motorcycles
