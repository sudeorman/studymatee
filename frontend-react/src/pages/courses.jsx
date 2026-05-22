import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Courses() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [courses, setCourses] = useState([])
  const [selected, setSelected] = useState(null)
  const [exams, setExams] = useState([])
  const [notes, setNotes] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name:'', code:'', credit:'', targetGrade:'AA', instructor:'' })
  const [loading, setLoading] = useState(false)

  useEffect(() => { loadCourses() }, [])
  useEffect(() => { if (selected) loadDetail(selected._id) }, [selected])

  async function loadCourses() {
    try {
      const data = await api.get('/courses')
      setCourses(data)
      if (data.length > 0) setSelected(data[0])
    } catch(e) { console.error(e) }
  }

  async function loadDetail(courseId) {
    try {
      const examsData = await api.get('/exams')
      setExams(examsData.filter(e => e.course?._id === courseId || e.course === courseId))
      setNotes([]) // notlar sayfası yapılınca bağlanacak
    } catch(e) { console.error(e) }
  }

  async function addCourse() {
    if (!form.name || !form.credit) return
    setLoading(true)
    try {
      const COLORS = ['#6c63ff','#01b574','#ffb547','#ee5d50','#a78bfa','#39b8ff']
      const color = COLORS[courses.length % COLORS.length]
      const data = await api.post('/courses', {
        name: form.name, code: form.code,
        credit: Number(form.credit),
        targetGrade: form.targetGrade,
        instructor: form.instructor,
        color,
      })
      setCourses(c => [data.course, ...c])
      setSelected(data.course)
      setShowAdd(false)
      setForm({ name:'', code:'', credit:'', targetGrade:'AA', instructor:'' })
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function deleteCourse(id) {
    if (!confirm('Bu dersi silmek istediğine emin misin?')) return
    try {
      await api.delete(`/courses/${id}`)
      const remaining = courses.filter(c => c._id !== id)
      setCourses(remaining)
      setSelected(remaining[0] || null)
    } catch(e) { console.error(e) }
  }

  const upcoming = exams.filter(e => {
    if (!e.examDate) return false
    const days = Math.ceil((new Date(e.examDate) - new Date()) / 86400000)
    return days >= 0 && days <= 30
  }).sort((a,b) => new Date(a.examDate) - new Date(b.examDate))

  const daysLeft = d => Math.ceil((new Date(d) - new Date()) / 86400000)
  const typeLabel = { midterm:'Vize', final:'Final', quiz:'Quiz', homework:'Ödev', project:'Proje', other:'Diğer' }
  const urgColor = d => d <= 2 ? '#ee5d50' : d <= 5 ? '#ffb547' : '#01b574'
  const urgBg    = d => d <= 2 ? '#fef2f2' : d <= 5 ? '#fff6e9' : '#f0fdf4'
  const set = k => e => setForm(f => ({...f, [k]: e.target.value}))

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
          <div key={item.path} style={{...s.navItem, ...(item.path==='/courses'?s.navActive:{})}} onClick={() => navigate(item.path)}>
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
            <div style={s.pageTitle}>Derslerim</div>
            <div style={s.pageSub}>{courses.length} ders kayıtlı</div>
          </div>
          <div style={{display:'flex', gap:10, alignItems:'center'}}>
            <button style={s.addBtn} onClick={() => setShowAdd(true)}>+ Ders Ekle</button>
            <div style={s.iconBtn} onClick={() => { logout(); navigate('/login') }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#9ca3af">
                <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div style={s.content}>
          {courses.length === 0 ? (
            <div style={s.emptyFull}>
  <div style={{fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:6}}>Henüz ders eklenmedi</div>
  <div style={{fontSize:13, color:'#9ca3af', marginBottom:20}}>İlk dersini ekleyerek başla</div>
  <button style={s.addBtn} onClick={() => setShowAdd(true)}>+ İlk Dersi Ekle</button>
</div>
          ) : (
            <div style={s.layout}>

              {/* SOL — ders listesi */}
              <div style={s.leftPanel}>
                <div style={{fontSize:10, fontWeight:700, color:'#9ca3af', textTransform:'uppercase', letterSpacing:'.07em', marginBottom:10}}>
                  {courses.length} Ders
                </div>
                <div style={{display:'flex', flexDirection:'column', gap:6}}>
                  {courses.map(c => (
                    <div
                      key={c._id}
                      onClick={() => setSelected(c)}
                      style={{
                        ...s.courseItem,
                        ...(selected?._id === c._id ? {
                          background: c.color || '#6c63ff',
                          boxShadow: `0 4px 16px ${c.color || '#6c63ff'}40`,
                          border: `0.5px solid transparent`,
                        } : {})
                      }}
                    >
                      <div style={{width:8, height:8, borderRadius:'50%', background: selected?._id===c._id ? 'rgba(255,255,255,.6)' : (c.color||'#6c63ff'), flexShrink:0}} />
                      <div style={{flex:1, minWidth:0}}>
                        <div style={{fontSize:13, fontWeight:700, color: selected?._id===c._id ? '#fff' : '#1e1b4b', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{c.name}</div>
                        <div style={{fontSize:10, color: selected?._id===c._id ? 'rgba(255,255,255,.65)' : '#9ca3af', marginTop:1}}>{c.code||'—'} · {c.credit} kredi</div>
                      </div>
                      <div style={{fontSize:10, fontWeight:700, background: selected?._id===c._id ? 'rgba(255,255,255,.2)' : '#ede9fe', color: selected?._id===c._id ? '#fff' : '#6c63ff', padding:'2px 7px', borderRadius:6, flexShrink:0}}>{c.targetGrade}</div>
                    </div>
                  ))}
                  <div
                    onClick={() => setShowAdd(true)}
                    style={{border:'1.5px dashed #d1d5db', borderRadius:12, padding:'10px', textAlign:'center', cursor:'pointer', color:'#9ca3af', fontSize:12, marginTop:4}}
                  >
                    + Yeni Ders
                  </div>
                </div>
              </div>

              {/* SAĞ — detay */}
              {selected && (
                <div style={s.detail}>

                  {/* Ders başlık bandı */}
                  <div style={{...s.detailBanner, background: selected.color || '#6c63ff'}}>
                    <div style={{flex:1}}>
                      <div style={{fontSize:22, fontWeight:800, color:'#fff'}}>{selected.name}</div>
                      <div style={{fontSize:12, color:'rgba(255,255,255,.7)', marginTop:4}}>
                        {[selected.code, selected.credit+' Kredi', selected.instructor].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <div style={{display:'flex', alignItems:'center', gap:10}}>
                      <div style={{background:'rgba(255,255,255,.2)', color:'#fff', fontWeight:700, fontSize:14, padding:'5px 16px', borderRadius:10}}>
                        Hedef: {selected.targetGrade}
                      </div>
                      <button
                        onClick={() => deleteCourse(selected._id)}
                        style={{background:'rgba(0,0,0,.2)', color:'#fff', border:'none', borderRadius:8, padding:'6px 14px', fontSize:12, fontWeight:600, cursor:'pointer'}}
                      >
                        Sil
                      </button>
                    </div>
                  </div>

                  {/* İki kolon */}
                  <div style={s.detailGrid}>

                    {/* Yaklaşan */}
                    <div style={s.detailSection}>
                      <div style={s.sectionTitle}>Yaklaşan Etkinlikler</div>
                      {upcoming.length === 0
                        ? <div style={s.emptySmall}>Bu ders için yaklaşan etkinlik yok</div>
                        : upcoming.map(e => {
                          const days = daysLeft(e.examDate)
                          return (
                            <div key={e._id} style={{background: urgBg(days), borderRadius:10, padding:'10px 14px', marginBottom:8, borderLeft:`3px solid ${urgColor(days)}`}}>
                              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                                <div style={{fontSize:13, fontWeight:700, color:'#1e1b4b'}}>{e.title}</div>
                                <div style={{fontSize:11, fontWeight:700, color: urgColor(days)}}>{days===0 ? 'Bugün' : `${days} gün`}</div>
                              </div>
                              <div style={{fontSize:11, color:'#9ca3af', marginTop:2}}>{typeLabel[e.type]||e.type}</div>
                            </div>
                          )
                        })
                      }
                    </div>

                    {/* Notlar */}
                    <div style={{...s.detailSection, borderLeft:'0.5px solid #f0eeff'}}>
                      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14}}>
                        <div style={s.sectionTitle}>Notlarım</div>
                        <span onClick={() => navigate('/notes')} style={{fontSize:11, color:'#6c63ff', fontWeight:600, cursor:'pointer'}}>
                          Tümünü Gör →
                        </span>
                      </div>
                      {notes.length === 0
                        ? (
                          <div style={{textAlign:'center', paddingTop:20}}>
                            <div style={{fontSize:12, color:'#9ca3af', marginBottom:10}}>Bu derse ait not yok</div>
                            <button onClick={() => navigate('/notes')} style={{background:'#f5f3ff', color:'#6c63ff', border:'none', borderRadius:8, padding:'7px 16px', fontSize:12, fontWeight:600, cursor:'pointer'}}>
                              Not Ekle →
                            </button>
                          </div>
                        )
                        : notes.slice(0,5).map(n => (
                          <div key={n._id} onClick={() => navigate('/notes')} style={{display:'flex', alignItems:'center', gap:10, padding:'9px 0', borderBottom:'0.5px solid #f5f3ff', cursor:'pointer'}}>
                            <div style={{width:28, height:28, borderRadius:8, background:'#f5f3ff', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="#a78bfa">
                                <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
                              </svg>
                            </div>
                            <div style={{flex:1, minWidth:0}}>
                              <div style={{fontSize:12, fontWeight:600, color:'#1e1b4b', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{n.title}</div>
                              <div style={{fontSize:10, color:'#9ca3af', marginTop:1}}>{new Date(n.createdAt).toLocaleDateString('tr-TR',{day:'numeric',month:'short'})}</div>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* MODAL */}
      {showAdd && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4}}>Yeni Ders Ekle</div>
            <div style={{fontSize:13, color:'#9ca3af', marginBottom:20}}>Ders bilgilerini doldur</div>

            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12}}>
              <div>
                <label style={s.label}>Ders Adı *</label>
                <input style={s.inp} placeholder="örn: Veri Yapıları" value={form.name} onChange={set('name')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
              <div>
                <label style={s.label}>Ders Kodu</label>
                <input style={s.inp} placeholder="örn: CS301" value={form.code} onChange={set('code')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
            </div>

            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:12}}>
              <div>
                <label style={s.label}>Kredi *</label>
                <input style={s.inp} type="number" placeholder="3" min="1" max="10" value={form.credit} onChange={set('credit')}
                  onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
              </div>
              <div>
                <label style={s.label}>Hedef Not</label>
                <select style={s.inp} value={form.targetGrade} onChange={set('targetGrade')}>
                  {['AA','BA','BB','CB','CC','DC','DD'].map(g => <option key={g}>{g}</option>)}
                </select>
              </div>
            </div>

            <div style={{marginBottom:20}}>
              <label style={s.label}>Öğretim Görevlisi</label>
              <input style={s.inp} placeholder="örn: Prof. Dr. Yılmaz" value={form.instructor} onChange={set('instructor')}
                onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
            </div>

            <div style={{display:'flex', gap:10}}>
              <button onClick={addCourse} disabled={loading} style={{flex:1, padding:12, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer', opacity:loading?.7:1}}>
                {loading ? 'Ekleniyor...' : 'Ders Ekle'}
              </button>
              <button onClick={() => setShowAdd(false)} style={{flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer'}}>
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
  root: {display:'flex', minHeight:'100vh', fontFamily:"'Segoe UI', system-ui, sans-serif", background:'#f5f3ff'},
  sidebar: {width:200, background:'#fff', borderRight:'0.5px solid #ede9fe', padding:'20px 12px', display:'flex', flexDirection:'column', gap:2, flexShrink:0},
  logoRow: {display:'flex', alignItems:'center', gap:8, marginBottom:20, padding:'0 4px'},
  logoBox: {width:32, height:32, borderRadius:10, background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center'},
  logoText: {fontSize:15, fontWeight:800, color:'#1e1b4b'},
  navLabel: {fontSize:9, fontWeight:700, color:'#c4b5fd', letterSpacing:'.08em', textTransform:'uppercase', padding:'0 8px', marginBottom:4, marginTop:4},
  navItem: {padding:'8px 12px', fontSize:13, color:'#9ca3af', borderRadius:8, cursor:'pointer'},
  navActive: {background:'#6c63ff', color:'#fff', fontWeight:600},
  userChip: {marginTop:'auto', background:'#f5f3ff', borderRadius:10, padding:'8px 10px', display:'flex', alignItems:'center', gap:8},
  avatar: {width:30, height:30, borderRadius:'50%', background:'#6c63ff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700, color:'#fff', flexShrink:0},
  userName: {fontSize:12, fontWeight:600, color:'#1e1b4b'},
  userRole: {fontSize:10, color:'#9ca3af'},
  main: {flex:1, display:'flex', flexDirection:'column', minWidth:0},
  topbar: {background:'#fff', borderBottom:'0.5px solid #ede9fe', padding:'14px 20px', display:'flex', alignItems:'center', justifyContent:'space-between'},
  pageTitle: {fontSize:20, fontWeight:800, color:'#1e1b4b'},
  pageSub: {fontSize:12, color:'#9ca3af', marginTop:2},
  addBtn: {background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, padding:'8px 18px', fontSize:13, fontWeight:700, cursor:'pointer'},
  iconBtn: {width:34, height:34, background:'#f5f3ff', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', border:'0.5px solid #ede9fe', cursor:'pointer'},
  content: {flex:1, padding:20, overflow:'auto'},
  emptyFull: {display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:400},
  layout: {display:'grid', gridTemplateColumns:'220px 1fr', gap:16, minHeight:'calc(100vh - 120px)'},
  leftPanel: {display:'flex', flexDirection:'column'},
  courseItem: {display:'flex', alignItems:'center', gap:10, padding:'11px 13px', borderRadius:12, cursor:'pointer', background:'#fff', border:'0.5px solid #ede9fe', transition:'all .2s'},
  detail: {background:'#fff', borderRadius:16, border:'0.5px solid #ede9fe', overflow:'hidden', display:'flex', flexDirection:'column'},
  detailBanner: {padding:'20px 24px', display:'flex', alignItems:'center', gap:16},
  detailGrid: {display:'grid', gridTemplateColumns:'1fr 1fr', flex:1},
  detailSection: {padding:'20px 24px'},
  sectionTitle: {fontSize:14, fontWeight:700, color:'#1e1b4b', marginBottom:12},
  emptySmall: {fontSize:12, color:'#9ca3af', textAlign:'center', padding:'20px 0'},
  overlay: {position:'fixed', inset:0, background:'rgba(0,0,0,.4)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000},
  modal: {background:'#fff', borderRadius:20, padding:32, width:460, boxShadow:'0 20px 60px rgba(0,0,0,.15)'},
  label: {fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6},
  inp: {padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box'},
  }