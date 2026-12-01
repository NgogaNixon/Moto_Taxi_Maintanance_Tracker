import { useEffect, useState } from 'react'
import { useAuth } from '../../AuthContext.jsx'
import { api, errorText } from '../../api.js'
import PageShell from './PageShell.jsx'

const emptyForm = { plateNumber: '', model: '', year: '', ownerId: '' }
const maxYear = new Date().getFullYear() + 1

function cleanPlate(plate) {
  return plate.replace(/\s/g, '').toUpperCase()
}

function MotorcycleList() {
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

    setMessage(result.data.message)
    closeForm()
  }

  async function handleDelete(motorcycle) {
    if (!window.confirm(`Delete motorcycle ${motorcycle.plateNumber}?`)) {
      return
    }

    setError('')
    setMessage('')

    const result = await api(`/api/motorcycles/${motorcycle.id}`, 'DELETE')

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setMotorcycles(motorcycles.filter((m) => m.id !== motorcycle.id))
    setMessage(result.data.message)
  }

  const shown = motorcycles.filter((m) => m.plateNumber.includes(cleanPlate(search)))

  return (
    <>
      <div className="moto-tools">
        <input
          type="search"
          placeholder="Search by plate number"
          aria-label="Search by plate number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {canEdit && !showForm && (
          <button className="btn" onClick={openAdd}>Add motorcycle</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form card" onSubmit={handleSave}>
          <div>
            <label htmlFor="plateNumber">Plate number</label>
            <input
              id="plateNumber"
              name="plateNumber"
              value={form.plateNumber}
              onChange={handleChange}
              maxLength={20}
              required
            />
          </div>

          <div>
            <label htmlFor="model">Model</label>
            <input
              id="model"
              name="model"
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
                <option value="">Choose owner</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>{o.fullName}</option>
                ))}
              </select>
            </div>
          )}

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
        <p className="moto-empty">No motorcycles found.</p>
      ) : (
        <table className="moto-table">
          <thead>
            <tr>
              <th>Plate number</th>
              <th>Model</th>
              <th className="hide-sm">Year</th>
              {!isOwner && <th className="hide-sm">Owner</th>}
              {canEdit && <th><span className="hide-sm">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((m) => (
              <tr key={m.id}>
                <td>{m.plateNumber}</td>
                <td>{m.model}</td>
                <td className="hide-sm">{m.year}</td>
                {!isOwner && <td className="hide-sm">{m.ownerName}</td>}
                {canEdit && (
                  <td>
                    <button className="btn btn-outline btn-small" onClick={() => openEdit(m)}>Edit</button>
                    <button className="btn btn-outline btn-small" onClick={() => handleDelete(m)}>Delete</button>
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

function Motorcycles() {
  return (
    <PageShell title="Motorcycles" roles={['Admin', 'Mechanic', 'Owner']}>
      <MotorcycleList />
    </PageShell>
  )
}

export default Motorcycles
