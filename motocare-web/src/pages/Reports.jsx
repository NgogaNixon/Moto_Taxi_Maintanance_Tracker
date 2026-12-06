import { useEffect, useState } from 'react'
import { api, errorText } from '../api.js'
import { money } from '../format.js'
import '../member4.css'

function Reports() {
    const [report, setReport] = useState(null)
    const [error, setError] = useState('')

    useEffect(() => {
        api('/api/reports/low-stock').then((result) => {
            if (result.ok) {
                setReport(result.data)
            } else {
                setError(errorText(result))
            }
        })
    }, [])

    return (
        <div className="m4">
            <h1 className="page-title">Reports</h1>

            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {!report && !error && <p className="center-note">Loading...</p>}

            {report && (
                <div className="panel">
                    <h2>Low stock parts ({report.level} or fewer left)</h2>
                    {report.parts.length === 0 ? (
                        <p className="empty">All parts are well stocked.</p>
                    ) : (
                        <table className="tbl">
                            <thead>
                                <tr>
                                    <th>Part</th>
                                    <th className="num">Price</th>
                                    <th className="num">Stock left</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.parts.map((part) => (
                                    <tr key={part.id}>
                                        <td data-label="Part">{part.name}</td>
                                        <td data-label="Price" className="num">{money(part.price)}</td>
                                        <td data-label="Stock left" className="num">
                                            <span className="badge badge-low">{part.stock}</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    )
}

export default Reports