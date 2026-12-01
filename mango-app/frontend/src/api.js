import { API_URL } from './config'

async function readError(res) {
  try {
    const body = await res.json()
    if (typeof body.detail === 'string') return body.detail
    if (Array.isArray(body.detail)) return body.detail.map((d) => d.msg).join(', ')
  } catch {
    /* ignore */
  }
  return `Server error (${res.status})`
}

export async function predictImage(file, signal) {
  const form = new FormData()
  form.append('file', file)

  let res
  try {
    res = await fetch(`${API_URL}/predict`, { method: 'POST', body: form, signal })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new Error(`Cannot reach the server at ${API_URL}. Is the backend running?`)
  }
  if (!res.ok) throw new Error(await readError(res))
  return res.json()
}

export async function checkHealth(signal) {
  try {
    const res = await fetch(`${API_URL}/health`, { signal })
    if (!res.ok) return 'offline'
    const data = await res.json()
    return data.status === 'ok' ? 'online' : 'loading'
  } catch {
    return 'offline'
  }
}
