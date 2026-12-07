import { useEffect, useState } from 'react'
import { useAuth } from '../../AuthContext.jsx'
import { api, errorText } from '../../api.js'
import './motorcycles.css'

const emptyForm = { name: '', location: '' }

function countText(count) {
  return count === 1 ? '1 garage' : `${count} garages`
}

function Garages() {
  const { user } = useAuth()
  const isAdmin = user.role === 'Admin'

  const [garages, setGarages] = useState([])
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
    api('/api/garages').then((result) => {
      if (result.ok) {
        setGarages(result.data)
      } else {
        setError(errorText(result))
      }
      setLoaded(true)
    })
  }, [])

  function openAdd() {
    setForm(emptyForm)
    setEditingId(null)
    setConfirmId(null)
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function openEdit(garage) {
    setForm({ name: garage.name, location: garage.location })
    setEditingId(garage.id)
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

    const result = editingId
      ? await api(`/api/garages/${editingId}`, 'PUT', form)
      : await api('/api/garages', 'POST', form)

    setBusy(false)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    const saved = {
      id: editingId || result.data.id,
      name: form.name.trim(),
      location: form.location.trim(),
    }

    if (editingId) {
      setGarages(garages.map((g) => (g.id === editingId ? saved : g)))
    } else {
      setGarages([...garages, saved].sort((a, b) => a.name.localeCompare(b.name)))
    }

    setMessage(editingId ? `${saved.name} saved.` : `${saved.name} added.`)
    closeForm()
  }

  async function handleDelete(garage) {
    setError('')
    setMessage('')

    const result = await api(`/api/garages/${garage.id}`, 'DELETE')
    setConfirmId(null)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setGarages(garages.filter((g) => g.id !== garage.id))
    setMessage(`${garage.name} deleted.`)
  }

  const showSearch = garages.length > 3
  const term = showSearch ? search.trim().toLowerCase() : ''
  const shown = garages.filter(
    (g) => g.name.toLowerCase().includes(term) || g.location.toLowerCase().includes(term),
  )
  const editing = garages.find((g) => g.id === editingId)

  return (
    <div className="moto-page">
      <div className="moto-head">
        <div>
          <h1 className="page-title">Garages</h1>
          {loaded && <p className="page-sub">{countText(garages.length)} where mechanics repair motorcycles.</p>}
        </div>
        {isAdmin && !showForm && (
          <button className="btn" onClick={openAdd}>Add garage</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form" onSubmit={handleSave}>
          <h2>{editing ? `Edit ${editing.name}` : 'Add a garage'}</h2>

          <div>
            <label htmlFor="name">Name</label>
            <input
              id="name"
              name="name"
              placeholder="Remera Garage"
              value={form.name}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </div>

          <div>
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              placeholder="Kigali, Gasabo"
              value={form.location}
              onChange={handleChange}
              maxLength={150}
              required
            />
          </div>

          {error && <div className="moto-msg moto-msg-error moto-form-msg" role="alert">{error}</div>}

          <div className="moto-form-actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save changes' : 'Add garage'}
            </button>
            <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && !showForm && <div className="moto-msg moto-msg-error" role="alert">{error}</div>}
      {message && <div className="moto-msg moto-msg-ok" role="status">{message}</div>}

      {!loaded ? (
        <p className="page-note">Loading garages...</p>
      ) : garages.length === 0 ? (
        <div className="moto-empty">
          <h2>No garages yet</h2>
          <p>
            {isAdmin
              ? 'Add the garages where mechanics work, so service requests can be sent to them.'
              : 'Garages appear here once the admin adds them.'}
          </p>
          {isAdmin && !showForm && (
            <button className="btn" onClick={openAdd}>Add garage</button>
          )}
        </div>
      ) : (
        <>
          {showSearch && (
            <div className="moto-toolbar">
              <label htmlFor="garageSearch" className="visually-hidden">Search garages</label>
              <input
                id="garageSearch"
                type="search"
                className="moto-search"
                placeholder="Search by name or location"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {shown.length === 0 ? (
            <div className="moto-empty">
              <p>
                No garage matches {search.trim()}.{' '}
                <button className="moto-link-btn" onClick={() => setSearch('')}>Show all garages</button>
              </p>
            </div>
          ) : (
            <ul className="moto-garages">
              {shown.map((g) => (
                <li key={g.id} className={`moto-garage ${confirmId === g.id ? 'is-confirming' : ''}`}>
                  <h2>{g.name}</h2>
                  <p>{g.location}</p>
                  {isAdmin && (
                    confirmId === g.id ? (
                      <div className="moto-actions">
                        <span className="moto-confirm-text">Delete {g.name}? This cannot be undone.</span>
                        <button className="btn moto-btn-danger moto-btn-small" onClick={() => handleDelete(g)}>
                          Delete
                        </button>
                        <button
                          className="btn btn-outline moto-btn-small"
                          onClick={() => setConfirmId(null)}
                          autoFocus
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <div className="moto-actions">
                        <button
                          className="btn btn-outline moto-btn-small"
                          onClick={() => openEdit(g)}
                          aria-label={`Edit ${g.name}`}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-outline moto-btn-small moto-btn-delete"
                          onClick={() => setConfirmId(g.id)}
                          aria-label={`Delete ${g.name}`}
                        >
                          Delete
                        </button>
                      </div>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export default Garages
