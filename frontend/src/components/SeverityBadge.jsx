import { AlertTriangle } from 'lucide-react'
import { getSeverityStyles } from '../utils/formatters'

function SeverityBadge({ severity }) {
  const style = getSeverityStyles(severity)

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badge}`}>
      <AlertTriangle size={12} />
      {style.text}
    </span>
  )
}

export default SeverityBadge
