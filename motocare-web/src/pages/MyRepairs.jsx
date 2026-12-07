import { useEffect, useState } from 'react'
import { api, errorText } from '../api.js'
import { money } from '../format.js'
import '../member4.css'

function formatDate(value) {
    return value ? new Date(value).toLocaleDateString() : 'Not set'
}

function MyRepairs() {
    const [report, setReport] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        api('/api/my-repairs').then((result) => {
            if (result.ok) {
                setReport(result.data)
            } else {
                setError(errorText(result))
            }
        })
    }, [])

    return (
        <div className="m4">
            <h1 className="page-title">Repair Costs</h1>

            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {!report && !error && <p className="center-note">Loading...</p>}

            {report && (
                <>
                    <div className="stats">
                        <div className="stat">
                            <strong>{report.repairs.length}</strong>
                            Repairs
                        </div>
                        <div className="stat warn">
                            <strong>{money(report.totalSpent)}</strong>
                            Total spent
                        </div>
                    </div>

                    {report.repairs.length === 0 && (
                        <p className="empty">No repairs yet. Your repair costs will show here.</p>
                    )}

                    {report.repairs.map((repair) => (
                        <div className="panel" key={repair.repairId}>
                            <h2>{repair.plate} · {repair.serviceType}</h2>
                            <p>
                                Completed: {formatDate(repair.completedAt)} · Next service: {formatDate(repair.nextServiceDate)}
                            </p>

                            {repair.parts.length > 0 && (
                                <table className="tbl">
                                    <thead>
                                        <tr>
                                            <th>Part</th>
                                            <th className="num">Quantity</th>
                                            <th className="num">Unit price</th>
                                            <th className="num">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {repair.parts.map((part, index) => (
                                            <tr key={index}>
                                                <td data-label="Part">{part.name}</td>
                                                <td data-label="Quantity" className="num">{part.quantity}</td>
                                                <td data-label="Unit price" className="num">{money(part.unitPrice)}</td>
                                                <td data-label="Total" className="num">{money(part.lineTotal)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}

                            <p>Labour: {money(repair.labour)} · Parts: {money(repair.parts.reduce((s, p) => s + p.lineTotal, 0))}</p>
                            <div className="total-bar">
                                <span>Total cost</span>
                                <span>{money(repair.total)}</span>
                            </div>
                        </div>
                    ))}
                </>
            )}
        </div>
    )
}

export default MyRepairs

