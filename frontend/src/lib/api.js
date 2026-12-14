// Thin client for the ParaSight AI REST API (docs/API.md). All errors become readable messages (FR-14).
const BASE = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status }
}

async function request(path, options = {}) {
  let res
  try {
    res = await fetch(BASE + path, options)
  } catch {
    throw new ApiError('Cannot reach the ParaSight server. Check your network connection and that the backend is running, then retry.', 0)
  }
  if (!res.ok) {
    let detail = `Server error (${res.status}).`
    try {
      const body = await res.json()
      if (typeof body.detail === 'string') detail = body.detail
      else if (Array.isArray(body.detail)) detail = body.detail.map(d => d.msg).join('; ')
    } catch { /* non-JSON error */ }
    throw new ApiError(detail, res.status)
  }
  if (res.status === 204) return null
  return res.json()
}

export const url = (path) => BASE + path

export const api = {
  health: () => request('/api/v1/health'),
  model: () => request('/api/v1/models/current'),
  stats: () => request('/api/v1/stats'),
  list: ({ status, limit = 50, offset = 0 } = {}) =>
    request(`/api/v1/predictions?limit=${limit}&offset=${offset}${status ? `&status=${status}` : ''}`),
  get: (id) => request(`/api/v1/predictions/${encodeURIComponent(id)}`),
  analyse: ({ file, filename, roi, uploaderName, source = 'upload' }) => {
    const fd = new FormData()
    fd.append('file', file, filename || file.name || 'image.png')
    if (roi) {
      fd.append('roi_x', roi.x); fd.append('roi_y', roi.y)
      fd.append('roi_width', roi.width); fd.append('roi_height', roi.height)
    }
    if (uploaderName) fd.append('uploader_name', uploaderName)
    fd.append('source', source)
    return request('/api/v1/predictions', { method: 'POST', body: fd })
  },
  review: (id, body, token) => request(`/api/v1/predictions/${encodeURIComponent(id)}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Reviewer-Token': token } : {}) },
    body: JSON.stringify(body),
  }),
  remove: (id, token) => request(`/api/v1/predictions/${encodeURIComponent(id)}`, {
    method: 'DELETE', headers: token ? { 'X-Reviewer-Token': token } : {},
  }),
}
