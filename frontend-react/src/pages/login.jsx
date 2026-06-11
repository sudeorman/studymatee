import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail]             = useState('')
  const [password, setPassword]       = useState('')
  const [error, setError]             = useState('')
  const [loading, setLoading]         = useState(false)
  const [showForgot, setShowForgot]   = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotSent, setForgotSent]   = useState(false)

  async function handleLogin(e) {
  e.preventDefault()
  if (!email || !password) { setError('E-posta ve şifre gerekli'); return }
  setLoading(true); setError('')
  try {
    const res = await api.post('/auth/login', { email, password })
    login(res.token, res.user)
    navigate('/dashboard')
  } catch(err) {
    setError(err.message || 'E-posta veya şifre hatalı')
  }
  setLoading(false)
}

  return (
    <div style={{ minHeight:'100vh', fontFamily:"'Segoe UI', system-ui, sans-serif", background:'#fff', overflow:'hidden', position:'relative', display:'flex', alignItems:'center', justifyContent:'center' }}>

      {/* Balonlar */}
      <div style={{ position:'fixed', top:-130, left:-130, width:380, height:380, borderRadius:'50%', background:'radial-gradient(circle at 40% 40%,#c4b5fd,#ede9fe)', opacity:.7, pointerEvents:'none', zIndex:0 }} />
      <div style={{ position:'fixed', bottom:-140, right:-120, width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle at 60% 60%,#a78bfa,#ede9fe)', opacity:.5, pointerEvents:'none', zIndex:0 }} />
      <div style={{ position:'fixed', bottom:-100, left:-80, width:220, height:220, borderRadius:'50%', background:'radial-gradient(circle,#ddd6fe,#f5f3ff)', opacity:.5, pointerEvents:'none', zIndex:0 }} />
      <div style={{ position:'fixed', top:-80, right:'30%', width:180, height:180, borderRadius:'50%', background:'radial-gradient(circle,#ede9fe,#fff)', opacity:.6, pointerEvents:'none', zIndex:0 }} />

      {/* İçerik — max genişlik ile ortalı */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', width:'100%', maxWidth:1000, padding:'40px 24px', gap:48, position:'relative', zIndex:1 }}>

        {/* SOL */}
        <div style={{ display:'flex', flexDirection:'column', justifyContent:'center' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:44 }}>
            <div style={{ width:42, height:42, borderRadius:12, background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
              </svg>
            </div>
            <span style={{ fontSize:22, fontWeight:800, color:'#1e1b4b' }}>StudyMate</span>
          </div>

          <div style={{ fontSize:52, fontWeight:800, color:'#1e1b4b', lineHeight:1.1, marginBottom:18 }}>
            Akademik<br/>başarını<br/>
            <span style={{ color:'#6c63ff' }}>takip et</span>
          </div>
          <div style={{ fontSize:16, color:'#9ca3af', lineHeight:1.8, marginBottom:40 }}>
            Derslerini, görevlerini ve çalışma<br/>sürecini tek bir yerden yönet.
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {[
              { label:'Ders ve not takibi',        icon:<path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6z"/> },
              { label:'Görev & tarih yönetimi',    icon:<path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z"/> },
              { label:'Çalışma süresi & Pomodoro', icon:<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm.5 5H11v6l5.25 3.15.75-1.23-4.5-2.67z"/> },
            ].map((f,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ width:34, height:34, borderRadius:9, background:'#f5f3ff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#6c63ff">{f.icon}</svg>
                </div>
                <span style={{ fontSize:15, color:'#374151', fontWeight:500 }}>{f.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SAĞ */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
          <div style={{ background:'rgba(255,255,255,.85)', backdropFilter:'blur(20px)', WebkitBackdropFilter:'blur(20px)', borderRadius:24, padding:40, width:'100%', border:'1px solid rgba(196,181,253,.4)', boxShadow:'0 8px 40px rgba(108,99,255,.12)' }}>

            <div style={{ fontSize:24, fontWeight:800, color:'#1e1b4b', marginBottom:6 }}>Tekrar Hoş Geldin</div>
            <div style={{ fontSize:14, color:'#9ca3af', marginBottom:28 }}>Hesabına giriş yaparak devam et</div>

            {error && (
              <div style={{ background:'#fef2f2', color:'#ee5d50', border:'1px solid #fecaca', borderRadius:10, padding:'10px 14px', fontSize:13, marginBottom:18 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              <div style={{ marginBottom:16 }}>
                <label style={{ fontSize:13, fontWeight:600, color:'#374151', display:'block', marginBottom:7 }}>E-posta</label>
                <input type="email" placeholder="ornek@uni.edu.tr" value={email}
                  onChange={e => setEmail(e.target.value)}
                  style={{ padding:'13px 15px', border:'1.5px solid #ede9fe', borderRadius:11, fontSize:14, color:'#1e1b4b', outline:'none', background:'#fff', width:'100%', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='#6c63ff'}
                  onBlur={e => e.target.style.borderColor='#ede9fe'}
                />
              </div>
              <div style={{ marginBottom:8 }}>
                <label style={{ fontSize:13, fontWeight:600, color:'#374151', display:'block', marginBottom:7 }}>Şifre</label>
                <input type="password" placeholder="••••••••" value={password}
                  onChange={e => setPassword(e.target.value)}
                  style={{ padding:'13px 15px', border:'1.5px solid #ede9fe', borderRadius:11, fontSize:14, color:'#1e1b4b', outline:'none', background:'#fff', width:'100%', boxSizing:'border-box' }}
                  onFocus={e => e.target.style.borderColor='#6c63ff'}
                  onBlur={e => e.target.style.borderColor='#ede9fe'}
                />
              </div>
              <div style={{ textAlign:'right', marginBottom:24 }}>
                <span onClick={() => { setShowForgot(true); setForgotSent(false); setForgotEmail('') }}
                  style={{ fontSize:13, color:'#6c63ff', fontWeight:600, cursor:'pointer' }}>
                  Şifremi unuttum?
                </span>
              </div>
              <button type="submit" disabled={loading}
                style={{ width:'100%', padding:14, background:'#6c63ff', color:'#fff', border:'none', borderRadius:11, fontWeight:700, fontSize:15, cursor:'pointer', opacity:loading?0.7:1 }}>
                {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </button>
            </form>

            <div style={{ textAlign:'center', marginTop:22, fontSize:14, color:'#9ca3af' }}>
              Hesabın yok mu?{' '}
              <span onClick={() => navigate('/register')} style={{ color:'#6c63ff', fontWeight:600, cursor:'pointer' }}>Kayıt Ol</span>
            </div>
          </div>
        </div>
      </div>

      {/* ŞİFREMİ UNUTTUM MODAL */}
      {showForgot && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.45)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}
          onClick={() => setShowForgot(false)}>
          <div style={{ background:'#fff', borderRadius:20, padding:32, width:'min(400px,90vw)', boxShadow:'0 20px 60px rgba(0,0,0,.2)' }}
            onClick={e => e.stopPropagation()}>
            {!forgotSent ? (
              <>
                <div style={{ fontSize:20, fontWeight:800, color:'#1e1b4b', marginBottom:8, textAlign:'center' }}>Şifre Sıfırla</div>
                <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20, textAlign:'center', lineHeight:1.6 }}>E-posta adresini gir, sana şifre sıfırlama bağlantısı gönderelim.</div>
                <div style={{ marginBottom:16 }}>
                  <label style={{ fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 }}>E-posta</label>
                  <input type="email" placeholder="ornek@uni.edu.tr" value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)} autoFocus
                    style={{ padding:'11px 14px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' }}
                    onFocus={e => e.target.style.borderColor='#6c63ff'}
                    onBlur={e => e.target.style.borderColor='#ede9fe'}
                  />
                </div>
                <div style={{ display:'flex', gap:10 }}>
                  <button onClick={() => { if(forgotEmail) setForgotSent(true) }}
                    style={{ flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>Gönder</button>
                  <button onClick={() => setShowForgot(false)}
                    style={{ flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>İptal</button>
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize:40, textAlign:'center', marginBottom:12 }}>✉️</div>
                <div style={{ fontSize:20, fontWeight:800, color:'#1e1b4b', marginBottom:8, textAlign:'center' }}>E-posta Gönderildi!</div>
                <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20, textAlign:'center', lineHeight:1.6 }}>
                  <strong>{forgotEmail}</strong> adresine şifre sıfırlama bağlantısı gönderildi.
                </div>
                <button onClick={() => setShowForgot(false)}
                  style={{ width:'100%', padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>Tamam</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}