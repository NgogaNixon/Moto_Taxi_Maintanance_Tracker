import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, cachedGet, clearCache, errorText } from '../api.js'
import { money } from '../format.js'
import '../member4.css'

function RepairPartsList({ repairId }) {
    const navigate = useNavigate()
    const [stock, setStock] = useState([])
    const [used, setUsed] = useState([])
    const [loading, setLoading] = useState(true)
    const [partId, setPartId] = useState('')
    const [quantity, setQuantity] = useState('1')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [busy, setBusy] = useState(false)

    useEffect(() => {
        Promise.all([
            cachedGet('/api/spare-parts'),
            api(`/api/repairs/${repairId}/parts`),
        ]).then(([partsResult, usedResult]) => {
            if (partsResult.ok) {
                setStock(partsResult.data)
            } else {
                setError(errorText(partsResult))
            }
            if (usedResult.ok) {
                setUsed(usedResult.data.parts)
            } else {
                setError(errorText(usedResult))
            }
            setLoading(false)
        })
    }, [repairId])

    const selected = stock.find((p) => p.id === Number(partId))
    const preview = selected ? selected.price * (Number(quantity) || 0) : 0
    const partsTotal = used.reduce((sum, row) => sum + row.lineTotal, 0)

    async function handleAdd(e) {
        e.preventDefault()
        setError('')
        setNotice('')

        if (selected && Number(quantity) > selected.stock) {
            setError(`Not enough stock for ${selected.name}. You asked for ${quantity} but only ${selected.stock} left.`)
            return
        }

        setBusy(true)
        const result = await api(`/api/repairs/${repairId}/parts`, 'POST', {
            sparePartId: Number(partId),
            quantity: Number(quantity),
        })
        setBusy(false)

        if (!result.ok) {
            setError(errorText(result))
            return
        }

        clearCache('/api/spare-parts')

        const row = result.data
        setUsed([...used, row])
        setStock(stock.map((p) => (p.id === row.sparePartId ? { ...p, stock: row.stockLeft, isLow: row.isLow } : p)))
        setNotice(`Added ${row.quantity} x ${row.name}. Stock left: ${row.stockLeft}.`)
        setQuantity('1')
    }

    async function handleRemove(row) {
        if (!window.confirm(`Remove ${row.name} from this repair? The stock will be put back.`)) {
            return
        }
        setError('')
        setNotice('')

        const result = await api(`/api/repairs/${repairId}/parts/${row.id}`, 'DELETE')
        if (!result.ok) {
            setError(errorText(result))
            return
        }

        clearCache('/api/spare-parts')

        setUsed(used.filter((r) => r.id !== row.id))
        setStock(stock.map((p) => (
            p.id === result.data.sparePartId ? { ...p, stock: result.data.stockLeft, isLow: result.data.isLow } : p
        )))
        setNotice('Part removed. Stock put back.')
    }

    if (loading) {
        return <p className="center-note">Loading...</p>
    }

    return (
        <>
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {notice && <div className="alert alert-ok" role="status">{notice}</div>}

            <form className="panel" onSubmit={handleAdd}>
                <h2>Repair #{repairId}: add a part</h2>
                <div className="form-grid">
                    <div>
                        <label htmlFor="part">Spare part</label>
                        <select
                            id="part"
                            className="input"
                            value={partId}
                            onChange={(e) => setPartId(e.target.value)}
                            required
                        >
                            <option value="">Choose a part...</option>
                            {stock.map((p) => (
                                <option key={p.id} value={p.id} disabled={p.stock === 0}>
                                    {p.name} (stock {p.stock})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="quantity">Quantity</label>
                        <input
                            id="quantity"
                            className="input"
                            type="number"
                            min="1"
                            step="1"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            required
                        />
                    </div>
                </div>

                {selected && (
                    <p>
                        {money(selected.price)} each. This line costs <strong>{money(preview)}</strong>.
                        {selected.isLow && <span className="badge badge-low"> Low stock</span>}
                    </p>
                )}

                <div className="form-actions">
                    <button type="submit" className="btn" disabled={busy}>
                        {busy ? 'Adding...' : 'Add part'}
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => navigate('/repairs/parts')}>
                        Change repair
                    </button>
                </div>
            </form>

            <div className="panel">
                <h2>Parts used</h2>
                {used.length === 0 ? (
                    <p className="empty">No parts recorded for this repair yet.</p>
                ) : (
                    <>
                        <table className="tbl">
                            <thead>
                                <tr>
                                    <th>Part</th>
                                    <th className="num">Quantity</th>
                                    <th className="num">Unit price</th>
                                    <th className="num">Total</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {used.map((row) => (
                                    <tr key={row.id}>
                                        <td data-label="Part">{row.name}</td>
                                        <td data-label="Quantity" className="num">{row.quantity}</td>
                                        <td data-label="Unit price" className="num">{money(row.unitPrice)}</td>
                                        <td data-label="Total" className="num">{money(row.lineTotal)}</td>
                                        <td data-label="Actions">
                                            <div className="row-actions">
                                                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleRemove(row)}>
                                                    Remove
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <div className="total-bar">
                            <span>Parts total</span>
                            <span>{money(partsTotal)}</span>
                        </div>
                    </>
                )}
            </div>
        </>
    )
}

function RepairParts() {
    const { repairId } = useParams()
    const navigate = useNavigate()
    const [number, setNumber] = useState('')

    return (
        <div className="m4">
            <h1 className="page-title">Record Parts Used</h1>

            {repairId ? (
                <RepairPartsList repairId={repairId} />
            ) : (
                <form
                    className="panel narrow"
                    onSubmit={(e) => {
                        e.preventDefault()
                        navigate(`/repairs/${Number(number)}/parts`)
                    }}
                >
                    <h2>Which repair are you working on?</h2>
                    <label htmlFor="repair-number">Repair number</label>
                    <input
                        id="repair-number"
                        className="input"
                        type="number"
                        min="1"
                        step="1"
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        required
                    />
                    <div className="form-actions">
                        <button type="submit" className="btn">Open</button>
                    </div>
                </form>
            )}
        </div>
    )
}

export default RepairParts