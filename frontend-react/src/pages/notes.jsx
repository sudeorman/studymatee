import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'
import Sidebar from '../components/Sidebar'
import Topbar from '../components/Topbar'

export default function Notes() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [courses, setCourses]       = useState([])
  const [selected, setSelected]     = useState(null)
  const [notes, setNotes]           = useState([])
  const [pdfs, setPdfs]             = useState([])
  const [videos, setVideos]         = useState([])
  const [tab, setTab]               = useState('all')
  const [showNote, setShowNote]     = useState(false)
  const [showYT, setShowYT]         = useState(false)
  const [readNote, setReadNote]     = useState(null) // okuma modalı
  const [noteForm, setNoteForm]     = useState({ title:'', content:'' })
  const [ytForm, setYtForm]         = useState({ url:'', title:'' })
  const fileRef = useRef(null)

  useEffect(() => { loadCourses() }, [])
  useEffect(() => { if (selected) loadContent(selected._id) }, [selected])

  async function loadCourses() {
    try {
      const data = await api.get('/courses')
      setCourses(data)
      if (data.length > 0) setSelected(data[0])
    } catch(e) { console.error(e) }
  }

  function loadContent(courseId) {
    setNotes(JSON.parse(localStorage.getItem(`notes_${courseId}`) || '[]'))
    setPdfs(JSON.parse(localStorage.getItem(`pdfs_${courseId}`) || '[]'))
    setVideos(JSON.parse(localStorage.getItem(`videos_${courseId}`) || '[]'))
  }

  function saveNote() {
    if (!noteForm.title.trim() || !noteForm.content.trim()) return
    const newNote = { id:Date.now(), title:noteForm.title, content:noteForm.content, createdAt:new Date().toISOString() }
    const updated = [newNote, ...notes]
    setNotes(updated)
    localStorage.setItem(`notes_${selected._id}`, JSON.stringify(updated))
    setNoteForm({ title:'', content:'' })
    setShowNote(false)
  }

  function deleteNote(id) {
    const updated = notes.filter(n => n.id !== id)
    setNotes(updated)
    localStorage.setItem(`notes_${selected._id}`, JSON.stringify(updated))
    if (readNote?.id === id) setReadNote(null)
  }

  function handlePdf(e) {
    const file = e.target.files[0]
    if (!file) return
    const newPdf = { id:Date.now(), name:file.name, size:(file.size/1024/1024).toFixed(1)+'MB', url:URL.createObjectURL(file), createdAt:new Date().toISOString() }
    const updated = [newPdf, ...pdfs]
    setPdfs(updated)
    localStorage.setItem(`pdfs_${selected._id}`, JSON.stringify(updated))
  }

  function deletePdf(id) {
    const updated = pdfs.filter(p => p.id !== id)
    setPdfs(updated)
    localStorage.setItem(`pdfs_${selected._id}`, JSON.stringify(updated))
  }

  function getYouTubeId(url) {
    const match = url.match(/(?:youtu\.be\/|youtube\.com(?:\/embed\/|\/v\/|\/watch\?v=|\/watch\?.+&v=))([\w-]{11})/)
    return match ? match[1] : null
  }

  function saveVideo() {
    const ytId = getYouTubeId(ytForm.url)
    if (!ytId) { alert('Geçerli bir YouTube linki gir!'); return }
    const newVid = {
      id:Date.now(), title:ytForm.title||'YouTube Videosu',
      url:`https://www.youtube.com/watch?v=${ytId}`,
      thumb:`https://img.youtube.com/vi/${ytId}/mqdefault.jpg`,
      ytId, createdAt:new Date().toISOString()
    }
    const updated = [newVid, ...videos]
    setVideos(updated)
    localStorage.setItem(`videos_${selected._id}`, JSON.stringify(updated))
    setYtForm({ url:'', title:'' })
    setShowYT(false)
  }

  function deleteVideo(id) {
    const updated = videos.filter(v => v.id !== id)
    setVideos(updated)
    localStorage.setItem(`videos_${selected._id}`, JSON.stringify(updated))
  }

  const fmtDate = d => {
    const diff = Math.floor((new Date() - new Date(d)) / 86400000)
    if (diff === 0) return 'Bugün'
    if (diff === 1) return 'Dün'
    if (diff < 7)  return `${diff} gün önce`
    return new Date(d).toLocaleDateString('tr-TR', { day:'numeric', month:'short' })
  }

  const allItems = [
    ...notes.map(n  => ({ ...n, kind:'note'  })),
    ...pdfs.map(p   => ({ ...p, kind:'pdf'   })),
    ...videos.map(v => ({ ...v, kind:'video' })),
  ].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt))

  const filtered = tab==='all' ? allItems
    : tab==='notes'  ? allItems.filter(i => i.kind==='note')
    : tab==='pdfs'   ? allItems.filter(i => i.kind==='pdf')
    : allItems.filter(i => i.kind==='video')

  const totalCount = notes.length + pdfs.length + videos.length

  return (
    <div style={s.root}>
      <Sidebar />
      <div style={s.main}>
        <Topbar title="Notlarım" sub="PDF, not ve YouTube videolarını derslerine göre düzenle" />

        <div style={s.content}>
          <div style={s.layout}>

            {/* SOL — koyu ders paneli */}
            <div style={s.darkPanel}>
              <div style={{ fontSize:10, fontWeight:700, color:'rgba(255,255,255,.3)', textTransform:'uppercase', letterSpacing:'.08em', marginBottom:12 }}>Derslerim</div>
              <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                {courses.length === 0 && (
                  <div style={{ fontSize:12, color:'rgba(255,255,255,.3)', textAlign:'center', padding:'20px 0' }}>Önce ders ekle</div>
                )}
                {courses.map(c => {
                  const isSelected = selected?._id === c._id
                  const cNotes  = JSON.parse(localStorage.getItem(`notes_${c._id}`) || '[]').length
                  const cPdfs   = JSON.parse(localStorage.getItem(`pdfs_${c._id}`) || '[]').length
                  const cVideos = JSON.parse(localStorage.getItem(`videos_${c._id}`) || '[]').length
                  const total   = cNotes + cPdfs + cVideos
                  return (
                    <div key={c._id} onClick={() => setSelected(c)}
                      style={{ padding:'12px 13px', borderRadius:12, cursor:'pointer',
                        background: isSelected ? (c.color||'#6c63ff') : 'rgba(255,255,255,.06)',
                        border: isSelected ? 'none' : '0.5px solid rgba(255,255,255,.08)',
                        boxShadow: isSelected ? `0 4px 16px ${c.color||'#6c63ff'}50` : 'none',
                        transition:'all .2s' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:6 }}>
                        <div style={{ width:7, height:7, borderRadius:'50%', background: isSelected?'rgba(255,255,255,.6)':(c.color||'#6c63ff'), flexShrink:0 }} />
                        <div style={{ fontSize:12, fontWeight:700, color:'#fff', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.name}</div>
                      </div>
                      <div style={{ display:'flex', gap:5 }}>
                        {cNotes > 0  && <div style={{ background:'rgba(255,255,255,.15)', borderRadius:5, padding:'2px 7px', fontSize:9, color:'rgba(255,255,255,.8)' }}>{cNotes} not</div>}
                        {cPdfs > 0   && <div style={{ background:'rgba(255,255,255,.15)', borderRadius:5, padding:'2px 7px', fontSize:9, color:'rgba(255,255,255,.8)' }}>{cPdfs} PDF</div>}
                        {cVideos > 0 && <div style={{ background:'rgba(255,255,255,.15)', borderRadius:5, padding:'2px 7px', fontSize:9, color:'rgba(255,255,255,.8)' }}>{cVideos} video</div>}
                        {total === 0  && <div style={{ fontSize:9, color:'rgba(255,255,255,.3)' }}>Boş</div>}
                      </div>
                    </div>
                  )
                })}
              </div>
              <div onClick={() => navigate('/courses')}
                style={{ marginTop:'auto', paddingTop:14, borderTop:'0.5px solid rgba(255,255,255,.08)', fontSize:11, color:'rgba(255,255,255,.3)', textAlign:'center', cursor:'pointer' }}>
                Ders eklemek için → Derslerim
              </div>
            </div>

            {/* SAĞ — içerik */}
            {selected ? (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>

                {/* Başlık + butonlar */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
                  <div>
                    <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b' }}>{selected.name}</div>
                    <div style={{ fontSize:12, color:'#9ca3af', marginTop:2 }}>{notes.length} not · {pdfs.length} PDF · {videos.length} video</div>
                  </div>
                  <div style={{ display:'flex', gap:8 }}>
                    <button onClick={() => setShowNote(true)} style={s.outlineBtn}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#6c63ff"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 7V3.5L18.5 9H13z"/></svg>
                      Not Ekle
                    </button>
                    <button onClick={() => fileRef.current?.click()} style={{ ...s.outlineBtn, color:'#ee5d50', borderColor:'#fecaca' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#ee5d50"><path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                      PDF Yükle
                    </button>
                    <input ref={fileRef} type="file" accept=".pdf" style={{ display:'none' }} onChange={handlePdf} />
                    <button onClick={() => setShowYT(true)} style={{ ...s.outlineBtn, color:'#ee5d50', borderColor:'#fecaca' }}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="#ee5d50"><path d="M21.58 7.19c-.23-.86-.91-1.54-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42c-.86.23-1.54.91-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.91 1.54 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42c.86-.23 1.54-.91 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z"/></svg>
                      YouTube Ekle
                    </button>
                  </div>
                </div>

                {/* Tab filtresi */}
                <div style={{ display:'flex', gap:0, background:'#fff', borderRadius:10, padding:4, border:'0.5px solid #ede9fe', width:'fit-content' }}>
                  {[
                    { key:'all',    label:`Tümü (${totalCount})` },
                    { key:'notes',  label:`Notlar (${notes.length})` },
                    { key:'pdfs',   label:`PDF (${pdfs.length})` },
                    { key:'videos', label:`Videolar (${videos.length})` },
                  ].map(t => (
                    <div key={t.key} onClick={() => setTab(t.key)}
                      style={{ padding:'6px 14px', borderRadius:7, fontSize:12, fontWeight:600, cursor:'pointer',
                        background: tab===t.key?'#6c63ff':'transparent',
                        color: tab===t.key?'#fff':'#9ca3af', transition:'all .2s' }}>
                      {t.label}
                    </div>
                  ))}
                </div>

                {/* İçerik grid */}
                {filtered.length === 0 ? (
                  <div style={{ textAlign:'center', padding:'48px 0', color:'#9ca3af', fontSize:13 }}>
                    {tab==='all' ? 'Henüz içerik eklenmedi' : 'Bu kategoride içerik yok'}
                  </div>
                ) : (
                  <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
                    {filtered.map(item => {

                      // NOT KARTI
                      if (item.kind === 'note') return (
                        <div key={item.id} style={s.itemCard}>
                          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:10 }}>
                            <div style={s.iconWrap}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#6c63ff"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 7V3.5L18.5 9H13z"/></svg>
                            </div>
                            <span style={{ fontSize:10, background:'#ede9fe', color:'#6c63ff', padding:'2px 7px', borderRadius:5, fontWeight:600 }}>Not</span>
                            <button onClick={() => deleteNote(item.id)} style={{ marginLeft:'auto', background:'none', border:'none', color:'#e5e7eb', cursor:'pointer', fontSize:16, lineHeight:1, padding:0 }}>×</button>
                          </div>
                          <div style={{ fontSize:13, fontWeight:700, color:'#1e1b4b', marginBottom:6 }}>{item.title}</div>
                          <div style={{ fontSize:11, color:'#9ca3af', lineHeight:1.6, marginBottom:10,
                            display:'-webkit-box', WebkitLineClamp:3, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
                            {item.content}
                          </div>
                          <div style={{ fontSize:10, color:'#c4b5fd', marginBottom:10 }}>{fmtDate(item.createdAt)}</div>
                          {/* OKUMA BUTONU */}
                          <button
                            onClick={() => setReadNote(item)}
                            style={{ width:'100%', background:'#ede9fe', border:'none', borderRadius:8, padding:'8px', fontSize:12, fontWeight:600, color:'#6c63ff', cursor:'pointer' }}>
                            Okumak için tıkla →
                          </button>
                        </div>
                      )

                      // PDF KARTI
                      if (item.kind === 'pdf') return (
                        <div key={item.id} style={s.itemCard}>
                          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:10 }}>
                            <div style={{ ...s.iconWrap, background:'#fef2f2' }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#ee5d50"><path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>
                            </div>
                            <span style={{ fontSize:10, background:'#fef2f2', color:'#ee5d50', padding:'2px 7px', borderRadius:5, fontWeight:600 }}>PDF</span>
                            <button onClick={() => deletePdf(item.id)} style={{ marginLeft:'auto', background:'none', border:'none', color:'#e5e7eb', cursor:'pointer', fontSize:16, lineHeight:1, padding:0 }}>×</button>
                          </div>
                          <div style={{ fontSize:13, fontWeight:700, color:'#1e1b4b', marginBottom:4, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{item.name}</div>
                          <div style={{ fontSize:11, color:'#9ca3af', marginBottom:12 }}>{item.size}</div>
                          <a href={item.url} target="_blank" rel="noreferrer"
                            style={{ display:'block', background:'#fef2f2', borderRadius:8, padding:'7px', textAlign:'center', fontSize:11, fontWeight:600, color:'#ee5d50', textDecoration:'none' }}>
                            Aç / İndir
                          </a>
                        </div>
                      )

                      // VIDEO KARTI
                      if (item.kind === 'video') return (
                        <div key={item.id} style={s.itemCard}>
                          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:10 }}>
                            <div style={{ ...s.iconWrap, background:'#fef2f2' }}>
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="#ee5d50"><path d="M21.58 7.19c-.23-.86-.91-1.54-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.81.42c-.86.23-1.54.91-1.77 1.77C2 8.75 2 12 2 12s0 3.25.42 4.81c.23.86.91 1.54 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.81-.42c.86-.23 1.54-.91 1.77-1.77C22 15.25 22 12 22 12s0-3.25-.42-4.81zM10 15V9l5.2 3-5.2 3z"/></svg>
                            </div>
                            <span style={{ fontSize:10, background:'#fef2f2', color:'#ee5d50', padding:'2px 7px', borderRadius:5, fontWeight:600 }}>YouTube</span>
                            <button onClick={() => deleteVideo(item.id)} style={{ marginLeft:'auto', background:'none', border:'none', color:'#e5e7eb', cursor:'pointer', fontSize:16, lineHeight:1, padding:0 }}>×</button>
                          </div>
                          {item.thumb && (
                            <div style={{ borderRadius:8, overflow:'hidden', marginBottom:8, position:'relative', background:'#1e1b4b' }}>
                              <img src={item.thumb} alt="" style={{ width:'100%', height:80, objectFit:'cover', display:'block', opacity:.85 }} />
                              <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center' }}>
                                <div style={{ width:32, height:32, borderRadius:'50%', background:'rgba(0,0,0,.5)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
                                </div>
                              </div>
                            </div>
                          )}
                          <div style={{ fontSize:12, fontWeight:700, color:'#1e1b4b', marginBottom:8, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{item.title}</div>
                          <a href={item.url} target="_blank" rel="noreferrer"
                            style={{ display:'block', background:'#fef2f2', borderRadius:8, padding:'7px', textAlign:'center', fontSize:11, fontWeight:600, color:'#ee5d50', textDecoration:'none' }}>
                            YouTube'da Aç
                          </a>
                        </div>
                      )
                      return null
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center', flex:1, color:'#9ca3af', fontSize:13 }}>Ders seç</div>
            )}
          </div>
        </div>
      </div>

      {/* NOT OKUMA MODALI — tam ekran */}
      {readNote && (
        <div style={s.overlay} onClick={() => setReadNote(null)}>
          <div style={s.readModal} onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, paddingBottom:16, borderBottom:'0.5px solid #ede9fe' }}>
              <div>
                <div style={{ fontSize:20, fontWeight:800, color:'#1e1b4b' }}>{readNote.title}</div>
                <div style={{ fontSize:12, color:'#9ca3af', marginTop:4 }}>{selected?.name} · {fmtDate(readNote.createdAt)}</div>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                <button onClick={() => { deleteNote(readNote.id) }} style={{ background:'#fef2f2', color:'#ee5d50', border:'1px solid #fecaca', borderRadius:8, padding:'7px 14px', fontSize:12, fontWeight:600, cursor:'pointer' }}>Sil</button>
                <button onClick={() => setReadNote(null)} style={{ background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:8, padding:'7px 14px', fontSize:12, fontWeight:600, cursor:'pointer' }}>Kapat ×</button>
              </div>
            </div>
            <div style={{ fontSize:14, color:'#374151', lineHeight:1.8, whiteSpace:'pre-wrap', overflowY:'auto', flex:1 }}>
              {readNote.content}
            </div>
          </div>
        </div>
      )}

      {/* NOT EKLE MODALI — büyük */}
      {showNote && (
        <div style={s.overlay}>
          <div style={s.addNoteModal}>
            <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
              <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b' }}>Yeni Not</div>
              <button onClick={() => setShowNote(false)} style={{ background:'none', border:'none', fontSize:22, color:'#9ca3af', cursor:'pointer', lineHeight:1 }}>×</button>
            </div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20 }}>{selected?.name} dersi için not ekle</div>
            <div style={{ marginBottom:14 }}>
              <label style={s.label}>Başlık *</label>
              <input style={s.inp} placeholder="Not başlığı" value={noteForm.title}
                onChange={e => setNoteForm(f=>({...f,title:e.target.value}))}
                onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={s.label}>İçerik * <span style={{ fontSize:11, color:'#9ca3af', fontWeight:400 }}></span></label>
              <textarea
                style={{ ...s.inp, minHeight:320, resize:'vertical', fontFamily:"'Segoe UI', system-ui, sans-serif", lineHeight:1.7 }}
                placeholder="Notunu buraya yapıştır veya yaz..."
                value={noteForm.content}
                onChange={e => setNoteForm(f=>({...f,content:e.target.value}))}
                onFocus={e=>e.target.style.borderColor='#6c63ff'}
                onBlur={e=>e.target.style.borderColor='#ede9fe'}
                autoFocus
              />
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={saveNote} style={{ flex:1, padding:13, background:'#6c63ff', color:'#fff', border:'none', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>Kaydet</button>
              <button onClick={() => setShowNote(false)} style={{ flex:1, padding:13, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, fontSize:14, cursor:'pointer' }}>İptal</button>
            </div>
          </div>
        </div>
      )}

      {/* YOUTUBE EKLE MODALI */}
      {showYT && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <div style={{ fontSize:18, fontWeight:800, color:'#1e1b4b', marginBottom:4 }}>YouTube Video Ekle</div>
            <div style={{ fontSize:13, color:'#9ca3af', marginBottom:20 }}>YouTube linkini yapıştır</div>
            <div style={{ marginBottom:12 }}>
              <label style={s.label}>YouTube Linki *</label>
              <input style={s.inp} placeholder="https://youtube.com/watch?v=..."
                value={ytForm.url} onChange={e=>setYtForm(f=>({...f,url:e.target.value}))}
                onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
            </div>
            <div style={{ marginBottom:20 }}>
              <label style={s.label}>Başlık (isteğe bağlı)</label>
              <input style={s.inp} placeholder="Video başlığı..."
                value={ytForm.title} onChange={e=>setYtForm(f=>({...f,title:e.target.value}))}
                onFocus={e=>e.target.style.borderColor='#6c63ff'} onBlur={e=>e.target.style.borderColor='#ede9fe'} />
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={saveVideo} style={{ flex:1, padding:12, background:'#ee5d50', color:'#fff', border:'none', borderRadius:10, fontWeight:700, cursor:'pointer' }}>Ekle</button>
              <button onClick={() => setShowYT(false)} style={{ flex:1, padding:12, background:'#f5f3ff', color:'#9ca3af', border:'1px solid #ede9fe', borderRadius:10, fontWeight:700, cursor:'pointer' }}>İptal</button>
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
  layout: { display:'grid', gridTemplateColumns:'220px 1fr', gap:16, minHeight:'calc(100vh - 120px)' },
  darkPanel: { background:'#1e1b4b', borderRadius:16, padding:16, display:'flex', flexDirection:'column', gap:0 },
  outlineBtn: { display:'flex', alignItems:'center', gap:6, background:'#fff', border:'0.5px solid #ede9fe', borderRadius:9, padding:'7px 13px', fontSize:12, fontWeight:600, color:'#6c63ff', cursor:'pointer' },
  itemCard: { background:'#fff', borderRadius:14, padding:14, border:'0.5px solid #ede9fe' },
  iconWrap: { width:28, height:28, borderRadius:8, background:'#ede9fe', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  // Okuma modali — büyük
  readModal: { background:'#fff', borderRadius:20, padding:32, width:'min(780px, 92vw)', maxHeight:'85vh', display:'flex', flexDirection:'column', boxShadow:'0 20px 60px rgba(0,0,0,.2)' },
  // Not ekleme modali — geniş ve uzun
  addNoteModal: { background:'#fff', borderRadius:20, padding:32, width:'min(680px, 92vw)', boxShadow:'0 20px 60px rgba(0,0,0,.2)' },
  modal: { background:'#fff', borderRadius:20, padding:32, width:'min(440px, 92vw)', boxShadow:'0 20px 60px rgba(0,0,0,.15)' },
  label: { fontSize:12, fontWeight:600, color:'#374151', display:'block', marginBottom:6 },
  inp: { padding:'10px 12px', border:'1.5px solid #ede9fe', borderRadius:10, fontSize:13, color:'#1e1b4b', outline:'none', background:'#fafafa', width:'100%', boxSizing:'border-box' },
}