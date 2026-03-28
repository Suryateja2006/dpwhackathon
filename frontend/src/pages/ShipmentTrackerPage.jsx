import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getShipments } from '../api/client'
import { getSeverityStyles } from '../utils/formatters'

function mapSeverity(summary) {
  if (!summary) {
    return 'low'
  }
  return summary.severity || 'low'
}

function mapStatus(summary) {
  if (!summary) {
    return 'No Active Exception'
  }
  if (summary.severity === 'critical') {
    return 'Critical'
  }
  if (summary.severity === 'medium') {
    return 'Medium Risk'
  }
  return 'On Watch'
}

function ShipmentTrackerPage() {
  const navigate = useNavigate()
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadShipments() {
      try {
        const data = await getShipments()
        setShipments(data)
      } catch {
        setError('Unable to load shipments. Confirm backend is running on port 8000.')
      } finally {
        setLoading(false)
      }
    }

    loadShipments()
  }, [])

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">Shipment Tracker</h1>
        <p className="text-sm text-slate-500">All active corridors and exceptions in one view.</p>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
              <tr>
                <th className="px-4 py-3">Shipment ID</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">ETA</th>
                <th className="px-4 py-3">Exception</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((shipment) => {
                const severity = mapSeverity(shipment.active_exception_summary)
                const style = getSeverityStyles(severity)
                const exceptionId = shipment.active_exception_summary?.exception_id
                const statusLabel = mapStatus(shipment.active_exception_summary)
                const eta = shipment.eta ? new Date(shipment.eta).toLocaleString() : '-'

                return (
                  <tr
                    key={shipment.shipment_id}
                    className={`cursor-pointer border-t border-slate-200 ${style.row} hover:bg-opacity-100`}
                    onClick={() => exceptionId && navigate(`/exception/${exceptionId}`)}
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900">{shipment.shipment_id}</td>
                    <td className="px-4 py-3 text-slate-700">{shipment.origin} -&gt; {shipment.destination}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-semibold ${style.badge}`}>
                        {statusLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{eta}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {shipment.active_exception_summary?.exception_types?.join(' + ') || 'No active exception'}
                    </td>
                    <td className="px-4 py-3">
                      {exceptionId ? (
                        <Link
                          to={`/exception/${exceptionId}`}
                          onClick={(event) => event.stopPropagation()}
                          className="text-xs font-semibold text-[#0a1b37] underline decoration-dashed underline-offset-4"
                        >
                          Open details
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">No action</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {loading ? <p className="text-sm text-slate-500">Loading shipments...</p> : null}
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
    </div>
  )
}

export default ShipmentTrackerPage
