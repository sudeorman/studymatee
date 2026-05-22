import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [dashData, setDashData]     = useState(null)
  const [weeklyData, setWeeklyData] = useState([])
  const [todos, setTodos]           = useState([])
  const [courses, setCourses]       = useState([])
  const [newTodo, setNewTodo]       = useState('')
  const [loading, setLoading]       = useState(true)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [stopwatch, setStopwatch]   = useState(0)
  const [swRunning, setSwRunning]   = useState(false)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [events, setEvents]         = useState([])
  const swRef = useRef(null)

  // Saat güncelle
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  // Veri çek
  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    try {
      const [dash, weekly, todosRes, coursesRes, examsRes] = await Promise.all([
        api.get('/dashboard'),
        api.get('/study-sessions/weekly'),
        api.get('/todos'),
        api.get('/courses'),
        api.get('/exams'),
      ])
      setDashData(dash)
      setWeeklyData(weekly)
      setTodos(todosRes)
      setCourses(coursesRes)
      // takvim etkinlikleri — sınavlar ve ödevlerden
      const evs = examsRes
        .filter(e => e.examDate)
        .map(e => ({
          date: new Date(e.examDate).toDateString(),
          type: e.type === 'quiz' ? 'quiz' : e.type === 'homework' ? 'homework' : 'exam',
          label: e.title,
          course: e.course?.name || '',
        }))
      setEvents(evs)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  // Kronometre
  useEffect(() => {
    if (swRunning) {
      swRef.current = setInterval(() => setStopwatch(s => s + 1), 1000)
    } else {
      clearInterval(swRef.current)
    }
    return () => clearInterval(swRef.current)
  }, [swRunning])

  async function stopAndSave() {
    setSwRunning(false)
    if (stopwatch < 60) { setStopwatch(0); return }
    const mins = Math.floor(stopwatch / 60)
    try {
      await api.post('/study-sessions', {
        duration: mins,
        studyDate: new Date(),
        mode: 'manual',
        topic: 'Dashboard kronometresi',
      })
      loadAll()
    } catch (e) { console.error(e) }
    setStopwatch(0)
  }

  function swFormat(s) {
    const h = String(Math.floor(s / 3600)).padStart(2, '0')
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
    const sec = String(s % 60).padStart(2, '0')
    return `${h}:${m}:${sec}`
  }

  // Analog saat hesabı
  function clockHands(date) {
    const h = date.getHours() % 12
    const m = date.getMinutes()
    const s = date.getSeconds()
    const hourDeg   = (h * 30) + (m * 0.5)
    const minDeg    = m * 6
    const secDeg    = s * 6
    const toXY = (deg, r) => ({
      x: 40 + r * Math.sin((deg * Math.PI) / 180),
      y: 40 - r * Math.cos((deg * Math.PI) / 180),
    })
    return {
      hour: toXY(hourDeg, 18),
      min:  toXY(minDeg, 24),
      sec:  toXY(secDeg, 26),
    }
  }

  // Takvim
  function calendarDays(date) {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay  = new Date(year, month + 1, 0)
    // pazartesi başlangıç
    let startDow = firstDay.getDay() - 1
    if (startDow < 0) startDow = 6
    const days = []
    for (let i = 0; i < startDow; i++) days.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) days.push(d)
    return days
  }

  function getEventForDay(day) {
    if (!day) return null
    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day).toDateString()
    return events.find(e => e.date === d) || null
  }

  const eventColor = { exam: '#ee5d50', homework: '#ffb547', quiz: '#01b574' }

  // Yapılacak ekle
  async function addTodo(e) {
    e.preventDefault()
    if (!newTodo.trim()) return
    try {
      const res = await api.post('/todos', { text: newTodo.trim() })
      setTodos(t => [res.todo, ...t])
      setNewTodo('')
    } catch (err) { console.error(err) }
  }

  async function toggleTodo(id, done) {
    try {
      const res = await api.put(`/todos/${id}`, { done: !done })
      setTodos(t => t.map(x => x._id === id ? res.todo : x))
    } catch (err) { console.error(err) }
  }

  async function deleteTodo(id) {
    try {
      await api.delete(`/todos/${id}`)
      setTodos(t => t.filter(x => x._id !== id))
    } catch (err) { console.error(err) }
  }

  const hands = clockHands(currentTime)
  const maxMins = Math.max(...weeklyData.map(d => d.mins), 1)
  const today = new Date().toDateString()
  const todayNum = new Date().getDate()
  const todayMonth = new Date().getMonth()
  const todayYear = new Date().getFullYear()

  const upcoming = events
    .filter(e => new Date(e.date) >= new Date(new Date().setHours(0,0,0,0)))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 3)
    .map(e => {
      const diff = Math.ceil((new Date(e.date) - new Date(new Date().setHours(0,0,0,0))) / 86400000)
      return { ...e, diff }
    })

  const totalWeekMins = weeklyData.reduce((s, d) => s + d.mins, 0)
  const todayMins = weeklyData.find(d => {
    const days = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz']
    const todayIdx = (new Date().getDay() + 6) % 7
    return d.label === days[todayIdx]
  })?.mins || 0

  const doneTodos  = todos.filter(t => t.done).length
  const totalTodos = todos.length

  const monthNames = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f5f3ff', fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid #ede9fe', borderTopColor: '#6c63ff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 12px' }} />
        <div style={{ color: '#9ca3af', fontSize: '14px' }}>Yükleniyor...</div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  )

  return (
    <div style={s.root}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg) } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Segoe UI', system-ui, sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #ede9fe; border-radius: 2px; }
      `}</style>

      {/* SIDEBAR */}
      <aside style={s.sidebar}>
        <div style={s.sidebarLogo}>
          <div style={s.logoBox}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z"/>
            </svg>
          </div>
          <span style={s.logoText}>StudyMate</span>
        </div>

        <div style={s.navLabel}>Ana Menü</div>
        {[
          { label: 'Ana Panel',       path: '/dashboard',  active: true },
          { label: 'Derslerim',       path: '/courses' },
          { label: 'Notlarım',        path: '/notes' },
          { label: 'Görevler',        path: '/tasks' },
          { label: 'Yapılacaklar',    path: '/todos' },
          { label: 'Çalışma Takibi', path: '/study' },
          { label: 'Analizler',       path: '/analytics' },
        ].map(item => (
          <div
            key={item.path}
            onClick={() => navigate(item.path)}
            style={{ ...s.navItem, ...(item.active ? s.navActive : {}) }}
          >
            {item.label}
          </div>
        ))}

        <div style={s.sidebarBottom}>
          <div style={s.userChip}>
            <div style={s.avatar}>{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <div style={s.userName}>{user?.name}</div>
              <div style={s.userRole}>Öğrenci</div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main style={s.main}>

        {/* TOPBAR */}
        <div style={s.topbar}>
          <div>
            <div style={s.greeting}>Hoş Geldin, {user?.name}</div>
            <div style={s.dateStr}>
              {new Date().toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
          <div style={s.topbarRight}>
            <div style={s.searchBox}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#9ca3af">
                <path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
              </svg>
              <input style={s.searchInput} placeholder="Ara..." />
            </div>
            <button style={s.iconBtn} onClick={() => logout()}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="#9ca3af">
                <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
            </button>
          </div>
        </div>

        {/* CONTENT */}
        <div style={s.content}>

          {/* STAT KARTLAR */}
          <div style={s.statGrid}>
            <div style={{ ...s.statCard, background: 'linear-gradient(135deg,#6c63ff,#a78bfa)' }}>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,.7)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 4 }}>Haftalık Çalışma</div>
              <div style={{ fontSize: '26px', fontWeight: 800, color: '#fff' }}>{(totalWeekMins / 60).toFixed(1)}s</div>
              <div style={{ fontSize: '10px', color: 'rgba(255,255,255,.55)' }}>Bu hafta toplam</div>
            </div>
            <div style={s.statCard}>
              <div style={s.statLabel}>Bugün</div>
              <div style={s.statValue}>{todayMins >= 60 ? `${Math.floor(todayMins/60)}s ${todayMins%60}dk` : `${todayMins}dk`}</div>
              <div style={s.statSub}>Aktif çalışma</div>
            </div>
            <div style={s.statCard}>
              <div style={s.statLabel}>Yapılacaklar</div>
              <div style={s.statValue}>{doneTodos}/{totalTodos}</div>
              <div style={s.statSub}>Tamamlanan</div>
            </div>
            <div style={{ ...s.statCard, cursor: 'pointer' }} onClick={() => navigate('/courses')}>
              <div style={s.statLabel}>Aktif Ders</div>
              <div style={s.statValue}>{courses.length}</div>
              <div style={s.statSub}>Bu dönem</div>
            </div>
          </div>

          {/* ANA GRID */}
          <div style={s.mainGrid}>

            {/* SOL */}
            <div style={s.leftCol}>

              {/* Haftalık grafik */}
              <div style={s.card}>
                <div style={s.cardTitle}>Haftalık Çalışma</div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '6px', height: '80px', marginTop: '12px' }}>
                  {weeklyData.map((d, i) => {
                    const h = maxMins > 0 ? Math.max((d.mins / maxMins) * 70, d.mins > 0 ? 4 : 0) : 0
                    const isToday = i === (new Date().getDay() + 6) % 7
                    return (
                      <div key={d.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <div style={{ width: '100%', height: `${h}px`, background: isToday ? '#6c63ff' : '#ede9fe', borderRadius: '4px 4px 0 0', transition: 'height .3s' }} />
                        <span style={{ fontSize: '9px', color: isToday ? '#6c63ff' : '#9ca3af', fontWeight: isToday ? 700 : 400 }}>{d.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Alt grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', flex: 1 }}>

                {/* Yapılacaklar */}
                <div style={s.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={s.cardTitle}>Yapılacaklar</div>
                  </div>
                  <form onSubmit={addTodo} style={{ display: 'flex', gap: '6px', marginBottom: '10px' }}>
                    <input
                      value={newTodo}
                      onChange={e => setNewTodo(e.target.value)}
                      placeholder="Yeni görev..."
                      style={{ flex: 1, padding: '6px 10px', border: '1.5px solid #ede9fe', borderRadius: '8px', fontSize: '12px', outline: 'none', color: '#1e1b4b' }}
                    />
                    <button type="submit" style={{ background: '#6c63ff', color: '#fff', border: 'none', borderRadius: '8px', padding: '6px 10px', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>+</button>
                  </form>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', overflowY: 'auto', maxHeight: '140px' }}>
                    {todos.length === 0 && <div style={{ fontSize: '12px', color: '#9ca3af', textAlign: 'center', padding: '12px' }}>Henüz görev yok</div>}
                    {todos.map(t => (
                      <div key={t._id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          onClick={() => toggleTodo(t._id, t.done)}
                          style={{ width: '15px', height: '15px', borderRadius: '4px', border: '1.5px solid #6c63ff', flexShrink: 0, cursor: 'pointer', background: t.done ? '#ede9fe' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          {t.done && <svg width="9" height="9" viewBox="0 0 24 24" fill="#6c63ff"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>}
                        </div>
                        <span style={{ flex: 1, fontSize: '12px', color: t.done ? '#9ca3af' : '#1e1b4b', textDecoration: t.done ? 'line-through' : 'none' }}>{t.text}</span>
                        <div onClick={() => deleteTodo(t._id)} style={{ fontSize: '14px', color: '#d1d5db', cursor: 'pointer', lineHeight: 1 }}>×</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Derslerim */}
                <div style={s.card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={s.cardTitle}>Derslerim</div>
                    <span onClick={() => navigate('/courses')} style={{ fontSize: '11px', color: '#6c63ff', fontWeight: 600, cursor: 'pointer' }}>Tümü →</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {courses.length === 0 && <div style={{ fontSize: '12px', color: '#9ca3af', textAlign: 'center', padding: '12px' }}>Ders eklenmedi</div>}
                    {courses.slice(0, 4).map(c => (
                      <div key={c._id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 8px', background: '#f5f3ff', borderRadius: '8px' }}>
                        <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: c.color || '#6c63ff', flexShrink: 0 }} />
                        <span style={{ flex: 1, fontSize: '12px', color: '#1e1b4b' }}>{c.name}</span>
                        <span style={{ fontSize: '10px', background: '#ede9fe', color: '#6c63ff', padding: '1px 6px', borderRadius: '8px', fontWeight: 600 }}>{c.targetGrade}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            {/* ORTA: Takvim */}
            <div style={{ ...s.card, display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={s.cardTitle}>{monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span onClick={() => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '16px', lineHeight: 1 }}>‹</span>
                  <span onClick={() => setCurrentMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))} style={{ cursor: 'pointer', color: '#9ca3af', fontSize: '16px', lineHeight: 1 }}>›</span>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', marginBottom: '6px' }}>
                {['Pt','Sa','Ça','Pe','Cu','Ct','Pz'].map(d => (
                  <div key={d} style={{ textAlign: 'center', fontSize: '9px', fontWeight: 600, color: '#9ca3af' }}>{d}</div>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: '2px', flex: 1 }}>
                {calendarDays(currentMonth).map((day, i) => {
                  const ev = getEventForDay(day)
                  const isToday = day === todayNum && currentMonth.getMonth() === todayMonth && currentMonth.getFullYear() === todayYear
                  return (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2px 0' }}>
                      <div style={{
                        width: '20px', height: '20px', borderRadius: '50%',
                        background: isToday ? '#6c63ff' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <span style={{ fontSize: '9px', color: !day ? 'transparent' : isToday ? '#fff' : '#374151', fontWeight: isToday ? 700 : 400 }}>
                          {day || ''}
                        </span>
                      </div>
                      {ev && day && <div style={{ width: '5px', height: '5px', borderRadius: '50%', background: eventColor[ev.type] || '#9ca3af', marginTop: '1px' }} />}
                    </div>
                  )
                })}
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ee5d50' }} /><span style={{ fontSize: '9px', color: '#9ca3af' }}>Sınav</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ffb547' }} /><span style={{ fontSize: '9px', color: '#9ca3af' }}>Ödev</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#01b574' }} /><span style={{ fontSize: '9px', color: '#9ca3af' }}>Quiz</span></div>
              </div>
            </div>

            {/* SAĞ: Saat + Kronometre + Yaklaşan */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

              {/* Saat + Kronometre */}
              <div style={{ ...s.card, textAlign: 'center' }}>
                <svg width="90" height="90" viewBox="0 0 80 80" style={{ display: 'block', margin: '0 auto' }}>
                  <circle cx="40" cy="40" r="37" fill="#1e1b4b"/>
                  <circle cx="40" cy="40" r="33" fill="#1e1b4b" stroke="#2d2b55" strokeWidth="0.5"/>
                  <line x1="40" y1="8" x2="40" y2="14" stroke="#6c63ff" strokeWidth="2" strokeLinecap="round"/>
                  <line x1="40" y1="66" x2="40" y2="72" stroke="#3d3b6b" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="8" y1="40" x2="14" y2="40" stroke="#3d3b6b" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="66" y1="40" x2="72" y2="40" stroke="#3d3b6b" strokeWidth="1.5" strokeLinecap="round"/>
                  <text x="40" y="22" textAnchor="middle" fontSize="6.5" fill="#a78bfa" fontWeight="700">12</text>
                  <text x="58" y="43" textAnchor="middle" fontSize="6.5" fill="#5a5880">3</text>
                  <text x="40" y="61" textAnchor="middle" fontSize="6.5" fill="#5a5880">6</text>
                  <text x="22" y="43" textAnchor="middle" fontSize="6.5" fill="#5a5880">9</text>
                  <line x1="40" y1="40" x2={hands.hour.x} y2={hands.hour.y} stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
                  <line x1="40" y1="40" x2={hands.min.x}  y2={hands.min.y}  stroke="#a78bfa" strokeWidth="2" strokeLinecap="round"/>
                  <line x1="40" y1="40" x2={hands.sec.x}  y2={hands.sec.y}  stroke="#6c63ff" strokeWidth="1" strokeLinecap="round"/>
                  <circle cx="40" cy="40" r="2.5" fill="#6c63ff"/>
                  <circle cx="40" cy="40" r="1" fill="#fff"/>
                </svg>
                <div style={{ fontSize: '18px', fontWeight: 800, color: '#1e1b4b', marginTop: '6px', letterSpacing: '1px' }}>
                  {currentTime.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div style={{ fontSize: '10px', color: '#9ca3af' }}>
                  {currentTime.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })}
                </div>

                <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '0.5px solid #f0eeff' }}>
                  <div style={{ fontSize: '9px', color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '6px' }}>Kronometre</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: '#1e1b4b', letterSpacing: '2px', marginBottom: '10px' }}>
                    {swFormat(stopwatch)}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                    {!swRunning ? (
                      <button onClick={() => setSwRunning(true)} style={{ background: '#6c63ff', borderRadius: '8px', padding: '5px 14px', fontSize: '11px', fontWeight: 700, color: '#fff', border: 'none', cursor: 'pointer' }}>Başlat</button>
                    ) : (
                      <button onClick={stopAndSave} style={{ background: '#ee5d50', borderRadius: '8px', padding: '5px 14px', fontSize: '11px', fontWeight: 700, color: '#fff', border: 'none', cursor: 'pointer' }}>Durdur</button>
                    )}
                    <button onClick={() => { setSwRunning(false); setStopwatch(0) }} style={{ background: '#f5f3ff', borderRadius: '8px', padding: '5px 14px', fontSize: '11px', fontWeight: 700, color: '#9ca3af', border: '0.5px solid #ede9fe', cursor: 'pointer' }}>Sıfırla</button>
                  </div>
                  <div style={{ marginTop: '6px', fontSize: '9px', color: '#c4b5fd' }}>Durdurulunca kaydedilir</div>
                </div>
              </div>

              {/* Yaklaşan */}
              <div style={{ ...s.card, flex: 1 }}>
                <div style={{ ...s.cardTitle, marginBottom: '10px' }}>Yaklaşan</div>
                {upcoming.length === 0 && <div style={{ fontSize: '12px', color: '#9ca3af', textAlign: 'center', padding: '12px' }}>Yaklaşan etkinlik yok</div>}
                {upcoming.map((e, i) => (
                  <div key={i} style={{ borderRadius: '8px', padding: '8px 10px', borderLeft: `2px solid ${eventColor[e.type]}`, background: '#fafafa', marginBottom: '6px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#1e1b4b' }}>{e.label} — {e.diff === 0 ? 'Bugün' : `${e.diff} gün`}</div>
                    <div style={{ fontSize: '10px', color: '#9ca3af' }}>{e.course}</div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

const s = {
  root: { display: 'flex', minHeight: '100vh', background: '#f5f3ff', fontFamily: "'Segoe UI', system-ui, sans-serif" },
  sidebar: { width: '200px', background: '#fff', borderRight: '0.5px solid #ede9fe', padding: '20px 12px', display: 'flex', flexDirection: 'column', gap: '2px', flexShrink: 0, position: 'fixed', top: 0, left: 0, bottom: 0, overflowY: 'auto' },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px', padding: '0 6px' },
  logoBox: { width: '32px', height: '32px', borderRadius: '10px', background: '#6c63ff', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: '15px', fontWeight: 800, color: '#1e1b4b' },
  navLabel: { fontSize: '9px', fontWeight: 700, color: '#c4b5fd', letterSpacing: '.08em', textTransform: 'uppercase', padding: '0 8px', margin: '4px 0' },
  navItem: { padding: '8px 12px', fontSize: '13px', color: '#9ca3af', borderRadius: '8px', cursor: 'pointer', transition: 'all .15s' },
  navActive: { background: '#6c63ff', color: '#fff', fontWeight: 600 },
  sidebarBottom: { marginTop: 'auto', paddingTop: '12px', borderTop: '0.5px solid #ede9fe' },
  userChip: { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px', background: '#f5f3ff', borderRadius: '10px' },
  avatar: { width: '28px', height: '28px', borderRadius: '50%', background: '#6c63ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700, color: '#fff', flexShrink: 0 },
  userName: { fontSize: '12px', fontWeight: 600, color: '#1e1b4b' },
  userRole: { fontSize: '10px', color: '#9ca3af' },
  main: { marginLeft: '200px', flex: 1, display: 'flex', flexDirection: 'column' },
  topbar: { background: '#fff', borderBottom: '0.5px solid #ede9fe', padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100 },
  greeting: { fontSize: '18px', fontWeight: 800, color: '#1e1b4b' },
  dateStr: { fontSize: '12px', color: '#9ca3af', marginTop: '2px' },
  topbarRight: { display: 'flex', alignItems: 'center', gap: '10px' },
  searchBox: { display: 'flex', alignItems: 'center', gap: '6px', background: '#f5f3ff', borderRadius: '20px', padding: '7px 14px', border: '0.5px solid #ede9fe' },
  searchInput: { border: 'none', outline: 'none', fontSize: '13px', color: '#1e1b4b', background: 'transparent', width: '140px' },
  iconBtn: { width: '34px', height: '34px', borderRadius: '50%', background: '#f5f3ff', border: '0.5px solid #ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  content: { padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 },
  statGrid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px' },
  statCard: { background: '#fff', borderRadius: '14px', padding: '16px', border: '0.5px solid #ede9fe' },
  statLabel: { fontSize: '10px', color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', marginBottom: '4px' },
  statValue: { fontSize: '26px', fontWeight: 800, color: '#1e1b4b' },
  statSub: { fontSize: '10px', color: '#9ca3af', marginTop: '2px' },
  mainGrid: { display: 'grid', gridTemplateColumns: '2fr 1.1fr 1fr', gap: '12px', flex: 1 },
  leftCol: { display: 'flex', flexDirection: 'column', gap: '12px' },
  card: { background: '#fff', borderRadius: '14px', padding: '16px', border: '0.5px solid #ede9fe' },
  cardTitle: { fontSize: '13px', fontWeight: 700, color: '#1e1b4b' },
}