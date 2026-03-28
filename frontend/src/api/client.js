const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

async function apiGet(path) {
  const response = await fetch(`${API_BASE_URL}${path}`)
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
  return response.json()
}

async function apiPost(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`)
  }
  return response.json()
}

export function getDashboardSummary() {
  return apiGet('/dashboard/summary')
}

export function getShipments() {
  return apiGet('/shipments')
}

export function getExceptions() {
  return apiGet('/exceptions')
}

export function getExceptionById(exceptionId) {
  return apiGet(`/exceptions/${exceptionId}`)
}

export function detectException(payload) {
  return apiPost('/exceptions/detect', payload)
}

export function resolveException(exceptionId) {
  return apiPost(`/exceptions/${exceptionId}/resolve`, {})
}
