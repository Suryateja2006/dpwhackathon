export function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function getSeverityStyles(severity) {
  if (severity === 'critical') {
    return {
      text: 'Critical',
      badge: 'bg-red-100 text-red-700 border-red-200',
      dot: 'bg-red-500',
      row: 'bg-red-50/60',
    }
  }

  if (severity === 'medium') {
    return {
      text: 'Medium',
      badge: 'bg-amber-100 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      row: 'bg-amber-50/70',
    }
  }

  return {
    text: 'Low',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    row: 'bg-emerald-50/70',
  }
}
