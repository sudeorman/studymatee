import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Todos() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [todos, setTodos] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ text:'', priority:'mid', dueDate:'' })
  const [loading, setLoading] = useState(false)
  const [showDone, setShowDone] = useState(true)

  useEffect(() => { loadTodos() }, [])

  async function loadTodos() {
    try {
      const data = await api.get('/todos')
      setTodos(data)
    } catch(e) { console.error(e) }
  }

  async function addTodo() {
    if (!form.text.trim()) return
    setLoading(true)
    try {
      const data = await api.post('/todos', {
        text: form.text.trim(),
        priority: form.priority,
        dueDate: form.dueDate || null,
      })
      setTodos(t => [data.todo, ...t])
      setForm({ text:'', priority:'mid', dueDate:'' })
      setShowAdd(false)
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function toggleTodo(id, done) {
    try {
      const data = await api.put(`/todos/${id}`, { done: !done })
      setTodos(t => t.map(x => x._id === id ? data.todo : x))
    } catch(e) { console.error(e) }
  }

  async function deleteTodo(id) {
    try {
      await api.delete(`/todos/${id}`)
      setTodos(t => t.filter(x => x._id !== id))
    } catch(e) { console.error(e) }
  }

  const pending   = todos.filter(t => !t.done)
  const done      = todos.filter(t => t.done)
  const today     = new Date(); today.setHours(0,0,0,0)
  const todayItems = pending.filter(t => {
    if (!t.dueDate) return false
    const d = new Date(t.dueDate); d.setHours(0,0,0,0)
    return d.getTime() === today.getTime()
  })
  const thisWeek = pending.filter(t => {
    if (!t.dueDate) return false
    const d = new Date(t.dueDate); d.setHours(0,0,0,0)
    const diff = Math.ceil((d - today) / 86400000)
    return diff > 0 && diff <= 7
  })
  const other = pending.filter(t => {
    if (!t.dueDate) return true
    const d = new Date(t.dueDate); d.setHours(0,0,0,0)
    return Math.ceil((d - today) / 86400000) > 7
  })

  const pColor = { high:'#ee5d50', mid:'#ffb547', low:'#9ca3af' }
  const pBg    = { high:'#fef2f2', mid:'#fff6e9', low:'#f0f0f0' }
  const pLabel = { high:'Yüksek', mid:'Orta', low:'Düşük' }

  const fmtDate = d => {
    if (!d) return null
    const date = new Date(d); date.setHours(0,0,0,0)
    const diff = Math.ceil((date - today) / 86400000)
    if (diff === 0) return { label:'Bugün', color:'#ee5d50' }
    if (diff === 1) return { label:'Yarın', color:'#ffb547' }
    if (diff < 0)  return { label:'Geçti', color:'#9ca3af' }
    return { label: date.toLocaleDateString('tr-TR',{day:'numeric',month:'short'}), color:'#9ca3af' }
  }

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

  const TodoRow = ({ todo }) => {
    const date = fmtDate(todo.dueDate)
    return (
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:'0.5px solid #f9f7ff' }}>
        <div
          onClick={() => toggleTodo(todo._id, todo.done)}
          style={{ width:17, height:17, borderRadius:5, border: todo.done ? 'none' : `2px solid ${pColor[todo.priority]||'#6c63ff'}`, background: todo.done ? '#6c63ff' : 'transparent', cursor:'pointer', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center' }}
        >
          {todo.done && <svg width="9" height="9" viewBox="0 0 24 24" fill="white"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>}
        </div>
        <span style={{ fontSize:13, color: todo.done ? '#9ca3af' : '#1e1b4b', textDecoration: todo.done ? 'line-through' : 'none', flex:1 }}>{todo.text}</span>
        {!todo.done && (
          <span style={{ background: pBg[todo.priority], color: pColor[todo.priority], fontSize:9, fontWeight:700, padding:'2px 7px', borderRadius:5, flexShrink:0 }}>
            {pLabel[todo.priority]}
          </span>
        )}
        {date && !todo.done && (
          <span style={{ fontSize:11, color: date.color, fontWeight:600, flexShrink:0 }}>{date.label}</span>
        )}
        <button
          onClick={() => deleteTodo(todo._id)}
          style={{ background:'none', border:'none', color:'#e5e7eb', cursor:'pointer', fontSize:16, padding:0, flexShrink:0, lineHeight:1 }}
        >×</button>
      </div>
    )
  }

  const GroupLabel = ({ label }) => (
    <div style={{ display:'flex', alignItems:'center', gap:10, margin:'16px 0 8px' }}>
      <div style={{ height:1, flex:1, background:'#f0eeff' }} />
      <div style={{ fontSize:10, fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.07em' }}>{label}</div>
      <div style={{ height:1, flex:1, background:'#f0eeff' }} />
    </div>
  )

  const progress = todos.length > 0 ? Math.round((done.length / todos.length) * 100) : 0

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
          <div key={item.path} style={{...s.navItem,...(item.path==='/todos'?s.navActive:{})}} onClick={() => navigate(item.path)}>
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
            <div style={s.pageTitle}>Yapılacaklar</div>
            <div style={s.pageSub}>
              {new Date().toLocaleDateString('tr-TR',{weekday:'long', day:'numeric', month:'long', year:'numeric'})}
            </div>
          </div>
          <div style={{display:'flex',gap:10,alignItems:'center'}}>
            <button style={s.addBtn} onClick={() => setShowAdd(true)}>+ Ekle</button>
            <div style={s.iconBtn} onClick={() => { logout(); navigate('/login') }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#9ca3af">
                <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
            </div>
          </div>
        </div>

        <div style={s.content}>
          <div style={s.layout}>

            {/* ANA LISTE */}
            <div style={s.listPanel}>

              {/* Bugün */}
              {todayItems.length > 0 && (
                <>
                  <GroupLabel label="Bugün" />
                  {todayItems.map(t => <TodoRow key={t._id} todo={t} />)}
                </>
              )}

              {/* Bu Hafta */}
              {thisWeek.length > 0 && (
                <>
                  <GroupLabel label="Bu Hafta" />
                  {thisWeek.map(t => <TodoRow key={t._id} todo={t} />)}
                </>
              )}

              {/* Diğer */}
              {other.length > 0 && (
                <>
                  <GroupLabel label="Diğer" />
                  {other.map(t => <TodoRow key={t._id} todo={t} />)}
                </>
              )}

              {/* Tamamlananlar */}
              {done.length > 0 && (
                <>
                  <div
                    style={{ display:'flex', alignItems:'center', gap:10, margin:'16px 0 8px', cursor:'pointer' }}
                    onClick={() => setShowDone(v => !v)}
                  >
                    <div style={{ height:1, flex:1, background:'#f0eeff' }} />
                    <div style={{ fontSize:10, fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.07em', display:'flex', alignItems:'center', gap:5 }}>
                      Tamamlananlar ({done.length}) {showDone ? '▲' : '▼'}
                    </div>
                    <div style={{ height:1, flex:1, background:'#f0eeff' }} />
                  </div>
                  {showDone && done.map(t => <TodoRow key={t._id} todo={t} />)}
                </>
              )}

              {/* Boş */}
              {todos.length === 0 && (
                <div style={{ textAlign:'center', padding:'48px 0' }}>
                  <div style={{ fontSize:13, color:'#9ca3af', marginBottom:16 }}>Henüz görev yok</div>
                  <button style={s.addBtn} onClick={() => setShowAdd(true)}>+ İlk görevi ekle</button>
                </div>
              )}

              {/* Inline ekle butonu */}
              <div
                style={{ display:'flex', alignItems:'center', gap:8, marginTop:14, padding:'8px 0', cursor:'pointer' }}
                onClick={() => setShowAdd(true)}
              >
                <span style={{ color:'#9ca3af', fontSize:18, lineHeight:1 }}>+</span>
                <span style={{ fontSize:13, color:'#9ca3af' }}>Yeni görev ekle...</span>
              </div>

            </div>

            {/* SAĞ PANEL */}
            <div style={s.rightPanel}>

              {/* Özet */}
              <div style={s.card}>
                <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:14 }}>Özet</div>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                  <span style={{ fontSize:12, color:'#374151' }}>Toplam</span>
                  <span style={{ fontSize:12, fontWeight:700, color:'#1e1b4b' }}>{todos.length}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                  <span style={{ fontSize:12, color:'#374151' }}>Tamamlanan</span>
                  <span style={{ fontSize:12, fontWeight:700, color:'#01b574' }}>{done.length}</span>
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:14 }}>
                  <span style={{ fontSize:12, color:'#374151' }}>Bekleyen</span>
                  <span style={{ fontSize:12, fontWeight:700, color:'#ee5d50' }}>{pending.length}</span>
                </div>
                {/* Progress */}
                <div style={{ height:6, background:'#f0eeff', borderRadius:3, overflow:'hidden', marginBottom:5 }}>
                  <div style={{ height:'100%', width:`${progress}%`, background:'linear-gradient(90deg,#6c63ff,#a78bfa)', borderRadius:3, transition:'width .4s' }} />
                </div>
                <div style={{ fontSize:10, color:'#9ca3af', textAlign:'right' }}>%{progress} tamamlandı</div>
              </div>

              {/* Öncelik dağılımı */}
              <div style={s.card}>
                <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:14 }}>Öncelik</div>
                {(['high','mid','low']).map(p => {
                  const count = pending.filter(t => t.priority === p).length
                  const total = pending.length || 1
                  return (
                    <div key={p} style={{ marginBottom:10 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                        <span style={{ fontSize:11, color:'#374151' }}>{pLabel[p]}</span>
                        <span style={{ fontSize:11, fontWeight:700, color: pColor[p] }}>{count}</span>
                      </div>
                      <div style={{ height:4, background:'#f0eeff', borderRadius:2, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${(count/total)*100}%`, background: pColor[p], borderRadius:2, transition:'width .4s' }} />
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Hızlı ekle butonu */}
              <button
                onClick={() => setShowAdd(true)}
                style={{ width:'100%', padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:12, fontSize:13, fontWeight:700, cursor:'pointer' }}
              >
                + Yeni Görev
              </button>

            </div>
          </div>
        </div>
      </div>

      {/* MODAL */}
      {showAdd && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4 }}>Yeni Görev</div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20 }}>Ne yapman gerekiyor?</div>

            <div style={{ marginBottom:12 }}>
              <label style={s.label}>Görev *</label>
              <input
                style={s.inp}
                placeholder="örn: Matematik ödevini bitir"
                value={form.text}
                onChange={set('text')}
                onKeyDown={e => e.key==='Enter' && addTodo()}
                autoFocus
                onFocus={e=>e.target.style.borderColor='#6c63ff'}
                onBlur={e=>e.target.style.borderColor='#ede9fe'}
              />
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:20 }}>
              <div>
                <label style={s.label}>Öncelik</label>
                <select style={s.inp} value={form.priority} onChange={set('priority')}>
                  <option value="high">🔴 Yüksek</option>
                  <option value="mid">🟡 Orta</option>
                  <option value="low">⚪ Düşük</option>
                </select>
              </div>
              <div>
                <label style={s.label}>Tarih</label>
                <input style={s.inp} type="date" value={form.dueDate} onChange={set('dueDate')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={addTodo} disabled={loading} style={{ flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', opacity:loading?.7:1 }}>
                {loading ? 'Ekleniyor...' : 'Ekle'}
              </button>
              <button onClick={() => setShowAdd(false)} style={{ flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>
                İptal
              </button>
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
  addBtn: { background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, padding:'8px 18px', fontSize:13, fontWeight:700, cursor:'pointer' },
  iconBtn: { width:34, height:34, background:'#f5f3ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:'0.5px solid #ede9fe', cursor:'pointer' },
  content: { flex:1, padding:20, overflow:'auto' },
  layout: { display:'grid', gridTemplateColumns:'1fr 220px', gap:20, minHeight:'100%' },
  listPanel: { background:'#fff', borderRadius:16, padding:'20px 24px', border:'0.5px solid #ede9fe' },
  rightPanel: { display:'flex', flexDirection:'column', gap:12 },
  card: { background:'#fff', borderRadius:14, padding:16, border:'0.5px solid #ede9fe' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:20, padding:32, width:420, boxShadow:'0 20px 60px rgba(0,0,0,.15)' },
  label: { fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 },
  inp: { padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
}