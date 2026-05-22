import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', password2: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!form.name || !form.email || !form.password) { setError('Tüm alanlar zorunludur.'); return }
    if (form.password !== form.password2) { setError('Şifreler eşleşmiyor.'); return }
    if (form.password.length < 6) { setError('Şifre en az 6 karakter olmalı.'); return }
    setLoading(true)
    try {
      const data = await api.post('/register', { name: form.name, email: form.email, password: form.password })
      login(data.token, data.user)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const inp = { padding: '11px 14px', border: '1.5px solid #e5e7eb', borderRadius: '10px', fontSize: '14px', color: '#1f2937', outline: 'none', width: '100%', boxSizing: 'border-box', background: '#fafafa' }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Segoe UI', system-ui, sans-serif", position: 'relative' }}>
      <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(135deg, #ddd6fe 0%, #ede9fe 30%, #e0e7ff 60%, #c7d2fe 100%)', zIndex: 0 }} />

      <div style={{ position: 'relative', zIndex: 1, width: '400px', background: '#fff', borderRadius: '20px', padding: '40px 36px', boxShadow: '0 20px 60px rgba(108,99,255,0.12)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '28px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#6c63ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
            </svg>
          </div>
          <span style={{ fontSize: '17px', fontWeight: '700', color: '#1e1b4b' }}>StudyMate</span>
        </div>

        <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#1e1b4b', margin: '0 0 4px', letterSpacing: '-.5px' }}>Hesap Oluştur</h2>
        <p style={{ fontSize: '13px', color: '#9ca3af', margin: '0 0 24px' }}>Hemen başla, ücretsiz</p>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', color: '#dc2626', marginBottom: '16px' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[
            { key: 'name', label: 'Ad Soyad', type: 'text', ph: 'Adın Soyadın' },
            { key: 'email', label: 'E-posta', type: 'email', ph: 'ornek@uni.edu.tr' },
            { key: 'password', label: 'Şifre', type: 'password', ph: 'En az 6 karakter' },
            { key: 'password2', label: 'Şifre Tekrar', type: 'password', ph: '••••••••' },
          ].map(f => (
            <div key={f.key}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#374151', display: 'block', marginBottom: '6px' }}>{f.label}</label>
              <input
                style={inp}
                type={f.type}
                placeholder={f.ph}
                value={form[f.key]}
                onChange={set(f.key)}
                onFocus={e => e.target.style.borderColor = '#6c63ff'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>
          ))}
          <button type="submit" disabled={loading} style={{ padding: '13px', background: '#6c63ff', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? .7 : 1, marginTop: '4px', width: '100%' }}>
            {loading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: '14px', color: '#9ca3af', margin: '20px 0 0' }}>
          Zaten hesabın var mı?{' '}
          <Link to="/login" style={{ color: '#6c63ff', fontWeight: '700', textDecoration: 'none' }}>Giriş Yap</Link>
        </p>
      </div>
    </div>
  )
}