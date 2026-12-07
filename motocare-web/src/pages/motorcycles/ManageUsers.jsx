import { useEffect, useState } from 'react'
import { api, errorText } from '../../api.js'
import { passwordChecks } from '../../passwordRules.js'
import '../../password.css'
import './motorcycles.css'

const emptyForm = { fullName: '', email: '', password: '', role: 'Owner' }

const filters = [
  { value: '', label: 'Everyone' },
  { value: 'Owner', label: 'Owners' },
  { value: 'Mechanic', label: 'Mechanics' },
  { value: 'Admin', label: 'Admins' },
]

function ManageUsers() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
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
    setConfirmId(null)
    setShowForm(true)
    setError('')
    setMessage('')
  }

  function openEdit(user) {
    setForm({ fullName: user.fullName, email: user.email, password: '', role: user.role })
    setEditingId(user.id)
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

    if (form.password && !passwordChecks(form.password, form.email).every((c) => c.ok)) {
      setError('The password does not meet every rule in the list yet.')
      return
    }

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

    setMessage(editingId ? `${saved.fullName} saved.` : `${saved.fullName} added as ${saved.role.toLowerCase()}.`)
    closeForm()
  }

  async function handleDelete(user) {
    setError('')
    setMessage('')

    const result = await api(`/api/users/${user.id}`, 'DELETE')
    setConfirmId(null)

    if (!result.ok) {
      setError(errorText(result))
      return
    }

    setUsers(users.filter((u) => u.id !== user.id))
    setMessage(`${user.fullName} deleted.`)
  }

  const term = search.trim().toLowerCase()
  const shown = users.filter(
    (u) =>
      (roleFilter === '' || u.role === roleFilter) &&
      (u.fullName.toLowerCase().includes(term) || u.email.includes(term)),
  )
  const editing = users.find((u) => u.id === editingId)

  const checks = passwordChecks(form.password, form.email)
  const metCount = checks.filter((c) => c.ok).length
  const strength = metCount === checks.length ? 'good' : metCount >= 4 ? 'mid' : 'low'

  function countFor(role) {
    return role === '' ? users.length : users.filter((u) => u.role === role).length
  }

  return (
    <div className="moto-page">
      <div className="moto-head">
        <div>
          <h1 className="page-title">Manage users</h1>
          <p className="page-sub">Add owners and mechanics, change their details, or remove them.</p>
        </div>
        {!showForm && (
          <button className="btn" onClick={openAdd}>Add user</button>
        )}
      </div>

      {showForm && (
        <form className="moto-form" onSubmit={handleSave}>
          <h2>{editing ? `Edit ${editing.fullName}` : 'Add a user'}</h2>

          <div>
            <label htmlFor="fullName">Full name</label>
            <input
              id="fullName"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              maxLength={100}
              autoComplete="off"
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
              autoComplete="off"
              required
            />
          </div>

          <div>
            <label htmlFor="password">{editing ? 'New password' : 'Password'}</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              maxLength={100}
              autoComplete="new-password"
              aria-describedby="passwordRules"
              required={!editing}
            />
            {editing && !form.password && (
              <p className="moto-hint">Leave empty to keep the current password.</p>
            )}
            {(!editing || form.password) && (
              <div id="passwordRules">
                <div className={`pw-bar ${strength}`}>
                  <span style={{ width: (metCount / checks.length) * 100 + '%' }}></span>
                </div>
                <ul className="pw-list">
                  {checks.map((check) => (
                    <li key={check.label} className={check.ok ? 'met' : ''}>
                      {check.ok ? '✓ ' : '○ '}
                      {check.label}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="role">Role</label>
            <select id="role" name="role" value={form.role} onChange={handleChange}>
              <option value="Owner">Owner</option>
              <option value="Mechanic">Mechanic</option>
            </select>
          </div>

          {error && <div className="moto-msg moto-msg-error moto-form-msg" role="alert">{error}</div>}

          <div className="moto-form-actions">
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving...' : editing ? 'Save changes' : 'Add user'}
            </button>
            <button type="button" className="btn btn-outline" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {error && !showForm && <div className="moto-msg moto-msg-error" role="alert">{error}</div>}
      {message && <div className="moto-msg moto-msg-ok" role="status">{message}</div>}

      {!loaded ? (
        <p className="page-note">Loading users...</p>
      ) : (
        <>
          <div className="moto-toolbar">
            <div className="moto-filter" role="group" aria-label="Show users by role">
              {filters.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={roleFilter === f.value}
                  onClick={() => setRoleFilter(f.value)}
                >
                  {f.label}
                  <span className="moto-count">{countFor(f.value)}</span>
                </button>
              ))}
            </div>
            <label htmlFor="userSearch" className="visually-hidden">Search users</label>
            <input
              id="userSearch"
              type="search"
              className="moto-search"
              placeholder="Search by name or email"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {shown.length === 0 ? (
            <div className="moto-empty">
              <p>
                Nobody matches this search.{' '}
                <button
                  className="moto-link-btn"
                  onClick={() => {
                    setSearch('')
                    setRoleFilter('')
                  }}
                >
                  Show everyone
                </button>
              </p>
            </div>
          ) : (
            <table className="moto-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className={confirmId === u.id ? 'is-confirming' : ''}>
                    <td className="moto-strong">{u.fullName}</td>
                    <td>
                      <span className={`moto-role ${u.role === 'Admin' ? 'moto-role-admin' : ''}`}>{u.role}</span>
                    </td>
                    <td className="moto-muted">{u.email}</td>
                    <td className="moto-muted" data-label="Joined">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      {u.role === 'Admin' ? (
                        <span className="moto-muted">Protected</span>
                      ) : confirmId === u.id ? (
                        <span className="moto-actions">
                          <span className="moto-confirm-text">Delete {u.fullName}? This cannot be undone.</span>
                          <button className="btn moto-btn-danger moto-btn-small" onClick={() => handleDelete(u)}>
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
                            onClick={() => openEdit(u)}
                            aria-label={`Edit ${u.fullName}`}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-outline moto-btn-small moto-btn-delete"
                            onClick={() => setConfirmId(u.id)}
                            aria-label={`Delete ${u.fullName}`}
                          >
                            Delete
                          </button>
                        </span>
                      )}
                    </td>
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

export default ManageUsers
