import { useEffect, useState } from 'react'
import { useAuth } from '../../AuthContext.jsx'
import { api, errorText } from '../../api.js'
import PageShell from './PageShell.jsx'

const emptyForm = { name: '', location: '' }

function GarageList() {
  const { user } = useAuth()
  const isAdmin = user.role === 'Admin'

  const [garages, setGarages] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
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
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function openEdit(garage) {
    setForm({ name: garage.name, location: garage.location })
    setEditingId(garage.id)
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function closeForm() {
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

    setMessage(result.data.message)
    closeForm()
  }

  async function handleDelete(garage) {
    if (!window.confirm(`Delete garage ${garage.name}?`)) {
      return
    }

    setError('')
    setMessage('')

    const result = await api(`/api/garages/${garage.id}`, 'DELETE')

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setGarages(garages.filter((g) => g.id !== garage.id))
    setMessage(result.data.message)
  }

  const term = search.trim().toLowerCase()
  const shown = garages.filter(
    (g) => g.name.toLowerCase().includes(term) || g.location.toLowerCase().includes(term),
  )

  return (
    <>
      <div className="moto-tools">
        <input
          type="search"
          placeholder="Search by name or location"
          aria-label="Search by name or location"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {isAdmin && !showForm && (
          <button className="btn" onClick={openAdd}>Add garage</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form card" onSubmit={handleSave}>
          <div>
            <label htmlFor="name">Name</label>
            <input id="name" name="name" value={form.name} onChange={handleChange} maxLength={100} required />
          </div>

          <div>
            <label htmlFor="location">Location</label>
            <input
              id="location"
              name="location"
              value={form.location}
              onChange={handleChange}
              maxLength={150}
              required
            />
          </div>

          <div className="moto-form-actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving...' : editingId ? 'Save changes' : 'Add'}
            </button>
            <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && <div className="auth-error moto-message">{error}</div>}
      {message && <div className="auth-success moto-message">{message}</div>}

      {!loaded ? (
        <p className="moto-empty">Loading...</p>
      ) : shown.length === 0 ? (
        <p className="moto-empty">No garages found.</p>
      ) : (
        <table className="moto-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Location</th>
              {isAdmin && <th><span className="hide-sm">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => (
              <tr key={g.id}>
                <td>{g.name}</td>
                <td>{g.location}</td>
                {isAdmin && (
                  <td>
                    <button className="btn btn-outline btn-small" onClick={() => openEdit(g)}>Edit</button>
                    <button className="btn btn-outline btn-small" onClick={() => handleDelete(g)}>Delete</button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

function Garages() {
  return (
    <PageShell title="Garages" roles={['Admin', 'Mechanic', 'Owner']}>
      <GarageList />
    </PageShell>
  )
}

export default Garages
