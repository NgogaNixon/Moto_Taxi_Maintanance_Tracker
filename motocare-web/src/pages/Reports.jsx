import { useEffect, useState } from 'react'
import { api, errorText } from '../api.js'
import { money } from '../format.js'
import '../member4.css'

const tabs = [
    {
        id: 'low-stock',
        label: 'Low stock',
        path: '/api/reports/low-stock',
        rows: (data) => data.parts,
        empty: 'All parts are well stocked.',
        columns: [
            ['Part', 'name', 'text'],
            ['Price', 'price', 'money'],
            ['Stock left', 'stock', 'low'],
        ],
    },
    {
        id: 'per-motorcycle',
        label: 'Repairs per motorcycle',
        path: '/api/reports/repairs-per-motorcycle',
        rows: (data) => data,
        empty: 'No repairs yet.',
        columns: [
            ['Plate', 'plate', 'text'],
            ['Owner', 'owner', 'text'],
            ['Repairs', 'repairs', 'num'],
            ['Total cost', 'totalCost', 'money'],
        ],
    },
    {
        id: 'per-owner',
        label: 'Cost per owner',
        path: '/api/reports/cost-per-owner',
        rows: (data) => data,
        empty: 'No repairs yet.',
        columns: [
            ['Owner', 'ownerName', 'text'],
            ['Repairs', 'repairs', 'num'],
            ['Labour', 'labour', 'money'],
            ['Parts', 'parts', 'money'],
            ['Total', 'total', 'money'],
        ],
    },
    {
        id: 'overdue',
        label: 'Overdue services',
        path: '/api/reports/overdue-services',
        rows: (data) => data,
        empty: 'No motorcycle is overdue for a service.',
        columns: [
            ['Plate', 'plate', 'text'],
            ['Owner', 'owner', 'text'],
            ['Was due', 'nextServiceDate', 'date'],
            ['Days overdue', 'daysOverdue', 'late'],
        ],
    },
    // --- NEW TAB ADDED HERE ---
    {
        id: 'income',
        label: 'Monthly income per garage',
        path: '/api/reports/monthly-income',
        rows: (data) => data,
        empty: 'No completed repairs yet.',
        columns: [
            ['Garage', 'garage', 'text'],
            ['Month', 'month', 'text'],
            ['Repairs', 'repairs', 'num'],
            ['Income', 'income', 'money'],
        ],
    },
]

function cell(value, kind) {
    if (kind === 'money') {
        return money(value)
    }
    if (kind === 'date') {
        return new Date(value).toLocaleDateString()
    }
    if (kind === 'low' || kind === 'late') {
        return <span className="badge badge-low">{value}</span>
    }
    return value
}

function Reports() {
    const [active, setActive] = useState(tabs[0].id)
    const [data, setData] = useState({})
    const [error, setError] = useState('')

    useEffect(() => {
        if (data[active]) {
            return
        }
        const tab = tabs.find((t) => t.id === active)
        api(tab.path).then((result) => {
            if (result.ok) {
                setData((old) => ({ ...old, [active]: tab.rows(result.data) }))
            } else {
                setError(errorText(result))
            }
        })
    }, [active])

    const tab = tabs.find((t) => t.id === active)
    const rows = data[active]

    function openTab(id) {
        setError('')
        setActive(id)
    }

    return (
        <div className="m4">
            <h1 className="page-title">Reports</h1>

            <div className="tabs">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={t.id === active ? 'tab active' : 'tab'}
                        aria-pressed={t.id === active}
                        onClick={() => openTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {error && <div className="alert alert-error" role="alert">{error}</div>}
            {!rows && !error && <p className="center-note">Loading...</p>}

            {rows && (
                <div className="panel">
                    <h2>{tab.label}</h2>
                    {rows.length === 0 ? (
                        <p className="empty">{tab.empty}</p>
                    ) : (
                        <table className="tbl">
                            <thead>
                                <tr>
                                    {tab.columns.map(([title, , kind]) => (
                                        <th key={title} className={kind === 'text' ? '' : 'num'}>{title}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, index) => (
                                    <tr key={index}>
                                        {tab.columns.map(([title, field, kind]) => (
                                            <td key={title} data-label={title} className={kind === 'text' ? '' : 'num'}>
                                                {cell(row[field], kind)}
                                            </td>
                                        ))}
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

