import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, Clock4, IndianRupee } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { Link } from 'react-router-dom'
import { detectException, getDashboardSummary, getExceptions } from '../api/client'
import SeverityBadge from '../components/SeverityBadge'
import SummaryCard from '../components/SummaryCard'
import { riskTrend } from '../data/tradeData'
import { formatCurrency } from '../utils/formatters'

function getExceptionText(exceptionTypes) {
  if (!exceptionTypes || exceptionTypes.length === 0) {
    return 'No exception type available'
  }
  return exceptionTypes.join(' + ')
}

function getTimeWindowLabel(hours) {
  if (!hours) {
    return 'Act as soon as possible'
  }
  return `Act within ${hours} hours`
}

function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [exceptions, setExceptions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [detecting, setDetecting] = useState(false)
  const [detectMessage, setDetectMessage] = useState('')

  useEffect(() => {
    async function loadData() {
      try {
        const [summaryData, exceptionData] = await Promise.all([getDashboardSummary(), getExceptions()])
        setSummary(summaryData)
        setExceptions(exceptionData)
      } catch {
        setError('Unable to load dashboard data. Confirm backend is running on port 8000.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  async function refreshData() {
    const [summaryData, exceptionData] = await Promise.all([getDashboardSummary(), getExceptions()])
    setSummary(summaryData)
    setExceptions(exceptionData)
  }

  async function handleRunDetect() {
    setDetecting(true)
    setDetectMessage('')
    try {
      const result = await detectException({
        shipment_id: 'SHP001',
        signals: [
          {
            source: 'shipping_line',
            claim: 'vessel departs Apr 3',
            raw_data: { eta_hint: 'Apr 3' },
          },
          {
            source: 'ais_live',
            claim: 'vessel still at berth',
            raw_data: { berth_state: 'still_at_berth' },
          },
        ],
      })

      await refreshData()
      setDetectMessage(`New exception detected: #${result.id}`)
    } catch {
      setDetectMessage('Failed to run AI detect. Check backend and ANTHROPIC_API_KEY if needed.')
    } finally {
      setDetecting(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">AI Exception Detection</p>
            <p className="text-xs text-slate-500">Trigger the backend /exceptions/detect pipeline with sample live signals.</p>
          </div>
          <button
            type="button"
            onClick={handleRunDetect}
            disabled={detecting}
            className="rounded-md bg-[#0a1b37] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#11284d] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {detecting ? 'Running...' : 'Run AI Detect for SHP001'}
          </button>
        </div>
        {detectMessage ? <p className="mt-2 text-xs text-slate-600">{detectMessage}</p> : null}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard title="Active Shipments" value={summary?.total_active_shipments ?? '-'} />
        <SummaryCard
          title="Active Exceptions"
          value={summary?.total_active_exceptions ?? '-'}
          tone={(summary?.total_active_exceptions ?? 0) > 0 ? 'danger' : 'default'}
        />
        <SummaryCard title="Money at Risk" value={formatCurrency(summary?.total_money_at_risk_inr ?? 0)} tone="danger" />
        <SummaryCard
          title="Exceptions Resolved Today"
          value={summary?.exceptions_resolved_today ?? '-'}
          tone="success"
          subtitle="Across all monitored corridors"
        />
      </section>

      {loading ? <p className="text-sm text-slate-500">Loading dashboard...</p> : null}
      {error ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

      <section className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">Active Exceptions</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
              <AlertTriangle size={13} />
              Requires action
            </span>
          </div>

          <div className="space-y-4">
            {exceptions.map((exception) => (
              <article key={exception.exception_id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{exception.shipment_id}</p>
                    <p className="text-sm text-slate-600">Live shipment exception</p>
                  </div>
                  <SeverityBadge severity={exception.severity} />
                </div>

                <p className="mt-3 text-sm text-slate-800">{getExceptionText(exception.exception_types)}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock4 size={13} />
                    {getTimeWindowLabel(exception.time_window_hours)}
                  </p>

                  <Link
                    to={`/exception/${exception.exception_id}`}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0a1b37] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#11284d]"
                  >
                    View Resolution Plan
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
            {!loading && exceptions.length === 0 ? <p className="text-sm text-slate-500">No active exceptions.</p> : null}
          </div>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <IndianRupee className="text-red-600" size={17} />
            <h2 className="font-display text-lg font-semibold text-slate-900">Risk Exposure Trend</h2>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={riskTrend} margin={{ left: 0, right: 0, top: 20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#dc2626" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="risk" stroke="#b91c1c" fill="url(#riskFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <p className="mt-4 text-xs text-slate-500">The curve indicates concentration of exception risk during this week.</p>
        </article>
      </section>
    </div>
  )
}

export default DashboardPage
