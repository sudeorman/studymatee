import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'

export default function Sidebar() {
  const { user, logout, updateUser } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()
  const [open, setOpen]               = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [tab, setTab]                 = useState('profile')
  const [name, setName]               = useState(user?.name || '')
  const [pwForm, setPwForm]           = useState({ current:'', next:'', confirm:'' })
  const [msg, setMsg]                 = useState({ text:'', ok:true })
  const [loading, setLoading]         = useState(false)

  useEffect(() => { setOpen(false) }, [location.pathname])

  const navItems = [
    { label:'Ana Panel',      path:'/dashboard' },
    { label:'Derslerim',      path:'/courses'   },
    { label:'Notlarım',       path:'/notes'     },
    { label:'Görevler',       path:'/tasks'     },
    { label:'Yapılacaklar',   path:'/todos'     },
    { label:'Çalışma Takibi', path:'/study'     },
    { label:'Analizler',      path:'/analytics' },
  ]

  async function saveName() {
    if (!name.trim()) { setMsg({ text:'İsim boş olamaz', ok:false }); return }
    setLoading(true)
    try {
      await api.put('/auth/me', { name: name.trim() })
      updateUser({ name: name.trim() })
      setMsg({ text:'İsim güncellendi!', ok:true })
    } catch(e) { setMsg({ text:e.message, ok:false }) }
    setLoading(false)
  }

  async function savePassword() {
    if (!pwForm.current || !pwForm.next) { setMsg({ text:'Tüm alanları doldur', ok:false }); return }
    if (pwForm.next !== pwForm.confirm)  { setMsg({ text:'Yeni şifreler eşleşmiyor', ok:false }); return }
    if (pwForm.next.length < 6)          { setMsg({ text:'Şifre en az 6 karakter olmalı', ok:false }); return }
    setLoading(true)
    try {
      await api.put('/auth/password', { currentPassword: pwForm.current, newPassword: pwForm.next })
      setPwForm({ current:'', next:'', confirm:'' })
      setMsg({ text:'Şifre güncellendi!', ok:true })
    } catch(e) { setMsg({ text:e.message, ok:false }) }
    setLoading(false)
  }

  function openSettings() {
    setShowSettings(true)
    setMsg({ text:'', ok:true })
    setName(user?.name || '')
    setTab('profile')
    setOpen(false)
  }

  const SidebarContent = () => (
    <div style={s.inner}>
      <div style={s.logoRow}>
        <div style={s.logoBox}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
            <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
          </svg>
        </div>
        <span style={s.logoText}>StudyMate</span>
        {open && (
          <button onClick={() => setOpen(false)}
            style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'#9ca3af', fontSize:22, lineHeight:1 }}>
            ×
          </button>
        )}
      </div>

      <div style={s.navLabel}>Ana Menü</div>
      {navItems.map(item => (
        <div key={item.path} onClick={() => navigate(item.path)}
          style={{ ...s.navItem, ...(location.pathname===item.path ? s.navActive : {}) }}>
          {item.label}
        </div>
      ))}

      <div style={s.userChip} onClick={openSettings}>
        <div style={s.avatar}>{user?.name?.[0]?.toUpperCase()}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={s.userName}>{user?.name}</div>
          <div style={s.userRole}>Öğrenci</div>
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="#9ca3af">
          <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
        </svg>
      </div>
    </div>
  )

  return (
    <>
      {/* Hamburger butonu - sadece mobilde görünür */}
      <button className="hamburger-btn" onClick={() => setOpen(v => !v)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="#1e1b4b">
          <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
        </svg>
      </button>

      {/* Desktop sidebar */}
      <div className="desktop-sidebar">
        <SidebarContent />
      </div>

      {/* Mobil overlay */}
      {open && (
        <div style={s.overlay} onClick={() => setOpen(false)}>
          <div style={s.mobileSidebar} onClick={e => e.stopPropagation()}>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* AYARLAR MODAL */}
      {showSettings && (
        <div style={s.modalOverlay} onClick={() => setShowSettings(false)}>
          <div style={s.modal} onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
              <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b' }}>Ayarlar</div>
              <button onClick={() => setShowSettings(false)} style={{ background:'none', border:'none', fontSize:20, color:'#9ca3af', cursor:'pointer' }}>×</button>
            </div>

            <div style={{ display:'flex', gap:0, background:'#f5f3ff', borderRadius:10, padding:4, marginBottom:20 }}>
              {['profile','password'].map(t => (
                <div key={t} onClick={() => { setTab(t); setMsg({text:'',ok:true}) }}
                  style={{ flex:1, textAlign:'center', padding:'7px', borderRadius:7, fontSize:13, fontWeight:600, cursor:'pointer', background:tab===t?'#fff':'transparent', color:tab===t?'#1e1b4b':'#9ca3af', boxShadow:tab===t?'0 1px 4px rgba(0,0,0,.08)':'none', transition:'all .2s' }}>
                  {t==='profile'?'Profil':'Şifre'}
                </div>
              ))}
            </div>

            {msg.text && (
              <div style={{ padding:'10px 14px', borderRadius:9, fontSize:13, marginBottom:16, background:msg.ok?'#e6faf3':'#fef2f2', color:msg.ok?'#01b574':'#ee5d50', border:`1px solid ${msg.ok?'#b2ead5':'#fecaca'}` }}>
                {msg.text}
              </div>
            )}

            {tab === 'profile' && (
              <div>
                <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:20 }}>
                  <div style={{ width:56, height:56, borderRadius:'50%', background:'linear-gradient(135deg,#6c63ff,#a78bfa)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, color:'#fff', flexShrink:0 }}>
                    {user?.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize:15, fontWeight:700, color:'#1e1b4b' }}>{user?.name}</div>
                    <div style={{ fontSize:12, color:'#9ca3af' }}>{user?.email}</div>
                  </div>
                </div>
                <div style={{ marginBottom:14 }}>
                  <label style={s.label}>İsim Soyisim</label>
                  <input style={s.inp} value={name} onChange={e=>setName(e.target.value)}
                    onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'}
                    onKeyDown={e=>e.key==='Enter'&&saveName()} />
                </div>
                <div style={{ display:'flex', gap:10 }}>
                  <button onClick={saveName} disabled={loading} style={{ flex:1, padding:11, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', opacity:loading?0.7:1 }}>
                    {loading?'Kaydediliyor...':'Kaydet'}
                  </button>
                  <button onClick={() => { logout(); navigate('/login') }}
                    style={{ padding:'11px 18px', background:'#fef2f2', color:'#ee5d50', border:'1px solid #fecaca', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>
                    Çıkış
                  </button>
                </div>
              </div>
            )}

            {tab === 'password' && (
              <div>
                {[
                  { key:'current', label:'Mevcut Şifre',      ph:'••••••••' },
                  { key:'next',    label:'Yeni Şifre',         ph:'En az 6 karakter' },
                  { key:'confirm', label:'Yeni Şifre Tekrar',  ph:'••••••••' },
                ].map(f => (
                  <div key={f.key} style={{ marginBottom:12 }}>
                    <label style={s.label}>{f.label}</label>
                    <input style={s.inp} type="password" placeholder={f.ph}
                      value={pwForm[f.key]} onChange={e=>setPwForm(p=>({...p,[f.key]:e.target.value}))}
                      onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
                  </div>
                ))}
                <button onClick={savePassword} disabled={loading}
                  style={{ width:'100%', padding:11, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', marginTop:8, opacity:loading?0.7:1 }}>
                  {loading?'Güncelleniyor...':'Şifreyi Güncelle'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

const s = {
  inner: { padding:'20px 12px', display:'flex', flexDirection:'column', gap:2, height:'100%' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', zIndex:400, display:'flex' },
  mobileSidebar: { width:240, background:'#fff', height:'100%', overflowY:'auto' },
  logoRow: { display:'flex', alignItems:'center', gap:8, marginBottom:20, padding:'0 4px' },
  logoBox: { width:32, height:32, borderRadius:10, background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  logoText: { fontSize:15, fontWeight:800, color:'#1e1b4b' },
  navLabel: { fontSize:9, fontWeight:700, color:'#c4b5fd', letterSpacing:'.08em', textTransform:'uppercase', padding:'0 8px', marginBottom:4, marginTop:4 },
  navItem: { padding:'8px 12px', fontSize:13, color:'#9ca3af', borderRadius:8, cursor:'pointer', transition:'all .15s' },
  navActive: { background:'#6c63ff', color:'#fff', fontWeight:600 },
  userChip: { marginTop:'auto', background:'#f5f3ff', borderRadius:10, padding:'8px 10px', display:'flex', alignItems:'center', gap:8, cursor:'pointer' },
  avatar: { width:30, height:30, borderRadius:'50%', background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, color:'#fff', flexShrink:0 },
  userName: { fontSize:12, fontWeight:600, color:'#1e1b4b', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' },
  userRole: { fontSize:10, color:'#9ca3af' },
  modalOverlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:20, padding:28, width:'min(400px, 90vw)', boxShadow:'0 20px 60px rgba(0,0,0,.15)' },
  label: { fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 },
  inp: { padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
}