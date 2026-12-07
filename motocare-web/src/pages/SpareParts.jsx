import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, cachedGet, clearCache, errorText } from '../api.js'
import { useAuth } from '../AuthContext.jsx'
import { money } from '../format.js'
import '../member4.css'

const emptyForm = { id: null, name: '', price: '', stock: '' }

function SpareParts() {
    const { user } = useAuth()
    const isAdmin = Boolean(user) && user.role === 'Admin'

    const [parts, setParts] = useState([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [form, setForm] = useState(null)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        cachedGet('/api/spare-parts').then((result) => {
            if (result.ok) {
                setParts(result.data)
            } else {
                setError(errorText(result))
            }
            setLoading(false)
        })
    }, [])

    const shown = useMemo(() => {
        const term = search.trim().toLowerCase()
        return parts
            .filter((p) => p.name.toLowerCase().includes(term))
            .sort((a, b) => a.name.localeCompare(b.name))
    }, [parts, search])

    const lowCount = parts.filter((p) => p.isLow).length
    const totalValue = parts.reduce((sum, p) => sum + p.price * p.stock, 0)

    function startAdd() {
        setError('')
        setNotice('')
        setForm({ ...emptyForm })
    }

    function startEdit(part) {
        setError('')
        setNotice('')
        setForm({ id: part.id, name: part.name, price: part.price, stock: part.stock })
    }

    function change(field, value) {
        setForm({ ...form, [field]: value })
    }

    async function handleSave(e) {
        e.preventDefault()
        setError('')
        setNotice('')
        setBusy(true)

        const body = { name: form.name, price: Number(form.price), stock: Number(form.stock) }
        const result = form.id
            ? await api(`/api/spare-parts/${form.id}`, 'PUT', body)
            : await api('/api/spare-parts', 'POST', body)
        setBusy(false)

        if (!result.ok) {
            setError(errorText(result))
            return
        }

        clearCache('/api/spare-parts')

        if (form.id) {
            setParts(parts.map((p) => (p.id === form.id ? result.data : p)))
            setNotice('Spare part updated.')
        } else {
            setParts([...parts, result.data])
            setNotice('Spare part added.')
        }
        setForm(null)
    }

    async function handleDelete(part) {
        if (!window.confirm(`Delete ${part.name}?`)) {
            return
        }
        setError('')
        setNotice('')

        const result = await api(`/api/spare-parts/${part.id}`, 'DELETE')
        if (!result.ok) {
            setError(errorText(result))
            return
        }

        clearCache('/api/spare-parts')
        setParts(parts.filter((p) => p.id !== part.id))
        setNotice('Spare part deleted.')
    }

    if (loading) {
        return <p className="center-note">Loading...</p>
    }

    return (
        <div className="m4">
            <h1 className="page-title">Spare Parts</h1>

            <div className="stats">
                <div className="stat">
                    <strong>{parts.length}</strong>
                    Kinds of parts
                </div>
                <div className="stat warn">
                    <strong>{lowCount}</strong>
                    Low stock
                </div>
                <div className="stat">
                    <strong>{money(totalValue)}</strong>
                    Stock value
                </div>
            </div>

            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {notice && <div className="alert alert-ok" role="status">{notice}</div>}

            {isAdmin && form && (
                <form className="panel" onSubmit={handleSave}>
                    <h2>{form.id ? 'Edit spare part' : 'Add spare part'}</h2>
                    <div className="form-grid">
                        <div>
                            <label htmlFor="part-name">Name</label>
                            <input
                                id="part-name"
                                className="input"
                                value={form.name}
                                maxLength={100}
                                onChange={(e) => change('name', e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="part-price">Price (RWF)</label>
                            <input
                                id="part-price"
                                className="input"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.price}
                                onChange={(e) => change('price', e.target.value)}
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="part-stock">Stock</label>
                            <input
                                id="part-stock"
                                className="input"
                                type="number"
                                min="0"
                                step="1"
                                value={form.stock}
                                onChange={(e) => change('stock', e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="form-actions">
                        <button type="submit" className="btn" disabled={busy}>
                            {busy ? 'Saving...' : 'Save'}
                        </button>
                        <button type="button" className="btn btn-outline" onClick={() => setForm(null)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="panel">
                <div className="toolbar">
                    <input
                        className="input"
                        placeholder="Search spare parts..."
                        aria-label="Search spare parts"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {isAdmin ? (
                        <button type="button" className="btn" onClick={startAdd}>+ Add spare part</button>
                    ) : (
                        <Link to="/repairs/parts" className="btn">Record parts used</Link>
                    )}
                </div>

                {shown.length === 0 ? (
                    <p className="empty">No spare parts found.</p>
                ) : (
                    <table className="tbl">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th className="num">Price</th>
                                <th className="num">Stock</th>
                                <th>Status</th>
                                {isAdmin && <th></th>}
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((part) => (
                                <tr key={part.id}>
                                    <td data-label="Name">{part.name}</td>
                                    <td data-label="Price" className="num">{money(part.price)}</td>
                                    <td data-label="Stock" className="num">{part.stock}</td>
                                    <td data-label="Status">
                                        {part.isLow ? (
                                            <span className="badge badge-low">Low stock</span>
                                        ) : (
                                            <span className="badge badge-ok">In stock</span>
                                        )}
                                    </td>
                                    {isAdmin && (
                                        <td data-label="Actions">
                                            <div className="row-actions">
                                                <button type="button" className="btn btn-sm btn-outline" onClick={() => startEdit(part)}>
                                                    Edit
                                                </button>
                                                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(part)}>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    )
}

export default SpareParts

