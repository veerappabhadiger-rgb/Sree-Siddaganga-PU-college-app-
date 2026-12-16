import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApp, COLLEGE_GROUP } from '../hooks/useApp'
import { db } from '../lib/db'
import { storage } from '../lib/storage'
import { download } from '../lib/download'
import { useLiveShared } from '../lib/useLive'
import { subjectsFor, MATERIAL_TYPES, YEARS } from '../data/curriculum'
import { Sheet, Spinner, Empty, timeAgo, fileSize, Toast } from '../components/UI'
import Book3D from '../components/Book3D'
import {
  Search, UploadCloud, FileText, Download, Bookmark, BookmarkCheck, Trash2,
  Video, X, Loader2, ExternalLink, BookOpen, GraduationCap, Eye,
} from 'lucide-react'

const COMBOS = ['PCMB', 'PCMC', 'Commerce', 'Arts']
const streamOf = (c) => (c === 'PCMB' || c === 'PCMC' ? 'Science' : c)
const TYPE_ICON = { Video: Video, Notes: BookOpen, 'Question Paper': FileText, 'Model Paper': FileText, Assignment: FileText, Other: FileText }

export default function Materials() {
  const { user, profile, canUpload, isAdmin } = useApp()
  const [params, setParams] = useSearchParams()
  const { data: materials, loading } = useLiveShared('materials', { order: '-createdAt', limit: 300 })

  const defaultCombo = profile?.combo || (profile?.stream === 'Science' ? 'PCMB' : profile?.stream || 'PCMB')
  const [year, setYear] = useState(profile?.year || '1')
  const [combo, setCombo] = useState(defaultCombo)
  const [subject, setSubject] = useState(params.get('subject') || 'All')
  const [type, setType] = useState('All')
  const [q, setQ] = useState('')
  const [openUpload, setOpenUpload] = useState(params.get('upload') === '1')
  const [viewer, setViewer] = useState(null)
  const [marks, setMarks] = useState([])
  const [toast, setToast] = useState(null)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => { if (params.get('subject')) setSubject(params.get('subject')) }, [params.get('subject')])

  const loadMarks = async () => {
    try { const rows = await db.select('bookmarks'); setMarks(rows.map((r) => r.materialId)) } catch {}
  }
  useEffect(() => { if (user) loadMarks() }, [user?.id])

  const subjects = subjectsFor(streamOf(combo), combo)

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return (materials || []).filter((m) => {
      if (m.year && m.year !== year) return false
      if (m.combo && m.combo !== combo) return false
      if (subject !== 'All' && m.subject !== subject) return false
      if (type !== 'All' && m.type !== type) return false
      if (ql) {
        const hay = `${m.title || ''} ${m.chapter || ''} ${m.subject || ''} ${m.author || ''}`.toLowerCase()
        if (!hay.includes(ql)) return false
      }
      return true
    })
  }, [materials, year, combo, subject, type, q])

  const flash = (msg, err) => { setToast({ msg, type: err ? 'err' : 'ok' }); setTimeout(() => setToast(null), 2600) }

  const toggleMark = async (m) => {
    try {
      if (marks.includes(m.id)) {
        await db.delete('bookmarks', m.id)
        setMarks(marks.filter((x) => x !== m.id))
      } else {
        await db.upsert('bookmarks', { materialId: m.id, title: m.title, subject: m.subject, url: m.url }, m.id)
        setMarks([...marks, m.id])
        flash('Bookmarked')
      }
    } catch (e) { flash('Could not save bookmark', true) }
  }

  const save = async (m) => {
    setBusyId(m.id)
    try {
      await download.saveFile(m.url, `${m.title || 'material'}.pdf`)
      flash('Saved to your device')
    } catch (e) {
      flash('Download failed — open it and save from there.', true)
    } finally { setBusyId(null) }
  }

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.title}"? Students will no longer see it.`)) return
    try {
      await db.deleteShared('materials', m.id)
      flash('Material deleted')
      if (viewer?.id === m.id) setViewer(null)
    } catch (e) { flash(e.message || 'Delete failed', true) }
  }

  return (
    <div
      className="max-w-5xl mx-auto px-3.5 md:px-6 pb-28 md:pb-10"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)',
        minHeight: '100%',
        background: 'linear-gradient(180deg, #eeebfd 0%, #f5f3ff 22%, var(--bg) 55%)',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h1 className="font-display font-extrabold text-[23px] md:text-[26px] tracking-[-0.5px]">Study Material</h1>
          <p className="text-[12.5px] text-[var(--muted)] mt-0.5">Notes, question papers & assignments</p>
        </div>
        {canUpload && (
          <button onClick={() => setOpenUpload(true)} className="btn btn-primary !py-2.5 !px-3.5 text-[13px]">
            <UploadCloud size={16} /> Upload
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-2xl px-3.5 mb-3" style={{ background: 'var(--surface-2)' }}>
        <Search size={16} className="text-[var(--muted)]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, chapter, subject…"
          className="flex-1 bg-transparent outline-none py-3 text-[13.5px]"
          style={{ color: 'var(--text)' }}
        />
        {q && <button onClick={() => setQ('')}><X size={15} className="text-[var(--muted)]" /></button>}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2">
        {YEARS.map((y) => (
          <button key={y.key} className="chip" data-active={year === y.key} onClick={() => setYear(y.key)}>{y.label}</button>
        ))}
        <span className="w-px shrink-0" style={{ background: 'var(--line)' }} />
        {COMBOS.map((c) => (
          <button key={c} className="chip" data-active={combo === c} onClick={() => { setCombo(c); setSubject('All') }}>{c}</button>
        ))}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-2">
        <button className="chip" data-active={subject === 'All'} onClick={() => setSubject('All')}>All subjects</button>
        {subjects.map((s) => (
          <button key={s} className="chip" data-active={subject === s} onClick={() => setSubject(s)}>{s}</button>
        ))}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-3">
        <button className="chip" data-active={type === 'All'} onClick={() => setType('All')}>All types</button>
        {MATERIAL_TYPES.map((t) => (
          <button key={t} className="chip" data-active={type === t} onClick={() => setType(t)}>{t}</button>
        ))}
      </div>

      {loading && <Spinner label="Loading materials…" />}

      {!loading && list.length === 0 && (
        <Empty
          icon={GraduationCap}
          title="Nothing here yet"
          text={canUpload ? 'Upload the first notes or question paper for this selection.' : 'Your teachers have not uploaded material for this selection yet.'}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
        {list.map((m, i) => {
          const marked = marks.includes(m.id)
          return (
            <div
              key={m.id}
              className="card-book anim-in relative rounded-[26px] p-3 md:p-3.5 flex flex-col"
              style={{
                background: 'var(--surface)',
                border: '1px solid rgba(18,21,46,0.05)',
                boxShadow: '0 16px 34px -22px rgba(40,28,120,0.5)',
                animationDelay: `${Math.min(i, 8) * 0.03}s`,
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="shrink-0 rounded-[20px] grid place-items-center overflow-hidden"
                  style={{
                    width: 92,
                    height: 108,
                    background: 'linear-gradient(155deg,#e9e5fe 0%,#f4f2ff 70%,#eee9fe 100%)',
                  }}
                >
                  <Book3D subject={m.subject} title={m.title} type={m.type} />
                </div>

                <div className="flex-1 min-w-0 pt-0.5 pr-7">
                  <p className="font-display font-bold text-[15.5px] md:text-[16.5px] leading-[1.25] tracking-[-0.2px]" style={{ color: 'var(--text)' }}>
                    {m.title}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--muted)' }}>
                    <GraduationCap size={14} className="shrink-0" style={{ color: 'var(--primary)' }} />
                    <span className="truncate">
                      {m.year ? `${m.year === '2' ? '2nd' : '1st'} PUC` : 'PUC'}{m.combo ? ` · ${m.combo}` : ''}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[12px] font-medium" style={{ color: 'var(--muted)' }}>
                    <FileText size={14} className="shrink-0" style={{ color: 'var(--primary)' }} />
                    <span className="truncate">
                      {m.size ? `${fileSize(m.size)} · ` : ''}{timeAgo(m.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold truncate" style={{ color: 'var(--primary)' }}>
                    {m.subject}{m.chapter ? ` · ${m.chapter}` : ''}
                  </p>
                </div>

                <button
                  onClick={() => toggleMark(m)}
                  className="absolute top-3 right-3 p-1.5 rounded-xl transition active:scale-90"
                  style={{ color: marked ? 'var(--primary)' : '#3b3f6b' }}
                  aria-label="Bookmark"
                >
                  {marked ? <BookmarkCheck size={19} strokeWidth={2.2} /> : <Bookmark size={19} strokeWidth={2.1} />}
                </button>
              </div>

              <div className="flex items-center gap-2 mt-3">
                <button
                  onClick={() => setViewer(m)}
                  className="flex-1 h-[42px] rounded-[16px] flex items-center justify-center gap-2 font-display font-semibold text-[13.5px] transition active:scale-[0.97]"
                  style={{ background: '#eceAFE', color: 'var(--primary)' }}
                >
                  <Eye size={16} strokeWidth={2.2} /> Open
                </button>
                <button
                  onClick={() => save(m)}
                  disabled={busyId === m.id}
                  className="flex-1 h-[42px] rounded-[16px] flex items-center justify-center gap-2 font-display font-semibold text-[13.5px] text-white transition active:scale-[0.97] disabled:opacity-70"
                  style={{ background: 'linear-gradient(115deg,#4f46e5,#8b2ef7)', boxShadow: '0 10px 22px -12px rgba(124,45,246,0.95)' }}
                >
                  {busyId === m.id
                    ? <Loader2 size={16} className="animate-spin" />
                    : <><Download size={16} strokeWidth={2.4} /> Download</>}
                </button>
                {(isAdmin || m._createdBy === user?.id) && (
                  <button
                    onClick={() => remove(m)}
                    className="h-[42px] w-[42px] rounded-[16px] grid place-items-center transition active:scale-95"
                    style={{ background: 'rgba(239,68,68,0.10)', color: '#ef4444' }}
                    aria-label="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <UploadSheet
        open={openUpload}
        onClose={() => { setOpenUpload(false); params.delete('upload'); setParams(params) }}
        profile={profile}
        onDone={() => { setOpenUpload(false); flash('Uploaded — students can see it now') }}
        onError={(m) => flash(m, true)}
      />

      {viewer && (
        <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--bg)' }}>
          <div className="flex items-center gap-2 px-4 border-b" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.6rem)', paddingBottom: '0.6rem', borderColor: 'var(--line)' }}>
            <div className="flex-1 min-w-0">
              <p className="font-display font-semibold text-[14px] truncate">{viewer.title}</p>
              <p className="text-[11px] text-[var(--muted)] truncate">{viewer.subject} · {viewer.type || 'Notes'}</p>
            </div>
            <button onClick={() => save(viewer)} className="p-2 rounded-xl" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }} aria-label="Download">
              <Download size={17} />
            </button>
            <button onClick={() => setViewer(null)} className="p-2 rounded-xl" style={{ background: 'var(--surface-2)' }} aria-label="Close">
              <X size={17} />
            </button>
          </div>
          <iframe title={viewer.title} src={viewer.url} className="flex-1 w-full" style={{ border: 'none', background: '#fff' }} />
        </div>
      )}

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  )
}

function UploadSheet({ open, onClose, profile, onDone, onError }) {
  const [file, setFile] = useState(null)
  const [link, setLink] = useState('')
  const [title, setTitle] = useState('')
  const [chapter, setChapter] = useState('')
  const [year, setYear] = useState(profile?.year || '1')
  const [combo, setCombo] = useState(profile?.combo || (profile?.stream === 'Science' ? 'PCMB' : profile?.stream || 'PCMB'))
  const [type, setType] = useState('Notes')
  const [subject, setSubject] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const { user, profile: me } = useApp()

  const subjects = subjectsFor(streamOf(combo), combo)

  useEffect(() => {
    if (!subject && subjects.length) setSubject(subjects[0])
  }, [combo])

  const submit = async () => {
    setErr('')
    if (title.trim().length < 3) return setErr('Enter a title.')
    if (!subject) return setErr('Pick a subject.')
    if (type === 'Video') {
      if (!/^https?:\/\//.test(link.trim())) return setErr('Paste a valid video link (https://…).')
    } else if (!file) {
      return setErr('Choose a PDF file.')
    } else if (file.size > 25 * 1024 * 1024) {
      return setErr('File is larger than 25 MB.')
    }
    setBusy(true)
    try {
      let url = link.trim()
      let size = 0
      if (type !== 'Video') {
        const res = await storage.upload(file, file.name, { private: true })
        url = res.url
        size = file.size
      }
      await db.insertShared(
        'materials',
        {
          title: title.trim(),
          chapter: chapter.trim(),
          year,
          combo,
          stream: streamOf(combo),
          subject,
          type,
          url,
          size,
          author: me?.name || user?.displayName || 'Faculty',
          authorId: user?.id || null,
        },
        undefined,
        { groupId: COLLEGE_GROUP, visibleTo: 'group' },
      )
      setFile(null); setLink(''); setTitle(''); setChapter('')
      onDone()
    } catch (e) {
      setErr(e.message || 'Upload failed. Please try again.')
      onError && onError(e.message || 'Upload failed')
    } finally { setBusy(false) }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Upload study material">
      <div className="space-y-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Title</p>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Laws of Motion — Notes" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">PUC year</p>
            <select className="input" value={year} onChange={(e) => setYear(e.target.value)}>
              {YEARS.map((y) => <option key={y.key} value={y.key}>{y.label}</option>)}
            </select>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Stream / combo</p>
            <select className="input" value={combo} onChange={(e) => { setCombo(e.target.value); setSubject('') }}>
              {COMBOS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Subject</p>
            <select className="input" value={subject} onChange={(e) => setSubject(e.target.value)}>
              {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Type</p>
            <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
              {MATERIAL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Chapter (optional)</p>
          <input className="input" value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Chapter 5" />
        </div>

        {type === 'Video' ? (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Video link</p>
            <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://youtu.be/…" />
            <p className="text-[11px] text-[var(--muted)] mt-1.5">Paste a YouTube or Drive link. Students open it in the app.</p>
          </div>
        ) : (
          <label className="block rounded-2xl border border-dashed p-4 text-center cursor-pointer" style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}>
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f) }}
            />
            <UploadCloud size={22} className="mx-auto text-[var(--primary)]" />
            <p className="text-[12.5px] font-semibold mt-1.5">{file ? file.name : 'Tap to choose a PDF'}</p>
            <p className="text-[11px] text-[var(--muted)] mt-0.5">{file ? fileSize(file.size) : 'PDF up to 25 MB'}</p>
          </label>
        )}

        {err && <p className="text-[12px] text-red-500">{err}</p>}

        <button className="btn btn-primary w-full" disabled={busy} onClick={submit}>
          {busy ? <><Loader2 size={16} className="animate-spin" /> Uploading…</> : 'Publish to students'}
        </button>
        <p className="text-[11px] text-[var(--muted)] text-center leading-relaxed">
          Only teachers and admins can publish. Students can view and download.
        </p>
      </div>
    </Sheet>
  )
}
