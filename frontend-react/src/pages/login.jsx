import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!email || !password) { setError('E-posta ve şifre zorunludur.'); return }
    setLoading(true)
    try {
      const data = await api.post('/login', { email, password })
      login(data.token, data.user)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={s.root}>
      <div style={s.bg} />
      <div style={s.layout}>

        <div style={s.left}>
          <div style={s.logoRow}>
            <div style={s.logoBox}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
              </svg>
            </div>
            <span style={s.logoText}>StudyMate</span>
          </div>

          <div style={s.hero}>
            <h1 style={s.title}>
              Akademik<br />
              başarını{' '}
              <em style={s.em}>takip et</em>
            </h1>
            <p style={s.desc}>
              Derslerini, görevlerini ve çalışma süreni tek bir yerde yönet.
              Akademik hedeflerine daha hızlı ulaş.
            </p>
          </div>

          <div style={s.feats}>
            {[
              { icon: '📋', text: 'Ders ve not takibi' },
              { icon: '📅', text: 'Görev & tarih yönetimi' },
              { icon: '⏱️', text: 'Çalışma süresi & odak modu' },
            ].map(f => (
              <div key={f.text} style={s.featRow}>
                <div style={s.featIcon}>{f.icon}</div>
                <span style={s.featText}>{f.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={s.card}>
          <h2 style={s.cardTitle}>Tekrar Hoş Geldin</h2>
          <p style={s.cardSub}>Hesabına giriş yaparak devam et</p>

          {error && <div style={s.err}>{error}</div>}

          <form onSubmit={handleSubmit} style={s.form}>
            <div style={s.field}>
              <label style={s.label}>E-posta</label>
              <input
                style={s.input}
                type="email"
                placeholder="ornek@uni.edu.tr"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onFocus={e => e.target.style.borderColor = '#6c63ff'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>

            <div style={s.field}>
              <label style={s.label}>Şifre</label>
              <div style={{ position: 'relative' }}>
                <input
                  style={s.input}
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  onFocus={e => e.target.style.borderColor = '#6c63ff'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
                
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ ...s.btn, opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>

          <div style={s.divider}>
            <hr style={s.hr} />
            <span style={s.divTxt}>veya</span>
            <hr style={s.hr} />
          </div>

          <p style={s.bottom}>
            Hesabın yok mu?{' '}
            <Link to="/register" style={s.link}>Kayıt Ol</Link>
          </p>
        </div>

      </div>
    </div>
  )
}

const s = {
  root: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Segoe UI', system-ui, sans-serif", position: 'relative', overflow: 'hidden' },
  bg: { position: 'fixed', inset: 0, background: 'linear-gradient(135deg, #ddd6fe 0%, #ede9fe 30%, #e0e7ff 60%, #c7d2fe 100%)', zIndex: 0 },
  layout: { position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '64px', padding: '40px 24px', maxWidth: '1000px', width: '100%', margin: '0 auto' },
  left: { flex: 1, display: 'flex', flexDirection: 'column', gap: '28px' },
  logoRow: { display: 'flex', alignItems: 'center', gap: '10px' },
  logoBox: { width: '40px', height: '40px', borderRadius: '12px', background: '#6c63ff', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '18px', fontWeight: '700', color: '#1e1b4b', letterSpacing: '-.3px' },
  hero: { display: 'flex', flexDirection: 'column', gap: '12px' },
  tag: { fontSize: '12px', color: '#7c3aed', fontFamily: "'Courier New', monospace", fontWeight: '600' },
  title: { fontSize: '42px', fontWeight: '800', color: '#1e1b4b', lineHeight: 1.15, margin: 0, letterSpacing: '-1px' },
  em: { fontStyle: 'italic', color: '#6c63ff' },
  desc: { fontSize: '14px', color: '#6b7280', lineHeight: 1.7, maxWidth: '340px', margin: 0 },
  feats: { display: 'flex', flexDirection: 'column', gap: '12px' },
  featRow: { display: 'flex', alignItems: 'center', gap: '12px' },
  featIcon: { width: '34px', height: '34px', borderRadius: '10px', background: 'rgba(108,99,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', flexShrink: 0 },
  featText: { fontSize: '14px', color: '#374151', fontWeight: '500' },
  card: { width: '380px', flexShrink: 0, background: '#fff', borderRadius: '20px', padding: '36px 32px', boxShadow: '0 20px 60px rgba(108,99,255,0.12)' },
  cardTitle: { fontSize: '24px', fontWeight: '800', color: '#1e1b4b', margin: '0 0 4px', letterSpacing: '-.5px' },
  cardSub: { fontSize: '13px', color: '#9ca3af', margin: '0 0 24px' },
  err: { background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', color: '#dc2626', marginBottom: '16px' },
  form: { display: 'flex', flexDirection: 'column', gap: '16px' },
  field: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#374151' },
  input: { padding: '11px 14px', border: '1.5px solid #e5e7eb', borderRadius: '10px', fontSize: '14px', color: '#1f2937', outline: 'none', width: '100%', boxSizing: 'border-box', background: '#fafafa' },
  eye: { position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: 0 },
  btn: { padding: '13px', background: '#6c63ff', color: '#fff', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', marginTop: '4px', width: '100%' },
  divider: { display: 'flex', alignItems: 'center', gap: '12px', margin: '20px 0' },
  hr: { flex: 1, border: 'none', borderTop: '1px solid #f3f4f6', margin: 0 },
  divTxt: { fontSize: '12px', color: '#d1d5db' },
  bottom: { textAlign: 'center', fontSize: '14px', color: '#9ca3af', margin: 0 },
  link: { color: '#6c63ff', fontWeight: '700', textDecoration: 'none' },
}