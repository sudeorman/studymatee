const BASE = window.location.hostname === 'localhost'
  ? `http://localhost:5005/api`
  : `https://studymatee-2ae3.onrender.com/api`
export const Auth = {
  token: () => localStorage.getItem('sm_token'),
  user: () => JSON.parse(localStorage.getItem('sm_user') || 'null'),
  save: (token, user) => {
    localStorage.setItem('sm_token', token)
    localStorage.setItem('sm_user', JSON.stringify(user))
  },
  clear: () => {
    localStorage.removeItem('sm_token')
    localStorage.removeItem('sm_user')
  },
  isLoggedIn: () => !!localStorage.getItem('sm_token'),
}

async function req(path, opts = {}) {
  const token = Auth.token()
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, { ...opts, headers })
  const data = await res.json().catch(() => ({}))
  if (res.status === 401) { Auth.clear(); window.location.href = '/login'; return null }
  if (!res.ok) throw new Error(data.message || 'Bir hata oluştu')
  return data
}

export const api = {
  get: p => req(p),
  post: (p, b) => req(p, { method: 'POST', body: JSON.stringify(b) }),
  put: (p, b) => req(p, { method: 'PUT', body: JSON.stringify(b) }),
  delete: p => req(p, { method: 'DELETE' }),
}