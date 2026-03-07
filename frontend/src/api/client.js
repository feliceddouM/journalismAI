const BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options)
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || res.statusText)
  }
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  // Posts
  getPosts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''))
    ).toString()
    return request(`/posts${qs ? '?' + qs : ''}`)
  },
  getPost: (id) => request(`/posts/${id}`),
  createPost: (data) => request('/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),
  updatePost: (id, data) => request(`/posts/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),
  deletePost: (id) => request(`/posts/${id}`, { method: 'DELETE' }),

  // Upload
  uploadCSVs: (files) => {
    const form = new FormData()
    for (const file of files) form.append('files', file)
    return request('/upload/csv', { method: 'POST', body: form })
  },

  // Stats
  getSummary: () => request('/stats/summary'),
  getTopPosts: (metric = 'impressions', limit = 10) =>
    request(`/stats/top-posts?metric=${metric}&limit=${limit}`),
  getTimeline: () => request('/stats/timeline'),
}
