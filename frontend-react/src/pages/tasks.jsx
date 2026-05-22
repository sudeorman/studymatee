import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Tasks() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [exams, setExams] = useState([])
  const [courses, setCourses] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ title:'', type:'midterm', course:'', examDate:'', note:'' })
  const [loading, setLoading] = useState(false)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    try {
      const [examsData, coursesData] = await Promise.all([
        api.get('/exams'),
        api.get('/courses'),
      ])
      setExams(examsData)
      setCourses(coursesData)
    } catch(e) { console.error(e) }
  }

  async function addExam() {
    if (!form.title || !form.course || !form.examDate) return
    setLoading(true)
    try {
      const data = await api.post('/exams', {
        title: form.title,
        type: form.type,
        course: form.course,
        examDate: form.examDate,
        note: form.note,
      })
      setExams(e => [data.exam, ...e])
      setShowAdd(false)
      setForm({ title:'', type:'midterm', course:'', examDate:'', note:'' })
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function deleteExam(id) {
    try {
      await api.delete(`/exams/${id}`)
      setExams(e => e.filter(x => x._id !== id))
    } catch(e) { console.error(e) }
  }

  const daysLeft = d => Math.ceil((new Date(d) - new Date()) / 86400000)

  const typeLabel = {
    midterm:'Vize', final:'Final', quiz:'Quiz',
    homework:'Ödev', project:'Proje', other:'Diğer'
  }

  const typeBg = t => ({
    midterm:'#ee5d50', final:'#6c63ff', quiz:'#01b574',
    homework:'#ffb547', project:'#a78bfa', other:'#9ca3af'
  })[t] || '#9ca3af'

  // Kanban grupları
  const upcoming = exams.filter(e => e.examDate && daysLeft(e.examDate) >= 0)
    .sort((a,b) => new Date(a.examDate) - new Date(b.examDate))

  const urgent   = upcoming.filter(e => daysLeft(e.examDate) <= 3)
  const thisWeek = upcoming.filter(e => daysLeft(e.examDate) > 3 && daysLeft(e.examDate) <= 7)
  const future   = upcoming.filter(e => daysLeft(e.examDate) > 7)

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

  const KanbanCard = ({ exam }) => {
    const days = daysLeft(exam.examDate)
    const color = days <= 3 ? '#ee5d50' : days <= 7 ? '#ffb547' : '#a78bfa'
    const bg    = days <= 3 ? '#fef9f9' : days <= 7 ? '#fffdf7' : '#faf9ff'
    const courseName = courses.find(c => c._id === (exam.course?._id || exam.course))?.name || exam.course?.name || '—'

    return (
      <div style={{ background: bg, borderRadius:12, padding:'12px 14px', borderLeft:`3px solid ${color}`, marginBottom:8 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b', marginBottom:3 }}>{exam.title}</div>
            <div style={{ fontSize:10, color:'#9ca3af', marginBottom:6 }}>{courseName}</div>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ background: typeBg(exam.type), color:'#fff', fontSize:9, fontWeight:700, padding:'2px 7px', borderRadius:5 }}>
                {typeLabel[exam.type] || exam.type}
              </div>
              <div style={{ fontSize:9, color:color, fontWeight:700 }}>
                {new Date(exam.examDate).toLocaleDateString('tr-TR', { day:'numeric', month:'short' })}
              </div>
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6, marginLeft:8 }}>
            <div style={{ background: color, color:'#fff', fontSize:11, fontWeight:800, padding:'3px 9px', borderRadius:7, whiteSpace:'nowrap' }}>
              {days === 0 ? 'Bugün' : `${days} gün`}
            </div>
            <button
              onClick={() => deleteExam(exam._id)}
              style={{ background:'none', border:'none', color:'#d1d5db', cursor:'pointer', fontSize:16, lineHeight:1, padding:0 }}
            >×</button>
          </div>
        </div>
      </div>
    )
  }

  const Column = ({ title, dot, badge, badgeBg, badgeColor, items, emptyText }) => (
    <div style={{ background:'#fff', borderRadius:16, padding:16, border:'0.5px solid #ede9fe', display:'flex', flexDirection:'column' }}>
      <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:14 }}>
        <div style={{ width:9, height:9, borderRadius:'50%', background:dot, flexShrink:0 }} />
        <div style={{ fontSize:14, fontWeight:700, color:'#1e1b4b', flex:1 }}>{title}</div>
        <div style={{ background: badgeBg, color: badgeColor, fontSize:10, fontWeight:700, padding:'2px 9px', borderRadius:7 }}>{badge}</div>
      </div>
      <div style={{ flex:1, overflowY:'auto' }}>
        {items.length === 0
          ? <div style={{ fontSize:12, color:'#9ca3af', textAlign:'center', padding:'24px 0' }}>{emptyText}</div>
          : items.map(e => <KanbanCard key={e._id} exam={e} />)
        }
      </div>
    </div>
  )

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
          <div key={item.path} style={{...s.navItem, ...(item.path==='/tasks'?s.navActive:{})}} onClick={() => navigate(item.path)}>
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

        {/* TOPBAR */}
        <div style={s.topbar}>
          <div>
            <div style={s.pageTitle}>Görevler</div>
            <div style={s.pageSub}>{upcoming.length} yaklaşan etkinlik</div>
          </div>
          <div style={{ display:'flex', gap:10, alignItems:'center' }}>
            <button style={s.addBtn} onClick={() => setShowAdd(true)}>+ Görev Ekle</button>
            <div style={s.iconBtn} onClick={() => { logout(); navigate('/login') }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#9ca3af">
                <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div style={s.content}>

          {/* Özet stat bantı */}
          <div style={{ display:'flex', gap:10, marginBottom:16 }}>
            <div style={{ background:'#fef2f2', borderRadius:12, padding:'10px 18px', display:'flex', alignItems:'center', gap:10, flex:1 }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:'#ee5d50' }} />
              <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b' }}>Acil</div>
              <div style={{ fontSize:18, fontWeight:800, color:'#ee5d50', marginLeft:'auto' }}>{urgent.length}</div>
            </div>
            <div style={{ background:'#fff6e9', borderRadius:12, padding:'10px 18px', display:'flex', alignItems:'center', gap:10, flex:1 }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:'#ffb547' }} />
              <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b' }}>Bu Hafta</div>
              <div style={{ fontSize:18, fontWeight:800, color:'#ffb547', marginLeft:'auto' }}>{thisWeek.length}</div>
            </div>
            <div style={{ background:'#f5f3ff', borderRadius:12, padding:'10px 18px', display:'flex', alignItems:'center', gap:10, flex:1 }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:'#a78bfa' }} />
              <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b' }}>Gelecek</div>
              <div style={{ fontSize:18, fontWeight:800, color:'#a78bfa', marginLeft:'auto' }}>{future.length}</div>
            </div>
            <div style={{ background:'#fff', border:'0.5px solid #ede9fe', borderRadius:12, padding:'10px 18px', display:'flex', alignItems:'center', gap:10, flex:1 }}>
              <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b' }}>Toplam</div>
              <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginLeft:'auto' }}>{upcoming.length}</div>
            </div>
          </div>

          {/* Kanban kolonlar */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14, flex:1 }}>
            <Column
              title="Acil" dot="#ee5d50"
              badge="1-3 gün" badgeBg="#fef2f2" badgeColor="#ee5d50"
              items={urgent}
              emptyText="Acil görev yok"
            />
            <Column
              title="Bu Hafta" dot="#ffb547"
              badge="4-7 gün" badgeBg="#fff6e9" badgeColor="#ffb547"
              items={thisWeek}
              emptyText="Bu hafta görev yok"
            />
            <Column
              title="Gelecek" dot="#a78bfa"
              badge="7+ gün" badgeBg="#f5f3ff" badgeColor="#a78bfa"
              items={future}
              emptyText="Gelecek görev yok"
            />
          </div>
        </div>
      </div>

      {/* GÖREV EKLE MODAL */}
      {showAdd && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4 }}>Yeni Görev Ekle</div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20 }}>Sınav, ödev veya quiz ekle</div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
              <div>
                <label style={s.label}>Başlık *</label>
                <input style={s.inp} placeholder="örn: 1. Vize" value={form.title} onChange={set('title')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
              <div>
                <label style={s.label}>Tür</label>
                <select style={s.inp} value={form.type} onChange={set('type')}>
                  <option value="midterm">Vize</option>
                  <option value="final">Final</option>
                  <option value="quiz">Quiz</option>
                  <option value="homework">Ödev</option>
                  <option value="project">Proje</option>
                  <option value="other">Diğer</option>
                </select>
              </div>
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
              <div>
                <label style={s.label}>Ders *</label>
                <select style={s.inp} value={form.course} onChange={set('course')}>
                  <option value="">Ders seç</option>
                  {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={s.label}>Tarih *</label>
                <input style={s.inp} type="date" value={form.examDate} onChange={set('examDate')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
            </div>

            <div style={{ marginBottom:20 }}>
              <label style={s.label}>Not (isteğe bağlı)</label>
              <textarea style={{...s.inp, minHeight:70, resize:'vertical'}} placeholder="Ek açıklama..." value={form.note} onChange={set('note')}
                onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
            </div>

            <div style={{ display:'flex', gap:10 }}>
              <button onClick={addExam} disabled={loading} style={{ flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', opacity:loading?.7:1 }}>
                {loading ? 'Ekleniyor...' : 'Görev Ekle'}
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
  content: { flex:1, padding:20, display:'flex', flexDirection:'column', overflow:'auto' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:20, padding:32, width:460, boxShadow:'0 20px 60px rgba(0,0,0,.15)' },
  label: { fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 },
  inp: { padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
}