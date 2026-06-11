import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { api } from '../api/client'

export default function Topbar({ title, sub }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch]       = useState('')
  const [showNotif, setShowNotif] = useState(false)
  const [notifs, setNotifs]       = useState([])

  useEffect(() => {
    loadNotifs()
  }, [])

  async function loadNotifs() {
    try {
      const [exams, todos] = await Promise.all([
        api.get('/exams'),
        api.get('/todos'),
      ])

      const newNotifs = []
      const now = new Date()

      // Acil sınavlar (7 gün içinde)
      exams.forEach(e => {
        if (!e.examDate) return
        const days = Math.ceil((new Date(e.examDate) - now) / 86400000)
        if (days >= 0 && days <= 7) {
          newNotifs.push({
            id: `exam_${e._id}`,
            text: days === 0
              ? `Bugün sınav var: ${e.title}`
              : days === 1
              ? `Yarın sınav var: ${e.title}`
              : `${days} gün sonra sınav: ${e.title}`,
            sub: e.course?.name || '',
            urgent: days <= 1,
            read: false,
            time: days === 0 ? 'Bugün' : days === 1 ? 'Yarın' : `${days} gün sonra`,
          })
        }
      })

      // Tamamlanmamış acil todolar
      todos.forEach(t => {
        if (!t.done && t.priority === 'high') {
          newNotifs.push({
            id: `todo_${t._id}`,
            text: `Yüksek öncelikli görev: ${t.text}`,
            sub: 'Yapılacaklar',
            urgent: true,
            read: false,
            time: 'Bekliyor',
          })
        }
      })

      // Önceki okundu durumlarını localStorage'dan al
      const readIds = JSON.parse(localStorage.getItem('sm_read_notifs') || '[]')
      const finalNotifs = newNotifs.map(n => ({
        ...n,
        read: readIds.includes(n.id)
      }))

      setNotifs(finalNotifs)
    } catch(e) { console.error(e) }
  }

  function markAllRead() {
    const updated = notifs.map(n => ({ ...n, read: true }))
    setNotifs(updated)
    localStorage.setItem('sm_read_notifs', JSON.stringify(updated.map(n => n.id)))
  }

  function markRead(id) {
    const updated = notifs.map(n => n.id === id ? { ...n, read: true } : n)
    setNotifs(updated)
    localStorage.setItem('sm_read_notifs', JSON.stringify(updated.filter(n => n.read).map(n => n.id)))
  }

  function handleSearch(e) {
  if (e.key !== 'Enter' || !search.trim()) return
  const q = search.trim().toLowerCase()

  if (['gano', 'analiz', 'istatistik', 'grafik', 'performans'].some(k => q.includes(k))) {
    navigate('/analytics')
  } else if (['pomodoro', 'çalışma', 'calisma', 'odak', 'mola'].some(k => q.includes(k))) {
    navigate('/study')
  } else if (['görev', 'gorev', 'sınav', 'sinav', 'vize', 'final', 'quiz', 'ödev', 'odev'].some(k => q.includes(k))) {
    navigate('/tasks')
  } else if (['not', 'pdf', 'video', 'youtube', 'kaynak'].some(k => q.includes(k))) {
    navigate('/notes')
  } else if (['yapılacak', 'yapilacak', 'todo', 'liste'].some(k => q.includes(k))) {
    navigate('/todos')
  } else if (['dashboard', 'ana panel', 'panel', 'anasayfa'].some(k => q.includes(k))) {
    navigate('/dashboard')
  } else {
    navigate(`/courses?q=${encodeURIComponent(search.trim())}`)
  }
  setSearch('')
  setShowNotif(false)
}

  const unread = notifs.filter(n => !n.read).length

  return (
    <div style={s.topbar}>
      <div>
        <div style={s.title}>{title}</div>
        {sub && <div style={s.sub}>{sub}</div>}
      </div>

      <div style={s.right}>
        {/* Arama */}
        <div style={s.searchBox}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#9ca3af">
            <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
          </svg>
          <input
            style={s.searchInput}
            placeholder="Ders ara... (Enter)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={handleSearch}
          />
        </div>

        {/* Bildirim */}
        <div style={{ position:'relative' }}>
          <button style={s.iconBtn} onClick={() => setShowNotif(v => !v)}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="#9ca3af">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
            </svg>
            {unread > 0 && (
              <div style={s.badge}>{unread > 9 ? '9+' : unread}</div>
            )}
          </button>

          {showNotif && (
            <>
              {/* Overlay */}
              <div style={{ position:'fixed', inset:0, zIndex:99 }} onClick={() => setShowNotif(false)} />

              {/* Dropdown */}
              <div style={s.dropdown}>
                <div style={s.dropHead}>
                  <span style={{ fontSize:14, fontWeight:700, color:'#1e1b4b' }}>Bildirimler</span>
                  {unread > 0 && (
                    <button onClick={markAllRead}
                      style={{ background:'none', border:'none', fontSize:12, color:'#6c63ff', fontWeight:600, cursor:'pointer' }}>
                      Tümünü okundu işaretle
                    </button>
                  )}
                </div>

                <div style={{ maxHeight:340, overflowY:'auto' }}>
                  {notifs.length === 0 ? (
                    <div style={{ padding:'24px', textAlign:'center', fontSize:13, color:'#9ca3af' }}>
                      Bildirim yok
                    </div>
                  ) : (
                    notifs.map(n => (
                      <div key={n.id} onClick={() => markRead(n.id)}
                        style={{ padding:'12px 16px', borderBottom:'0.5px solid #f9f7ff', display:'flex', alignItems:'flex-start', gap:10, cursor:'pointer', background: n.read ? '#fff' : '#fafbff' }}>
                        {/* Renk dot */}
                        <div style={{ width:8, height:8, borderRadius:'50%', background: n.urgent ? '#ee5d50' : '#6c63ff', flexShrink:0, marginTop:4 }} />
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, color:'#1e1b4b', fontWeight: n.read ? 400 : 600, lineHeight:1.4 }}>{n.text}</div>
                          {n.sub && <div style={{ fontSize:11, color:'#9ca3af', marginTop:2 }}>{n.sub}</div>}
                          <div style={{ fontSize:11, color: n.urgent ? '#ee5d50' : '#9ca3af', marginTop:3, fontWeight:600 }}>{n.time}</div>
                        </div>
                        {!n.read && <div style={{ width:7, height:7, borderRadius:'50%', background:'#6c63ff', flexShrink:0, marginTop:4 }} />}
                      </div>
                    ))
                  )}
                </div>

                {notifs.length > 0 && (
                  <div style={{ padding:'10px 16px', borderTop:'0.5px solid #f0eeff', textAlign:'center' }}>
                    <span onClick={() => { setShowNotif(false); navigate('/tasks') }}
                      style={{ fontSize:12, color:'#6c63ff', fontWeight:600, cursor:'pointer' }}>
                      Görevleri Gör →
                    </span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Çıkış */}
        <button style={s.iconBtn} onClick={() => { logout(); navigate('/login') }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="#9ca3af">
            <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
          </svg>
        </button>
      </div>
    </div>
  )
}

export function addNotification(text) {
  const notifs = JSON.parse(localStorage.getItem('sm_notifs') || '[]')
  notifs.unshift({ text, time: new Date().toLocaleTimeString('tr-TR', { hour:'2-digit', minute:'2-digit' }), read: false, createdAt: new Date().toISOString() })
  if (notifs.length > 20) notifs.pop()
  localStorage.setItem('sm_notifs', JSON.stringify(notifs))
}

const s = {
  topbar: { background:'#fff', borderBottom:'0.5px solid #ede9fe', padding:'12px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', position:'relative', zIndex:100 },
  title: { fontSize:20, fontWeight:800, color:'#1e1b4b' },
  sub: { fontSize:12, color:'#9ca3af', marginTop:2 },
  right: { display:'flex', alignItems:'center', gap:10 },
  searchBox: { display:'flex', alignItems:'center', gap:7, background:'#f5f3ff', borderRadius:20, padding:'7px 14px', border:'0.5px solid #ede9fe' },
  searchInput: { border:'none', outline:'none', background:'transparent', fontSize:13, color:'#1e1b4b', width:160 },
  iconBtn: { position:'relative', width:36, height:36, background:'#f5f3ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:'0.5px solid #ede9fe', cursor:'pointer' },
  badge: { position:'absolute', top:2, right:2, width:16, height:16, borderRadius:'50%', background:'#ee5d50', border:'2px solid #fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, fontWeight:700, color:'#fff' },
  dropdown: { position:'absolute', top:'calc(100% + 8px)', right:0, width:320, background:'#fff', borderRadius:14, boxShadow:'0 8px 32px rgba(0,0,0,.12)', border:'0.5px solid #ede9fe', zIndex:1000 },
  dropHead: { padding:'14px 16px', borderBottom:'0.5px solid #f0eeff', display:'flex', alignItems:'center', justifyContent:'space-between' },
}