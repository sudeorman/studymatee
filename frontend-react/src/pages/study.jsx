import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const MODES = [
  { key:'work',  label:'Çalışma', mins:25 },
  { key:'short', label:'Kısa Mola', mins:5  },
  { key:'long',  label:'Uzun Mola', mins:15 },
]

export default function Study() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode]         = useState(0)
  const [rem, setRem]           = useState(25*60)
  const [running, setRunning]   = useState(false)
  const [pomCount, setPomCount] = useState(0)
  const [courses, setCourses]   = useState([])
  const [sessions, setSessions] = useState([])
  const [selCourse, setSelCourse] = useState('')
  const [showSave, setShowSave] = useState(false)
  const [elapsed, setElapsed]   = useState(0)
  const [weeklyData, setWeeklyData] = useState([])

  // Manuel ekle
  const [manCourse, setManCourse] = useState('')
  const [manMins, setManMins]     = useState(60)
  const [manTopic, setManTopic]   = useState('')
  const [manLoading, setManLoading] = useState(false)

  const ivRef = useRef(null)
  const elRef = useRef(null)

  useEffect(() => { loadAll() }, [])

  useEffect(() => {
    const total = MODES[mode].mins * 60
    setRem(total)
    setRunning(false)
    clearInterval(ivRef.current)
    clearInterval(elRef.current)
    setElapsed(0)
  }, [mode])

  useEffect(() => {
    if (running) {
      ivRef.current = setInterval(() => {
        setRem(r => {
          if (r <= 1) {
            clearInterval(ivRef.current)
            setRunning(false)
            if (MODES[mode].key === 'work') {
              setPomCount(p => p + 1)
              setShowSave(true)
            }
            return 0
          }
          return r - 1
        })
      }, 1000)
      elRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    } else {
      clearInterval(ivRef.current)
      clearInterval(elRef.current)
    }
    return () => { clearInterval(ivRef.current); clearInterval(elRef.current) }
  }, [running])

  async function loadAll() {
    try {
      const [c, s, w] = await Promise.all([
        api.get('/courses'),
        api.get('/study-sessions'),
        api.get('/study-sessions/weekly'),
      ])
      setCourses(c)
      setSessions(s)
      setWeeklyData(w)
    } catch(e) { console.error(e) }
  }

  async function saveSession(mins) {
    try {
      await api.post('/study-sessions', {
        course: selCourse || null,
        duration: mins,
        studyDate: new Date(),
        mode: 'pomodoro',
      })
      loadAll()
    } catch(e) { console.error(e) }
  }

  async function saveManual() {
    if (!manMins || manMins < 1) return
    setManLoading(true)
    try {
      await api.post('/study-sessions', {
        course: manCourse || null,
        duration: Number(manMins),
        topic: manTopic,
        studyDate: new Date(),
        mode: 'manual',
      })
      setManCourse(''); setManMins(60); setManTopic('')
      loadAll()
    } catch(e) { console.error(e) }
    setManLoading(false)
  }

  async function deleteSession(id) {
    try {
      await api.delete(`/study-sessions/${id}`)
      setSessions(s => s.filter(x => x._id !== id))
      loadAll()
    } catch(e) { console.error(e) }
  }

  const total    = MODES[mode].mins * 60
  const progress = ((total - rem) / total)
  const R        = 56
  const CIRC     = 2 * Math.PI * R
  const offset   = CIRC * (1 - progress)
  const pad      = n => String(n).padStart(2,'0')
  const timeStr  = `${pad(Math.floor(rem/60))}:${pad(rem%60)}`

  const todayMins = sessions.filter(s => {
    const d = new Date(s.studyDate); const t = new Date(); t.setHours(0,0,0,0)
    return d >= t
  }).reduce((a,s) => a+s.duration, 0)

  const weekMins = weeklyData.reduce((a,d) => a+d.mins, 0)

  const fmtMins = m => m >= 60 ? `${Math.floor(m/60)}s ${m%60 > 0 ? m%60+'dk' : ''}`.trim() : `${m}dk`

  const maxMins = Math.max(...(weeklyData.map(d=>d.mins)||[1]), 1)

  // Ders bazlı toplam
  const courseStats = courses.map(c => {
    const total = sessions.filter(s => s.course?._id === c._id || s.course === c._id).reduce((a,s)=>a+s.duration,0)
    return { ...c, totalMins: total }
  }).filter(c => c.totalMins > 0).sort((a,b) => b.totalMins - a.totalMins)

  const maxCourseMins = Math.max(...courseStats.map(c=>c.totalMins), 1)

  const fmtRelTime = d => {
    const date = new Date(d)
    const today = new Date(); today.setHours(0,0,0,0)
    const diff = Math.floor((today - new Date(date.setHours(0,0,0,0)))/86400000)
    if (diff === 0) return `Bugün ${new Date(d).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})}`
    if (diff === 1) return 'Dün'
    return `${diff} gün önce`
  }

  return (
    <div style={s.root}>

      {/* SIDEBAR */}
      <div style={s.sidebar}>
        <div style={s.logoRow}>
          <div style={s.logoBox}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
            </svg>
          </div>
          <span style={s.logoText}>StudyMate</span>
        </div>
        <div style={s.navLabel}>Ana Menü</div>
        {[
          { label:'Ana Panel', path:'/dashboard' },
          { label:'Derslerim', path:'/courses' },
          { label:'Notlarım', path:'/notes' },
          { label:'Görevler', path:'/tasks' },
          { label:'Yapılacaklar', path:'/todos' },
          { label:'Çalışma Takibi', path:'/study' },
          { label:'Analizler', path:'/analytics' },
        ].map(item => (
          <div key={item.path} style={{...s.navItem,...(item.path==='/study'?s.navActive:{})}} onClick={() => navigate(item.path)}>
            {item.label}
          </div>
        ))}
        <div style={s.userChip}>
          <div style={s.avatar}>{user?.name?.[0]?.toUpperCase()}</div>
          <div>
            <div style={s.userName}>{user?.name}</div>
            <div style={s.userRole}>Öğrenci</div>
          </div>
        </div>
      </div>

      {/* MAIN */}
      <div style={s.main}>
        <div style={s.topbar}>
          <div>
            <div style={s.pageTitle}>Çalışma Takibi</div>
            <div style={s.pageSub}>Odaklan, çalış, ilerle</div>
          </div>
          <div style={s.iconBtn} onClick={() => { logout(); navigate('/login') }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#9ca3af">
              <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
            </svg>
          </div>
        </div>

        <div style={s.content}>
          <div style={s.grid}>

            {/* SOL — Koyu Pomodoro */}
            <div style={s.pomCard}>
              {/* Mod seçici */}
              <div style={s.modeTabs}>
                {MODES.map((m,i) => (
                  <div
                    key={m.key}
                    onClick={() => { setMode(i); setRunning(false) }}
                    style={{
                      flex:1, textAlign:'center', padding:'6px 4px',
                      borderRadius:7, fontSize:11, fontWeight:700,
                      background: mode===i ? '#a78bfa' : 'transparent',
                      color: mode===i ? '#fff' : 'rgba(255,255,255,.4)',
                      cursor:'pointer', transition:'all .2s'
                    }}
                  >
                    {m.label}
                  </div>
                ))}
              </div>

              {/* Timer daire */}
              <div style={{ position:'relative', width:140, height:140, margin:'8px auto' }}>
                <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform:'rotate(-90deg)' }}>
                  <circle cx="70" cy="70" r={R*1.15} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="9"/>
                  <circle cx="70" cy="70" r={R*1.15} fill="none" stroke="#a78bfa" strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={2*Math.PI*R*1.15}
                    strokeDashoffset={2*Math.PI*R*1.15*(1-progress)}
                    style={{ transition:'stroke-dashoffset .5s linear' }}
                  />
                </svg>
                <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', textAlign:'center' }}>
                  <div style={{ fontSize:30, fontWeight:800, color:'#fff', lineHeight:1 }}>{timeStr}</div>
                  <div style={{ fontSize:10, color:'rgba(255,255,255,.4)', marginTop:4 }}>{MODES[mode].label}</div>
                </div>
              </div>

              {/* Ders seç */}
              <select
                value={selCourse}
                onChange={e => setSelCourse(e.target.value)}
                style={{ width:'100%', background:'rgba(255,255,255,.08)', border:'none', borderRadius:9, padding:'8px 10px', fontSize:12, color:'#fff', outline:'none', marginBottom:2 }}
              >
                <option value="" style={{ color:'#333' }}>Ders seç (isteğe bağlı)</option>
                {courses.map(c => <option key={c._id} value={c._id} style={{ color:'#333' }}>{c.name}</option>)}
              </select>

              {/* Butonlar */}
              <div style={{ display:'flex', gap:7, width:'100%' }}>
                <button
                  onClick={() => { setRem(MODES[mode].mins*60); setRunning(false); setElapsed(0) }}
                  style={{ background:'rgba(255,255,255,.08)', border:'none', borderRadius:9, padding:'9px 12px', fontSize:14, color:'rgba(255,255,255,.5)', cursor:'pointer' }}
                >↺</button>
                <button
                  onClick={() => setRunning(r => !r)}
                  style={{ flex:1, background:'#a78bfa', border:'none', borderRadius:9, padding:'9px', fontSize:13, fontWeight:700, color:'#fff', cursor:'pointer' }}
                >
                  {running ? '⏸ Duraklat' : '▶ Başlat'}
                </button>
              </div>

              {/* Pomodoro dots */}
              <div style={{ display:'flex', gap:5, justifyContent:'center', marginTop:6 }}>
                {[0,1,2,3].map(i => (
                  <div key={i} style={{ width:8, height:8, borderRadius:'50%', background: i < (pomCount%4) ? '#a78bfa' : 'rgba(255,255,255,.15)' }} />
                ))}
              </div>
              <div style={{ fontSize:9, color:'rgba(255,255,255,.3)', textAlign:'center', marginTop:3 }}>{pomCount} pomodoro tamamlandı</div>

              {/* Bugün + Bu hafta */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:7, marginTop:8, width:'100%' }}>
                <div style={{ background:'rgba(255,255,255,.06)', borderRadius:9, padding:'9px', textAlign:'center' }}>
                  <div style={{ fontSize:9, color:'rgba(255,255,255,.4)', marginBottom:3 }}>Bugün</div>
                  <div style={{ fontSize:15, fontWeight:800, color:'#fff' }}>{fmtMins(todayMins)}</div>
                </div>
                <div style={{ background:'rgba(255,255,255,.06)', borderRadius:9, padding:'9px', textAlign:'center' }}>
                  <div style={{ fontSize:9, color:'rgba(255,255,255,.4)', marginBottom:3 }}>Bu Hafta</div>
                  <div style={{ fontSize:15, fontWeight:800, color:'#fff' }}>{fmtMins(weekMins)}</div>
                </div>
              </div>
            </div>

            {/* ORTA — Ders dağılımı + Manuel ekle */}
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

              {/* Ders bazlı */}
              <div style={s.card}>
                <div style={s.cardTitle}>Ders Bazlı Çalışma</div>
                {courseStats.length === 0
                  ? <div style={{ fontSize:12, color:'#9ca3af', textAlign:'center', padding:'16px 0' }}>Henüz çalışma kaydı yok</div>
                  : courseStats.map(c => (
                    <div key={c._id} style={{ display:'flex', alignItems:'center', gap:8, marginBottom:9 }}>
                      <div style={{ width:6, height:6, borderRadius:'50%', background: c.color||'#6c63ff', flexShrink:0 }} />
                      <div style={{ fontSize:11, color:'#374151', width:90, flexShrink:0, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.name}</div>
                      <div style={{ flex:1, height:6, background:'#ede9fe', borderRadius:3, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${(c.totalMins/maxCourseMins)*100}%`, background: c.color||'#6c63ff', borderRadius:3, transition:'width .4s' }} />
                      </div>
                      <div style={{ fontSize:11, fontWeight:700, color: c.color||'#6c63ff', width:30, textAlign:'right', flexShrink:0 }}>{fmtMins(c.totalMins)}</div>
                    </div>
                  ))
                }
              </div>

              {/* Manuel ekle */}
              <div style={s.card}>
                <div style={s.cardTitle}>Manuel Ekle</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:8 }}>
                  <select
                    value={manCourse}
                    onChange={e => setManCourse(e.target.value)}
                    style={s.inp}
                  >
                    <option value="">Ders seç</option>
                    {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                  <input
                    style={s.inp}
                    type="number"
                    placeholder="Süre (dk)"
                    value={manMins}
                    onChange={e => setManMins(e.target.value)}
                    min="1"
                  />
                </div>
                <input
                  style={{ ...s.inp, marginBottom:8 }}
                  placeholder="Konu (isteğe bağlı)"
                  value={manTopic}
                  onChange={e => setManTopic(e.target.value)}
                />
                <button
                  onClick={saveManual}
                  disabled={manLoading}
                  style={{ width:'100%', padding:'9px', background:'#6c63ff', color:'#fff', border:'none', borderRadius:9, fontSize:13, fontWeight:700, cursor:'pointer', opacity: manLoading?.7:1 }}
                >
                  {manLoading ? 'Kaydediliyor...' : 'Kaydet'}
                </button>
              </div>

              {/* Haftalık bar chart */}
              <div style={s.card}>
                <div style={s.cardTitle}>Haftalık Çalışma</div>
                <div style={{ display:'flex', alignItems:'flex-end', gap:5, height:56, marginTop:10 }}>
                  {weeklyData.map((d,i) => {
                    const h = maxMins > 0 ? Math.max((d.mins/maxMins)*50, d.mins>0?4:0) : 0
                    const isToday = i === (new Date().getDay()===0?6:new Date().getDay()-1)
                    return (
                      <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3 }}>
                        <div style={{ width:'100%', height:h, background: isToday?'#6c63ff':'#ede9fe', borderRadius:'3px 3px 0 0', minHeight:2 }} />
                        <span style={{ fontSize:8, color: isToday?'#6c63ff':'#9ca3af', fontWeight: isToday?700:400 }}>{d.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>

            {/* SAĞ — Çalışma geçmişi */}
            <div style={s.card}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
                <div style={s.cardTitle}>Çalışma Geçmişi</div>
                <span style={{ fontSize:11, color:'#9ca3af' }}>{sessions.length} oturum</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:7, overflowY:'auto', maxHeight:480 }}>
                {sessions.length === 0
                  ? <div style={{ fontSize:12, color:'#9ca3af', textAlign:'center', padding:'24px 0' }}>Henüz çalışma kaydı yok</div>
                  : sessions.map(s => {
                    const courseName = courses.find(c => c._id === (s.course?._id||s.course))?.name || s.course?.name || 'Genel'
                    const courseColor = courses.find(c => c._id === (s.course?._id||s.course))?.color || '#6c63ff'
                    return (
                      <div key={s._id} style={{ display:'flex', alignItems:'center', gap:8, padding:'9px 10px', background:'#f5f3ff', borderRadius:10 }}>
                        <div style={{ width:6, height:6, borderRadius:'50%', background: courseColor, flexShrink:0 }} />
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontSize:11, fontWeight:600, color:'#1e1b4b', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                            {courseName}{s.topic ? ` — ${s.topic}` : ''}
                          </div>
                          <div style={{ fontSize:9, color:'#9ca3af', marginTop:1 }}>{fmtRelTime(s.studyDate)}</div>
                        </div>
                        <div style={{ fontSize:11, fontWeight:700, color: courseColor, flexShrink:0 }}>{s.duration}dk</div>
                        <button onClick={() => deleteSession(s._id)} style={{ background:'none', border:'none', color:'#e5e7eb', cursor:'pointer', fontSize:14, padding:0, lineHeight:1, flexShrink:0 }}>×</button>
                      </div>
                    )
                  })
                }
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* KAYDET MODAL */}
      {showSave && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4 }}>Pomodoro Tamamlandı!</div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:18 }}>25 dakika çalıştın. Kaydetmek ister misin?</div>
            <select
              value={selCourse}
              onChange={e => setSelCourse(e.target.value)}
              style={{ ...s.inp, marginBottom:16 }}
            >
              <option value="">Genel çalışma</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <div style={{ display:'flex', gap:10 }}>
              <button
                onClick={() => { saveSession(25); setShowSave(false) }}
                style={{ flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, cursor:'pointer' }}
              >Kaydet</button>
              <button
                onClick={() => setShowSave(false)}
                style={{ flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, cursor:'pointer' }}
              >Kaydetme</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

const s = {
  root: { display:'flex', minHeight:'100vh', fontFamily:"'Segoe UI', system-ui, sans-serif", background:'#f5f3ff' },
  sidebar: { width:200, background:'#fff', borderRight:'0.5px solid #ede9fe', padding:'20px 12px', display:'flex', flexDirection:'column', gap:2, flexShrink:0 },
  logoRow: { display:'flex', alignItems:'center', gap:8, marginBottom:20, padding:'0 4px' },
  logoBox: { width:32, height:32, borderRadius:10, background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center' },
  logoText: { fontSize:15, fontWeight:800, color:'#1e1b4b' },
  navLabel: { fontSize:9, fontWeight:700, color:'#c4b5fd', letterSpacing:'.08em', textTransform:'uppercase', padding:'0 8px', marginBottom:4, marginTop:4 },
  navItem: { padding:'8px 12px', fontSize:13, color:'#9ca3af', borderRadius:8, cursor:'pointer' },
  navActive: { background:'#6c63ff', color:'#fff', fontWeight:600 },
  userChip: { marginTop:'auto', background:'#f5f3ff', borderRadius:10, padding:'8px 10px', display:'flex', alignItems:'center', gap:8 },
  avatar: { width:30, height:30, borderRadius:'50%', background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, color:'#fff', flexShrink:0 },
  userName: { fontSize:12, fontWeight:600, color:'#1e1b4b' },
  userRole: { fontSize:10, color:'#9ca3af' },
  main: { flex:1, display:'flex', flexDirection:'column', minWidth:0 },
  topbar: { background:'#fff', borderBottom:'0.5px solid #ede9fe', padding:'14px 20px', display:'flex', alignItems:'center', justifyContent:'space-between' },
  pageTitle: { fontSize:20, fontWeight:800, color:'#1e1b4b' },
  pageSub: { fontSize:12, color:'#9ca3af', marginTop:2 },
  iconBtn: { width:34, height:34, background:'#f5f3ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:'0.5px solid #ede9fe', cursor:'pointer' },
  content: { flex:1, padding:20, overflow:'auto' },
  grid: { display:'grid', gridTemplateColumns:'240px 1fr 240px', gap:14, minHeight:'calc(100vh - 120px)' },
  pomCard: { background:'#1e1b4b', borderRadius:16, padding:18, display:'flex', flexDirection:'column', alignItems:'center', gap:10 },
  modeTabs: { display:'flex', gap:3, background:'rgba(255,255,255,.08)', borderRadius:9, padding:3, width:'100%' },
  card: { background:'#fff', borderRadius:14, padding:16, border:'0.5px solid #ede9fe' },
  cardTitle: { fontSize:13, fontWeight:700, color:'#1e1b4b', marginBottom:12 },
  inp: { padding:'9px 11px', border:'1.5px solid #ede9fe', borderRadius:9, fontSize:12, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:20, padding:28, width:360, boxShadow:'0 20px 60px rgba(0,0,0,.15)' },
}