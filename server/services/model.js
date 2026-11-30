// Talks to the FastAPI model service (model-service/). Only this server calls it; browsers never do.
const BASE = (process.env.MODEL_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export class ModelError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
    this.expose = true // safe to show to the user
  }
}

export async function modelCall(path, body) {
  let res
  try {
    res = await fetch(BASE + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Service-Key': process.env.NURA_SERVICE_KEY || '' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new ModelError(503, 'The quiz service is not available right now. Please try again shortly.')
  }
  const data = await res.json().catch(() => ({}))
  if (res.ok) return data
  if (res.status === 401) console.error('Model service rejected NURA_SERVICE_KEY: the two .env files must match.')
  if (res.status >= 400 && res.status < 500 && res.status !== 401) throw new ModelError(400, 'Those answers could not be scored.')
  throw new ModelError(502, 'The quiz service returned an error.')
}

let segmentCache = null
export async function getSegments() {
  if (!segmentCache) {
    const c = await modelCall('/api/config')
    segmentCache = c.segments.map(({ id, name, description }) => ({ id, name, description }))
  }
  return segmentCache
}
