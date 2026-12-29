export async function api(path, options = {}) {
  const headers = { 'X-Requested-With': 'cybershield', ...(options.json && { 'Content-Type': 'application/json' }) }
  let response
  try {
    response = await fetch(path, { ...options, headers, body: options.json ? JSON.stringify(options.json) : options.body })
  } catch {
    throw new Error('Cannot reach the backend. Is the server window still running?')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}))
    throw new Error(typeof problem.detail === 'string' ? problem.detail : `Request failed (${response.status})`)
  }
  return response.json()
}
