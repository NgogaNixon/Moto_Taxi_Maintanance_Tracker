import { useEffect, useState } from 'react'
import { api, errorText } from '../../api.js'
import './motorcycles.css'

const emptyForm = { fullName: '', email: '', password: '', role: 'Owner' }

function UserList() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    api('/api/users').then((result) => {
      if (result.ok) {
        setUsers(result.data)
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

  function openEdit(user) {
    setForm({ fullName: user.fullName, email: user.email, password: '', role: user.role })
    setEditingId(user.id)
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
      ? await api(`/api/users/${editingId}`, 'PUT', {
          fullName: form.fullName,
          email: form.email,
          role: form.role,
          newPassword: form.password || null,
        })
      : await api('/api/users', 'POST', form)

    setBusy(false)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    const saved = {
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      role: form.role,
    }

    if (editingId) {
      setUsers(users.map((u) => (u.id === editingId ? { ...u, ...saved } : u)))
    } else {
      const added = { ...saved, id: result.data.id, createdAt: new Date().toISOString() }
      setUsers([...users, added].sort((a, b) => a.fullName.localeCompare(b.fullName)))
    }

    setMessage(result.data.message)
    closeForm()
  }

  async function handleDelete(user) {
    if (!window.confirm(`Delete user ${user.fullName}?`)) {
      return
    }

    setError('')
    setMessage('')

    const result = await api(`/api/users/${user.id}`, 'DELETE')

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setUsers(users.filter((u) => u.id !== user.id))
    setMessage(result.data.message)
  }

  const term = search.trim().toLowerCase()
  const shown = users.filter(
    (u) =>
      (roleFilter === '' || u.role === roleFilter) &&
      (u.fullName.toLowerCase().includes(term) || u.email.includes(term)),
  )

  return (
    <>
      <div className="moto-tools">
        <input
          type="search"
          placeholder="Search by name or email"
          aria-label="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          <option value="Owner">Owners</option>
          <option value="Mechanic">Mechanics</option>
          <option value="Admin">Admins</option>
        </select>
        {!showForm && (
          <button className="btn" onClick={openAdd}>Add user</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form card" onSubmit={handleSave}>
          <div>
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              maxLength={100}
              required
            />
          </div>

          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              maxLength={150}
              required
            />
          </div>

          <div>
            <label htmlFor="password">{editingId ? 'New password (optional)' : 'Password'}</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              maxLength={100}
              required={!editingId}
            />
          </div>

          <div>
            <label htmlFor="role">Role</label>
            <select id="role" name="role" value={form.role} onChange={handleChange}>
              <option value="Owner">Owner</option>
              <option value="Mechanic">Mechanic</option>
            </select>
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
        <p className="moto-empty">No users found.</p>
      ) : (
        <table className="moto-table">
          <thead>
            <tr>
              <th>Name</th>
              <th className="hide-sm">Email</th>
              <th>Role</th>
              <th className="hide-sm">Joined</th>
              <th><span className="hide-sm">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td className="hide-sm">{u.email}</td>
                <td>{u.role}</td>
                <td className="hide-sm">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td>
                  {u.role !== 'Admin' && (
                    <>
                      <button className="btn btn-outline btn-small" onClick={() => openEdit(u)}>Edit</button>
                      <button className="btn btn-outline btn-small" onClick={() => handleDelete(u)}>Delete</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

function ManageUsers() {
  return (
    <div className="moto-page">
      <h1 className="page-title">Manage users</h1>
      <UserList />
    </div>
  )
}

export default ManageUsers
