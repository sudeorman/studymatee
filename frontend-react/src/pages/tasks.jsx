import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'

export default function Tasks() {
  const navigate = useNavigate()

  const [exams, setExams]     = useState([])
  const [courses, setCourses] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm]       = useState({ title:'', type:'midterm', course:'', examDate:'', note:'', score:'' })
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
        score: form.score ? Number(form.score) : null,
      })
      setExams(e => [data.exam, ...e])
      setShowAdd(false)
      setForm({ title:'', type:'midterm', course:'', examDate:'', note:'', score:'' })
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

  // Tüm sınavlar — tarih kısıtı yok
  const allExams = [...exams].sort((a,b) => new Date(a.examDate) - new Date(b.examDate))
  const past     = allExams.filter(e => daysLeft(e.examDate) < 0)
  const urgent   = allExams.filter(e => daysLeft(e.examDate) >= 0 && daysLeft(e.examDate) <= 3)
  const thisWeek = allExams.filter(e => daysLeft(e.examDate) > 3 && daysLeft(e.examDate) <= 7)
  const future   = allExams.filter(e => daysLeft(e.examDate) > 7)

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

  const KanbanCard = ({ exam }) => {
    const days = daysLeft(exam.examDate)
    const isPast = days < 0
    const color = isPast ? '#9ca3af' : days <= 3 ? '#ee5d50' : days <= 7 ? '#ffb547' : '#a78bfa'
    const bg    = isPast ? '#fafafa'  : days <= 3 ? '#fef9f9' : days <= 7 ? '#fffdf7' : '#faf9ff'
    const courseName = courses.find(c => c._id === (exam.course?._id || exam.course))?.name || exam.course?.name || '—'

    return (
      <div style={{ background:bg, borderRadius:12, padding:'12px 14px', borderLeft:`3px solid ${color}`, marginBottom:8 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b', marginBottom:3 }}>{exam.title}</div>
            <div style={{ fontSize:10, color:'#9ca3af', marginBottom:6 }}>{courseName}</div>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{ background:typeBg(exam.type), color:'#fff', fontSize:9, fontWeight:700, padding:'2px 7px', borderRadius:5 }}>
                {typeLabel[exam.type] || exam.type}
              </div>
              <div style={{ fontSize:9, color:color, fontWeight:700 }}>
                {new Date(exam.examDate).toLocaleDateString('tr-TR', { day:'numeric', month:'short' })}
              </div>
              {exam.score !== null && exam.score !== undefined && (
                <div style={{ fontSize:9, fontWeight:700, color:'#6c63ff', background:'#ede9fe', padding:'2px 7px', borderRadius:5 }}>
                  {exam.score} puan
                </div>
              )}
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6, marginLeft:8 }}>
            <div style={{ background:color, color:'#fff', fontSize:11, fontWeight:800, padding:'3px 9px', borderRadius:7, whiteSpace:'nowrap' }}>
              {isPast ? 'Geçti' : days === 0 ? 'Bugün' : `${days} gün`}
            </div>
            <button onClick={() => deleteExam(exam._id)}
              style={{ background:'none', border:'none', color:'#d1d5db', cursor:'pointer', fontSize:16, lineHeight:1, padding:0 }}>×</button>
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
        <div style={{ background:badgeBg, color:badgeColor, fontSize:10, fontWeight:700, padding:'2px 9px', borderRadius:7 }}>{badge}</div>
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
      <Sidebar />
      <div style={s.main}>
        <Topbar title="Görevler" sub="Sınav, ödev ve quizlerini takip et" />

        <div style={s.content}>
          {/* Özet + Ekle butonu */}
          <div style={{ display:'flex', gap:10, marginBottom:16, alignItems:'center' }}>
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
              <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginLeft:'auto' }}>{allExams.length}</div>
            </div>
            <button
              onClick={() => setShowAdd(true)}
              style={{ background:'#6c63ff', color:'#fff', border:'none', borderRadius:12, padding:'12px 22px', fontSize:13, fontWeight:700, cursor:'pointer', flexShrink:0 }}
            >
              + Görev Ekle
            </button>
          </div>

          {/* Kanban — 4 kolon */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:14 }}>
            <Column
              title="Geçmiş" dot="#9ca3af"
              badge="Tamamlandı" badgeBg="#f0f0f0" badgeColor="#9ca3af"
              items={past} emptyText="Geçmiş sınav yok"
            />
            <Column
              title="Acil" dot="#ee5d50"
              badge="0-3 gün" badgeBg="#fef2f2" badgeColor="#ee5d50"
              items={urgent} emptyText="Acil görev yok"
            />
            <Column
              title="Bu Hafta" dot="#ffb547"
              badge="4-7 gün" badgeBg="#fff6e9" badgeColor="#ffb547"
              items={thisWeek} emptyText="Bu hafta görev yok"
            />
            <Column
              title="Gelecek" dot="#a78bfa"
              badge="7+ gün" badgeBg="#f5f3ff" badgeColor="#a78bfa"
              items={future} emptyText="Gelecek görev yok"
            />
          </div>
        </div>
      </div>

      {/* GÖREV EKLE MODAL */}
      {showAdd && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4 }}>Yeni Görev Ekle</div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20 }}>Geçmiş veya gelecek sınav ekleyebilirsin</div>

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
                <label style={s.label}>Tarih * (geçmiş tarih girilebilir)</label>
                <input style={s.inp} type="date" value={form.examDate} onChange={set('examDate')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12 }}>
              <div>
                <label style={s.label}>Puan (0-100) — biliyorsan gir</label>
                <input style={s.inp} type="number" min="0" max="100" placeholder="örn: 85"
                  value={form.score} onChange={set('score')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
              <div>
                <label style={s.label}>Not (isteğe bağlı)</label>
                <input style={s.inp} placeholder="Açıklama..." value={form.note} onChange={set('note')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
            </div>

            <div style={{ display:'flex', gap:10, marginTop:8 }}>
              <button onClick={addExam} disabled={loading}
                style={{ flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', opacity:loading?0.7:1 }}>
                {loading ? 'Ekleniyor...' : 'Görev Ekle'}
              </button>
              <button onClick={() => setShowAdd(false)}
                style={{ flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>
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
  main: { flex:1, display:'flex', flexDirection:'column', minWidth:0 },
  content: { flex:1, padding:20, overflow:'auto' },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:20, padding:32, width:'min(520px,92vw)', boxShadow:'0 20px 60px rgba(0,0,0,.15)', maxHeight:'90vh', overflowY:'auto' },
  label: { fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 },
  inp: { padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
}