import { useEffect, useMemo, useState } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  FileText,
  MessageCircle,
  ShieldAlert,
  X,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getExceptionById, resolveException } from '../api/client'
import SeverityBadge from '../components/SeverityBadge'
import { formatCurrency, getSeverityStyles } from '../utils/formatters'

const tabs = ['Freight Forwarder', 'Exporter', 'Importer', 'Customs Broker']

function toStakeholderKey(tabLabel) {
  if (tabLabel === 'Freight Forwarder') {
    return 'forwarder'
  }
  if (tabLabel === 'Customs Broker') {
    return 'customs_broker'
  }
  return tabLabel.toLowerCase()
}

function toSeverityFromVerdict(verdict) {
  if (verdict === 'unreliable') {
    return 'critical'
  }
  if (verdict === 'uncertain') {
    return 'medium'
  }
  return 'low'
}

function ExceptionDetailPage() {
  const { exceptionId } = useParams()
  const [activeTab, setActiveTab] = useState(tabs[0])
  const [showDraft, setShowDraft] = useState(false)
  const [exception, setException] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [resolveLoading, setResolveLoading] = useState(false)
  const [resolveMessage, setResolveMessage] = useState('')

  useEffect(() => {
    async function loadDetail() {
      try {
        const data = await getExceptionById(exceptionId)
        setException(data)
      } catch {
        setError('Unable to load exception details. Confirm backend is running on port 8000.')
      } finally {
        setLoading(false)
      }
    }

    loadDetail()
  }, [exceptionId])

  async function handleResolve() {
    setResolveLoading(true)
    setResolveMessage('')
    try {
      await resolveException(exceptionId)
      const refreshed = await getExceptionById(exceptionId)
      setException(refreshed)
      setResolveMessage('Exception resolved successfully.')
    } catch {
      setResolveMessage('Failed to resolve exception.')
    } finally {
      setResolveLoading(false)
    }
  }

  const currentPlan = useMemo(() => {
    const key = toStakeholderKey(activeTab)
    return exception?.actions?.find((action) => action.stakeholder_type === key)
  }, [activeTab, exception])

  if (loading) {
    return <p className="text-sm text-slate-500">Loading exception detail...</p>
  }

  if (error || !exception) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-slate-700">{error || 'Exception not found.'}</p>
        <Link to="/" className="mt-3 inline-block text-sm font-semibold text-[#0a1b37] underline">
          Back to dashboard
        </Link>
      </div>
    )
  }

  const style = getSeverityStyles(exception.severity)
  const trustScores = exception.signals ?? []
  const signals = exception.signals ?? []
  const consequences = exception.consequences ?? []
  const timeline = exception.resolution_timeline ?? []
  const totalConsequence = consequences.reduce((acc, item) => acc + item.estimated_cost_inr, 0)

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Exception Detail</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-semibold text-slate-900">Exception #{exception.id}</h1>
            <p className="text-sm text-slate-600">Shipment: {exception.shipment_id}</p>
          </div>
          <SeverityBadge severity={exception.severity} />
        </div>
        <p className="mt-3 text-sm text-slate-800">{exception.exception_types?.join(' + ') || 'No exception types listed'}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResolve}
            disabled={resolveLoading || exception.status === 'resolved'}
            className="rounded-md bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resolveLoading ? 'Resolving...' : exception.status === 'resolved' ? 'Already Resolved' : 'Mark as Resolved'}
          </button>
          {resolveMessage ? <p className="text-xs text-slate-600">{resolveMessage}</p> : null}
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">A. What is happening?</h2>
          <ul className="mt-4 space-y-3">
            {signals.map((signal) => {
              const signalStyle = getSeverityStyles(toSeverityFromVerdict(signal.verdict))
              const SignalIcon =
                signalStyle.text === 'Critical'
                  ? ShieldAlert
                  : signalStyle.text === 'Medium'
                    ? CircleAlert
                    : CheckCircle2
              const signalIconClass =
                signalStyle.text === 'Critical'
                  ? 'text-red-600'
                  : signalStyle.text === 'Medium'
                    ? 'text-amber-600'
                    : 'text-emerald-600'

              return (
                <li key={signal.id} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                  <SignalIcon className={`mt-0.5 ${signalIconClass}`} size={16} />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{signal.source_name}: {signal.source_claim}</p>
                    <p className="text-xs text-slate-500">Severity: {signalStyle.text}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">B. Trust Scores</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="pb-2">Data Source</th>
                  <th className="pb-2">What they claim</th>
                  <th className="pb-2">Trust Score</th>
                  <th className="pb-2">Verdict</th>
                </tr>
              </thead>
              <tbody>
                {trustScores.map((row) => (
                  <tr key={row.id} className="border-t border-slate-200">
                    <td className="py-3 pr-2 font-medium text-slate-800">{row.source_name}</td>
                    <td className="py-3 pr-2 text-slate-600">{row.source_claim}</td>
                    <td className="py-3 pr-2 text-slate-700">{row.trust_score}%</td>
                    <td className="py-3 pr-2">
                      {row.trust_score >= 70 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} />
                          Trusted
                        </span>
                      ) : row.trust_score < 50 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                          <AlertTriangle size={14} />
                          Unreliable
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                          <CircleAlert size={14} />
                          Uncertain
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">C. Downstream Consequences</h2>
          <ul className="mt-4 space-y-2">
            {consequences.map((item) => (
              <li key={item.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm">
                <span className="text-slate-700">{item.description}</span>
                <span className="font-semibold text-slate-900">{formatCurrency(item.estimated_cost_inr)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-right text-sm font-semibold text-red-700">Money at Risk: {formatCurrency(totalConsequence)}</p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-semibold text-slate-900">D. Resolution Plan</h2>

          <div className="mt-4 flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  activeTab === tab ? 'bg-[#0a1b37] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 p-4">
            <p className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
              <AlertOctagon size={13} />
              Do in next {currentPlan?.urgency_hours || '-'} hours
            </p>

            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-700">
              {(currentPlan?.action_steps ?? []).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle size={14} />
                Send Action via WhatsApp
              </button>
              <button
                type="button"
                onClick={() => setShowDraft(true)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-900"
              >
                <FileText size={14} />
                View Draft Document
              </button>
            </div>
          </div>
        </article>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-semibold text-slate-900">E. Resolution Timeline</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {timeline.map((entry, index) => (
            <div key={entry.hour_range} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className={`text-xs font-semibold ${style.text === 'Critical' ? 'text-red-700' : 'text-slate-700'}`}>{entry.hour_range}</p>
              <p className="mt-1 text-sm text-slate-700">{entry.action}</p>
              {index < timeline.length - 1 ? <span className="mt-2 inline-block text-xs text-slate-400">Next stage</span> : null}
            </div>
          ))}
        </div>
      </section>

      {showDraft ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-slate-900">Draft Message</h3>
              <button type="button" onClick={() => setShowDraft(false)} className="rounded-md p-1 text-slate-500 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm text-slate-700">{currentPlan?.draft_document_text || 'No draft available.'}</pre>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default ExceptionDetailPage
