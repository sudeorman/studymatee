import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Topbar from '../components/Topbar'
import Sidebar from '../components/Sidebar'

// Not sistemi
const GRADE_MAP = {
  AA: 4.00, BA: 3.50, BB: 3.00, CB: 2.50,
  CC: 2.00, DC: 1.50, DD: 1.00, FD: 0.50,
  FF: 0.00, F: 0.00
}

// 100'lük puandan harf notu
function scoreToGrade(score) {
  if (score >= 82) return 'AA'
  if (score >= 74) return 'BA'
  if (score >= 65) return 'BB'
  if (score >= 58) return 'CB'
  if (score >= 50) return 'CC'
  if (score >= 40) return 'DC'
  if (score >= 35) return 'DD'
  if (score >= 25) return 'FD'
  return 'FF'
}

export default function Analytics() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [sessions, setSessions]     = useState([])
  const [todos, setTodos]           = useState([])
  const [courses, setCourses]       = useState([])
  const [exams, setExams]           = useState([])
  const [weeklyData, setWeeklyData] = useState([])
  const [period, setPeriod]         = useState('week')

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    try {
      const [s, c, w, t, e] = await Promise.all([
        api.get('/study-sessions'),
        api.get('/courses'),
        api.get('/study-sessions/weekly'),
        api.get('/todos'),
        api.get('/exams'),
      ])
      setSessions(s)
      setCourses(c)
      setWeeklyData(w)
      setTodos(t)
      setExams(e)
    } catch(e) { console.error(e) }
  }

  // Dönem filtresi
  const now = new Date()
  const filtered = sessions.filter(s => {
    const d = new Date(s.studyDate)
    if (period === 'week') {
      const monday = new Date(now)
      monday.setDate(now.getDate() - ((now.getDay()+6)%7))
      monday.setHours(0,0,0,0)
      return d >= monday
    }
    if (period === 'month') {
      return d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear()
    }
    return true
  })

  const totalMins  = filtered.reduce((a,s) => a+s.duration, 0)
  const totalHours = (totalMins/60).toFixed(1)
  const pomCount   = filtered.filter(s => s.mode==='pomodoro').length

  // Önceki hafta
  const prevMonday = new Date(now)
  prevMonday.setDate(now.getDate() - ((now.getDay()+6)%7) - 7)
  prevMonday.setHours(0,0,0,0)
  const prevSunday = new Date(prevMonday)
  prevSunday.setDate(prevMonday.getDate()+6)
  prevSunday.setHours(23,59,59,999)
  const prev2Monday = new Date(prevMonday)
  prev2Monday.setDate(prevMonday.getDate()-7)

  const thisWeekMins = weeklyData.reduce((a,d) => a+d.mins, 0)
  const prevWeekMins = sessions.filter(s => {
    const d = new Date(s.studyDate)
    return d>=prevMonday && d<=prevSunday
  }).reduce((a,s) => a+s.duration, 0)
  const prev2WeekMins = sessions.filter(s => {
    const d = new Date(s.studyDate)
    return d>=prev2Monday && d<prevMonday
  }).reduce((a,s) => a+s.duration, 0)

  const diff = thisWeekMins - prevWeekMins
  const maxWeekMins = Math.max(thisWeekMins, prevWeekMins, prev2WeekMins, 60)

  // Streak
  const streak = (() => {
    let count = 0
    const today = new Date(); today.setHours(0,0,0,0)
    for (let i=0; i<30; i++) {
      const d = new Date(today); d.setDate(today.getDate()-i); d.setHours(0,0,0,0)
      const end = new Date(d); end.setHours(23,59,59,999)
      const has = sessions.some(s => { const sd=new Date(s.studyDate); return sd>=d&&sd<=end })
      if (has) count++; else if (i>0) break
    }
    return count
  })()

  // Ders dağılımı
  const courseStats = courses.map(c => {
    const mins = filtered.filter(s => s.course?._id===c._id||s.course===c._id).reduce((a,s)=>a+s.duration,0)
    return { ...c, mins }
  }).filter(c=>c.mins>0).sort((a,b)=>b.mins-a.mins)
  const totalCourseMins = courseStats.reduce((a,c)=>a+c.mins,0)||1

  // Pasta grafik
  const CIRC = 2*Math.PI*40
  let offset = 0
  const slices = courseStats.map((c,i) => {
    const pct = c.mins/totalCourseMins
    const dash = pct*CIRC
    const gap  = CIRC-dash
    const slice = { ...c, dash, gap, offset, pct }
    offset += dash
    return slice
  })

  // Todo
  const doneTodos    = todos.filter(t=>t.done).length
  const pendingTodos = todos.filter(t=>!t.done).length
  const todoPct      = todos.length>0 ? Math.round((doneTodos/todos.length)*100) : 0
  const prioStats = ['high','mid','low'].map(p => {
    const total = todos.filter(t=>t.priority===p).length
    const done  = todos.filter(t=>t.priority===p&&t.done).length
    return { p, total, done, pct: total>0?Math.round((done/total)*100):0 }
  })
  const prioLabel = { high:'Yüksek', mid:'Orta', low:'Düşük' }
  const prioColor = { high:'#ee5d50', mid:'#ffb547', low:'#9ca3af' }

  // Isı haritası
  const heatMap = Array(30).fill(null).map((_,i) => {
    const d = new Date(now); d.setDate(now.getDate()-(29-i)); d.setHours(0,0,0,0)
    const end = new Date(d); end.setHours(23,59,59,999)
    const mins = sessions.filter(s => { const sd=new Date(s.studyDate); return sd>=d&&sd<=end }).reduce((a,s)=>a+s.duration,0)
    return { mins, date: new Date(d) }
  })
  const maxHeat = Math.max(...heatMap.map(h=>h.mins),1)
  const heatColor = mins => {
    if (mins===0) return '#ede9fe'
    const pct = mins/maxHeat
    if (pct<0.25) return '#c4b5fd'
    if (pct<0.5)  return '#a78bfa'
    if (pct<0.75) return '#7c67f5'
    return '#6c63ff'
  }

  const maxBar = Math.max(...weeklyData.map(d=>d.mins),60)
  const fmtH = m => m>=60 ? `${Math.floor(m/60)}s ${m%60>0?m%60+'dk':''}`.trim() : `${m}dk`

  // ── GANO HESAPLAMA ──────────────────────────────────────
  const ganoData = courses.map(course => {
    const courseExams = exams.filter(e =>
      e.course?._id === course._id || e.course === course._id
    ).filter(e => e.score !== null && e.score !== undefined)

    if (courseExams.length === 0) return { ...course, grade: null, gpa: null, avg: null }

    // Ağırlıklı ortalama hesapla
    const totalWeight = courseExams.reduce((a,e) => a+(e.weight||0), 0)
    let avg
    if (totalWeight > 0) {
      avg = courseExams.reduce((a,e) => a+(e.score*(e.weight||0)), 0) / totalWeight
    } else {
      avg = courseExams.reduce((a,e) => a+e.score, 0) / courseExams.length
    }

    const grade = scoreToGrade(Math.round(avg))
    const gpa   = GRADE_MAP[grade] ?? 0

    return { ...course, grade, gpa, avg: Math.round(avg) }
  }).filter(c => c.grade !== null)

  // GANO = Σ(kredi × katsayı) / Σ(kredi)
  const totalCredits = ganoData.reduce((a,c) => a+c.credit, 0)
  const gano = totalCredits > 0
    ? (ganoData.reduce((a,c) => a+(c.credit*c.gpa), 0) / totalCredits).toFixed(2)
    : null

  const gradeColor = g => {
    if (!g) return '#9ca3af'
    const gpa = GRADE_MAP[g] ?? 0
    if (gpa >= 3.5) return '#01b574'
    if (gpa >= 2.5) return '#6c63ff'
    if (gpa >= 1.5) return '#ffb547'
    return '#ee5d50'
  }

  return (
    <div style={s.root}>
      <Sidebar />
      <div style={s.main}>
        <Topbar title="Analizler" sub="Çalışma alışkanlıklarını ve performansını takip et" />

        <div style={s.content}>

          {/* Dönem filtresi */}
          <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:16 }}>
            <div style={{ display:'flex', gap:0, background:'#fff', borderRadius:9, padding:3, border:'0.5px solid #ede9fe' }}>
              {[
                { key:'week',  label:'Bu Hafta' },
                { key:'month', label:'Bu Ay' },
                { key:'all',   label:'Tümü' },
              ].map(p => (
                <div key={p.key} onClick={() => setPeriod(p.key)}
                  style={{ padding:'5px 14px', borderRadius:7, fontSize:12, fontWeight:600, cursor:'pointer', background:period===p.key?'#6c63ff':'transparent', color:period===p.key?'#fff':'#9ca3af', transition:'all .2s' }}>
                  {p.label}
                </div>
              ))}
            </div>
          </div>

          {/* STAT KARTLAR */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12, marginBottom:16 }}>
            <div style={{ background:'linear-gradient(135deg,#6c63ff,#a78bfa)', borderRadius:14, padding:16 }}>
              <div style={{ fontSize:10, color:'rgba(255,255,255,.7)', textTransform:'uppercase', fontWeight:600, marginBottom:4 }}>Toplam Çalışma</div>
              <div style={{ fontSize:26, fontWeight:800, color:'#fff' }}>{totalHours}s</div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,.6)', marginTop:2 }}>{diff>=0?'+':''}{fmtH(Math.abs(diff))} geçen haftadan</div>
            </div>
            <div style={s.statCard}>
              <div style={s.statLabel}>Pomodoro</div>
              <div style={s.statVal}>{pomCount}</div>
              <div style={s.statSub}>Tamamlanan oturum</div>
            </div>
            <div style={s.statCard}>
              <div style={s.statLabel}>Tamamlanan Görev</div>
              <div style={s.statVal}>{doneTodos}/{todos.length}</div>
              <div style={s.statSub}>%{todoPct} tamamlandı</div>
            </div>
            <div style={s.statCard}>
              <div style={s.statLabel}>Çalışma Serisi</div>
              <div style={s.statVal}>{streak} gün</div>
              <div style={s.statSub}>Kesintisiz</div>
            </div>
          </div>

          {/* GANO KARTI */}
          <div style={{ background:'#fff', borderRadius:14, padding:20, border:'0.5px solid #ede9fe', marginBottom:16 }}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16 }}>
              <div>
                <div style={{ fontSize:15, fontWeight:800, color:'#1e1b4b' }}>GANO Hesaplama</div>
                <div style={{ fontSize:12, color:'#9ca3af', marginTop:2 }}>Sınav sonuçlarına göre otomatik hesaplanır</div>
              </div>
              {gano && (
                <div style={{ textAlign:'center', background: parseFloat(gano)>=2.0?'#e6faf3':'#fef2f2', borderRadius:14, padding:'12px 24px' }}>
                  <div style={{ fontSize:11, color:'#9ca3af', marginBottom:4 }}>GANO</div>
                  <div style={{ fontSize:36, fontWeight:800, color: parseFloat(gano)>=3.5?'#01b574':parseFloat(gano)>=2.5?'#6c63ff':parseFloat(gano)>=2.0?'#ffb547':'#ee5d50' }}>
                    {gano}
                  </div>
                  <div style={{ fontSize:11, color:'#9ca3af', marginTop:2 }}>/ 4.00</div>
                </div>
              )}
            </div>

            {ganoData.length === 0 ? (
              <div style={{ textAlign:'center', padding:'24px', color:'#9ca3af', fontSize:13 }}>
                Sınav sonuçları girildiğinde GANO otomatik hesaplanacak
              </div>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {/* Tablo başlık */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 60px 80px 80px 80px', gap:8, padding:'6px 12px', background:'#f5f3ff', borderRadius:8 }}>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af' }}>Ders</div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textAlign:'center' }}>Kredi</div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textAlign:'center' }}>Ort. Puan</div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textAlign:'center' }}>Harf</div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9ca3af', textAlign:'center' }}>Katsayı</div>
                </div>
                {ganoData.map(c => (
                  <div key={c._id} style={{ display:'grid', gridTemplateColumns:'1fr 60px 80px 80px 80px', gap:8, padding:'10px 12px', background:'#fafafa', borderRadius:8, border:'0.5px solid #ede9fe', alignItems:'center' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <div style={{ width:8, height:8, borderRadius:'50%', background:c.color||'#6c63ff', flexShrink:0 }} />
                      <span style={{ fontSize:13, fontWeight:600, color:'#1e1b4b' }}>{c.name}</span>
                    </div>
                    <div style={{ fontSize:13, color:'#374151', textAlign:'center' }}>{c.credit}</div>
                    <div style={{ fontSize:13, fontWeight:600, color:'#374151', textAlign:'center' }}>{c.avg}</div>
                    <div style={{ textAlign:'center' }}>
                      <span style={{ background: gradeColor(c.grade)+'20', color:gradeColor(c.grade), fontSize:12, fontWeight:700, padding:'3px 10px', borderRadius:6 }}>
                        {c.grade}
                      </span>
                    </div>
                    <div style={{ fontSize:13, fontWeight:700, color:gradeColor(c.grade), textAlign:'center' }}>{GRADE_MAP[c.grade]?.toFixed(2)}</div>
                  </div>
                ))}

                {/* GANO özet */}
                <div style={{ display:'grid', gridTemplateColumns:'1fr 60px 80px 80px 80px', gap:8, padding:'10px 12px', background:'#f0eeff', borderRadius:8, alignItems:'center', marginTop:4 }}>
                  <div style={{ fontSize:13, fontWeight:800, color:'#1e1b4b' }}>TOPLAM / ORTALAMA</div>
                  <div style={{ fontSize:13, fontWeight:700, color:'#6c63ff', textAlign:'center' }}>{totalCredits}</div>
                  <div></div>
                  <div></div>
                  <div style={{ fontSize:15, fontWeight:800, color:'#6c63ff', textAlign:'center' }}>{gano}</div>
                </div>
              </div>
            )}
          </div>

          {/* ORTA GRID */}
          <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:12, marginBottom:12 }}>
            {/* Haftalık trend */}
            <div style={s.card}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
                <div style={s.cardTitle}>Haftalık Çalışma Trendi</div>
                <div style={{ fontSize:11, color:'#6c63ff', fontWeight:600 }}>
                  Ort: {weeklyData.length>0?fmtH(Math.round(thisWeekMins/7)):'0dk'}/gün
                </div>
              </div>
              <div style={{ display:'flex', alignItems:'flex-end', gap:8, height:90 }}>
                {weeklyData.map((d,i) => {
                  const h = maxBar>0?Math.max((d.mins/maxBar)*82,d.mins>0?4:0):0
                  const isToday = i===(new Date().getDay()===0?6:new Date().getDay()-1)
                  return (
                    <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
                      <div style={{ fontSize:8, color:isToday?'#6c63ff':'#9ca3af', fontWeight:isToday?700:400 }}>{d.mins>0?fmtH(d.mins):'—'}</div>
                      <div style={{ width:'100%', height:h||2, background:isToday?'#6c63ff':'#a78bfa', borderRadius:'4px 4px 0 0', opacity:isToday?1:.5 }} />
                      <span style={{ fontSize:9, color:isToday?'#6c63ff':'#9ca3af', fontWeight:isToday?700:400 }}>{d.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Ders dağılımı */}
            <div style={s.card}>
              <div style={{ ...s.cardTitle, marginBottom:14 }}>Ders Dağılımı</div>
              {courseStats.length===0
                ? <div style={{ fontSize:12, color:'#9ca3af', textAlign:'center', padding:'20px 0' }}>Henüz veri yok</div>
                : <>
                  <div style={{ display:'flex', justifyContent:'center', marginBottom:14 }}>
                    <svg width="110" height="110" viewBox="0 0 110 110">
                      {slices.map((sl,i) => (
                        <circle key={i} cx="55" cy="55" r="40" fill="none"
                          stroke={sl.color||`hsl(${i*60+240},70%,60%)`}
                          strokeWidth="20"
                          strokeDasharray={`${sl.dash} ${sl.gap}`}
                          strokeDashoffset={-sl.offset+CIRC/4}
                          transform="rotate(-90 55 55)"
                        />
                      ))}
                      <circle cx="55" cy="55" r="30" fill="white"/>
                      <text x="55" y="51" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1e1b4b">{fmtH(totalMins)}</text>
                      <text x="55" y="63" textAnchor="middle" fontSize="8" fill="#9ca3af">toplam</text>
                    </svg>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {courseStats.map(c => (
                      <div key={c._id} style={{ display:'flex', alignItems:'center', gap:7 }}>
                        <div style={{ width:8, height:8, borderRadius:2, background:c.color||'#6c63ff', flexShrink:0 }} />
                        <div style={{ fontSize:11, color:'#374151', flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.name}</div>
                        <div style={{ fontSize:11, fontWeight:700, color:c.color||'#6c63ff' }}>%{Math.round(c.mins/totalCourseMins*100)}</div>
                      </div>
                    ))}
                  </div>
                </>
              }
            </div>
          </div>

          {/* ALT GRID */}
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>

            {/* Görev tamamlama */}
            <div style={s.card}>
              <div style={{ ...s.cardTitle, marginBottom:14 }}>Görev Tamamlama</div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {prioStats.map(p => (
                  <div key={p.p}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                      <span style={{ fontSize:11, color:'#374151' }}>{prioLabel[p.p]} öncelik</span>
                      <span style={{ fontSize:11, fontWeight:700, color:prioColor[p.p] }}>{p.done}/{p.total}</span>
                    </div>
                    <div style={{ height:6, background:'#ede9fe', borderRadius:3, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${p.pct}%`, background:prioColor[p.p], borderRadius:3 }} />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:14, padding:'9px 12px', background:'#f5f3ff', borderRadius:9, textAlign:'center' }}>
                <span style={{ fontSize:12, fontWeight:700, color:'#6c63ff' }}>{doneTodos}/{todos.length} görev · %{todoPct}</span>
              </div>
            </div>

            {/* Isı haritası */}
            <div style={s.card}>
              <div style={{ ...s.cardTitle, marginBottom:12 }}>Çalışma Haritası</div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(10,1fr)', gap:3, marginBottom:8 }}>
                {heatMap.map((h,i) => (
                  <div key={i} title={`${h.date.toLocaleDateString('tr-TR')}: ${fmtH(h.mins)}`}
                    style={{ width:14, height:14, borderRadius:3, background:heatColor(h.mins), cursor:'default' }} />
                ))}
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:4, marginBottom:12 }}>
                <span style={{ fontSize:9, color:'#9ca3af' }}>Az</span>
                <div style={{ width:10, height:10, borderRadius:2, background:'#ede9fe' }} />
                <div style={{ width:10, height:10, borderRadius:2, background:'#c4b5fd' }} />
                <div style={{ width:10, height:10, borderRadius:2, background:'#a78bfa' }} />
                <div style={{ width:10, height:10, borderRadius:2, background:'#6c63ff' }} />
                <span style={{ fontSize:9, color:'#9ca3af' }}>Çok</span>
              </div>
              <div style={{ padding:'9px 12px', background:'#f5f3ff', borderRadius:9 }}>
                <div style={{ fontSize:15, fontWeight:800, color:'#1e1b4b' }}>{streak} gün</div>
                <div style={{ fontSize:10, color:'#9ca3af' }}>kesintisiz çalışma</div>
              </div>
            </div>

            {/* Haftalık karşılaştırma */}
            <div style={s.card}>
              <div style={{ ...s.cardTitle, marginBottom:14 }}>Haftalık Karşılaştırma</div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[
                  { label:'Bu hafta',    mins:thisWeekMins },
                  { label:'Geçen hafta', mins:prevWeekMins },
                  { label:'2 hafta önce', mins:prev2WeekMins },
                ].map((w,i) => (
                  <div key={i}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                      <span style={{ fontSize:11, color:'#374151' }}>{w.label}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:'#1e1b4b' }}>{fmtH(w.mins)}</span>
                    </div>
                    <div style={{ height:7, background:'#ede9fe', borderRadius:4, overflow:'hidden' }}>
                      <div style={{ height:'100%', width:`${(w.mins/maxWeekMins)*100}%`, background:i===0?'linear-gradient(90deg,#6c63ff,#a78bfa)':i===1?'#c4b5fd':'#ede9fe', borderRadius:4, border:i===2?'1px solid #c4b5fd':'none' }} />
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ marginTop:14, padding:'10px 12px', background:diff>=0?'#e6faf3':'#fef2f2', borderRadius:9 }}>
                <div style={{ fontSize:12, fontWeight:700, color:diff>=0?'#01b574':'#ee5d50' }}>
                  {diff>=0?'+':''}{fmtH(Math.abs(diff))} {diff>=0?'artış':'azalış'}
                </div>
                <div style={{ fontSize:10, color:'#9ca3af' }}>geçen haftaya göre</div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

const s = {
  root: { display:'flex', minHeight:'100vh', fontFamily:"'Segoe UI', system-ui, sans-serif", background:'#f5f3ff' },
  main: { flex:1, display:'flex', flexDirection:'column', minWidth:0 },
  content: { flex:1, padding:20, overflow:'auto' },
  statCard: { background:'#fff', borderRadius:14, padding:16, border:'0.5px solid #ede9fe' },
  statLabel: { fontSize:10, color:'#9ca3af', textTransform:'uppercase', fontWeight:600, marginBottom:4 },
  statVal: { fontSize:26, fontWeight:800, color:'#1e1b4b' },
  statSub: { fontSize:10, color:'#9ca3af', marginTop:2 },
  card: { background:'#fff', borderRadius:14, padding:16, border:'0.5px solid #ede9fe' },
  cardTitle: { fontSize:13, fontWeight:700, color:'#1e1b4b' },
}