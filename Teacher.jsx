import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, COLLEGE_GROUP } from '../hooks/useApp'
import { db } from '../lib/db'
import { useLiveShared } from '../lib/useLive'
import { Empty, Toast, timeAgo, fileSize } from '../components/UI'
import { Megaphone, UploadCloud, Trash2, FileText, Loader2, ChevronRight, BookOpenCheck } from 'lucide-react'

export default function Teacher() {
  const { user, profile, canUpload } = useApp()
  const { data: materials } = useLiveShared('materials', { order: '-createdAt', limit: 300 })
  const { data: notices } = useLiveShared('notices', { order: '-createdAt', limit: 50 })
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Notice')
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)
  const [toast, setToast] = useState(null)

  const flash = (msg, err) => { setToast({ msg, type: err ? 'err' : 'ok' }); setTimeout(() => setToast(null), 2600) }

  const mine = useMemo(
    () => (materials || []).filter((m) => m._createdBy === user?.id || m.authorId === user?.id),
    [materials, user?.id],
  )

  const post = async () => {
    if (title.trim().length < 3 || body.trim().length < 3) return flash('Add a title and message', true)
    setPosting(true)
    try {
      await db.insertShared(
        'notices',
        { title: title.trim(), body: body.trim(), category, author: profile?.name || 'Faculty' },
        undefined,
        { groupId: COLLEGE_GROUP, visibleTo: 'public' },
      )
      setTitle(''); setBody('')
      flash('Notice posted to all students')
    } catch (e) {
      flash(e.message || 'Could not post — teacher access needed', true)
    } finally { setPosting(false) }
  }

  const remove = async (m) => {
    if (!window.confirm(`Delete "${m.title}"?`)) return
    try { await db.deleteShared('materials', m.id); flash('Deleted') } catch (e) { flash(e.message || 'Failed', true) }
  }

  if (!canUpload) {
    return (
      <div className="max-w-3xl mx-auto px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 2rem)' }}>
        <Empty icon={BookOpenCheck} title="Teachers only" text="This dashboard is for approved faculty accounts." />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <h1 className="font-display font-bold text-[21px]">Teacher dashboard</h1>
      <p className="text-[12.5px] text-[var(--muted)] mt-0.5">{profile?.subject ? `${profile.subject} faculty` : 'Faculty'} · publish notes and announcements</p>

      <div className="grid grid-cols-2 gap-2.5 mt-4">
        <Link to="/study?upload=1" className="card p-4 active:scale-[0.99] transition">
          <div className="w-10 h-10 rounded-xl grid place-items-center bg-indigo-500/10 text-indigo-500">
            <UploadCloud size={19} />
          </div>
          <p className="font-display font-semibold text-[13.5px] mt-2">Upload material</p>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">PDF notes, papers, videos</p>
        </Link>
        <div className="card p-4">
          <div className="w-10 h-10 rounded-xl grid place-items-center bg-purple-500/10 text-purple-500">
            <FileText size={19} />
          </div>
          <p className="font-display font-semibold text-[13.5px] mt-2">{mine.length} uploads</p>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">Published by you</p>
        </div>
      </div>

      <div className="card p-4 mt-4">
        <div className="flex items-center gap-2">
          <Megaphone size={17} className="text-[var(--primary)]" />
          <p className="font-display font-semibold text-[14px]">Post a notice</p>
        </div>
        <input className="input mt-3" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        <select className="input mt-2" value={category} onChange={(e) => setCategory(e.target.value)}>
          {['Notice', 'Exam', 'Assignment', 'Holiday', 'Event', 'Urgent'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <textarea className="input mt-2 resize-none" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message for your students…" />
        <button className="btn btn-primary w-full mt-3" disabled={posting} onClick={post}>
          {posting ? <Loader2 size={16} className="animate-spin" /> : 'Publish to students'}
        </button>
      </div>

      <div className="flex items-center justify-between mt-5 mb-2.5">
        <h2 className="font-display font-bold text-[15px]">Your uploads</h2>
        <Link to="/study" className="text-[12px] font-semibold text-[var(--primary)] flex items-center gap-0.5">
          All material <ChevronRight size={14} />
        </Link>
      </div>

      <div className="space-y-2">
        {mine.map((m) => (
          <div key={m.id} className="card p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl grid place-items-center shrink-0" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              <FileText size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display font-semibold text-[13px] truncate">{m.title}</p>
              <p className="text-[11px] text-[var(--muted)] truncate">
                {m.subject} · {m.type || 'Notes'} · {m.size ? fileSize(m.size) : 'link'} · {timeAgo(m.createdAt)}
              </p>
            </div>
            <button onClick={() => remove(m)} className="p-2 rounded-lg text-red-500" aria-label="Delete">
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {mine.length === 0 && (
          <div className="card-flat p-5 text-center">
            <p className="text-[12.5px] text-[var(--muted)]">No uploads yet. Publish your first set of notes.</p>
          </div>
        )}
      </div>

      <div className="mt-5">
        <h2 className="font-display font-bold text-[15px] mb-2.5">Recent notices</h2>
        <div className="space-y-2">
          {(notices || []).slice(0, 5).map((n) => (
            <div key={n.id} className="card-flat p-3.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--primary)]">{n.category || 'Notice'} · {timeAgo(n.createdAt)}</p>
              <p className="font-display font-semibold text-[13px] mt-1">{n.title}</p>
              <p className="text-[11.5px] text-[var(--muted)] mt-1 line-clamp-2">{n.body}</p>
            </div>
          ))}
        </div>
      </div>

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  )
}
