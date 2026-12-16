import { useEffect, useMemo, useState } from 'react'
import { useApp, COLLEGE_GROUP, COLLEGE_NAME } from '../hooks/useApp'
import { db } from '../lib/db'
import { social } from '../lib/social'
import { useLiveShared } from '../lib/useLive'
import { Avatar, Empty, Toast, timeAgo, Spinner } from '../components/UI'
import {
  ShieldHalf, Users, Megaphone, Flag, Check, X, Loader2, Trash2,
  Phone, GraduationCap, FileText, MessageCircle,
} from 'lucide-react'

export default function Admin() {
  const { user, isAdmin } = useApp()
  const [tab, setTab] = useState('accounts')
  const [members, setMembers] = useState({})
  const [phones, setPhones] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [toast, setToast] = useState(null)
  const [counts, setCounts] = useState({})
  const { data: profiles, loading: loadingProfiles } = useLiveShared('profiles', { limit: 300 })
  const { data: notices } = useLiveShared('notices', { order: '-createdAt', limit: 50 })
  const { data: reports } = useLiveShared('reports', { order: '-createdAt', limit: 50 })

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Notice')
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)

  const flash = (msg, err) => { setToast({ msg, type: err ? 'err' : 'ok' }); setTimeout(() => setToast(null), 2600) }

  const loadMembers = async () => {
    try {
      const list = await social.getGroupMembers(COLLEGE_GROUP)
      const map = {}
      ;(list || []).forEach((m) => { map[m.userId || m.id] = m.role })
      setMembers(map)
    } catch {}
    try {
      const rows = await db.selectShared('contacts')
      const map = {}
      ;(rows || []).forEach((r) => { if (r.userId) map[r.userId] = r.phone })
      setPhones(map)
    } catch {}
    try {
      const [m, n, r] = await Promise.all([
        db.countShared('materials'),
        db.countShared('notices'),
        db.countShared('reports'),
      ])
      setCounts({ materials: m, notices: n, reports: r })
    } catch {}
  }

  useEffect(() => { if (isAdmin) loadMembers() }, [isAdmin])

  const setRole = async (p, newRole) => {
    setBusyId(p.id)
    try {
      await social.setRole(COLLEGE_GROUP, p.userId, newRole)
      try {
        await db.updateShared('profiles', p.id, { role: newRole, pendingRole: '' })
      } catch {}
      setMembers((m) => ({ ...m, [p.userId]: newRole }))
      flash(`${p.name} is now ${newRole}`)
    } catch (e) {
      flash(e.message || 'Could not change role — only an admin can do this', true)
    } finally { setBusyId(null) }
  }

  const postNotice = async () => {
    if (title.trim().length < 3 || body.trim().length < 3) return flash('Add a title and message', true)
    setPosting(true)
    try {
      await db.insertShared(
        'notices',
        { title: title.trim(), body: body.trim(), category, author: 'College Office' },
        undefined,
        { groupId: COLLEGE_GROUP, visibleTo: 'public' },
      )
      setTitle(''); setBody('')
      flash('Notice published')
    } catch (e) { flash(e.message || 'Could not publish', true) } finally { setPosting(false) }
  }

  const deleteNotice = async (n) => {
    if (!window.confirm('Delete this notice?')) return
    try { await db.deleteShared('notices', n.id); flash('Notice deleted') } catch (e) { flash(e.message || 'Failed', true) }
  }

  const sorted = useMemo(() => {
    const rank = (r) => (r === 'owner' || r === 'admin' ? 0 : r === 'teacher' ? 1 : 2)
    return [...(profiles || [])].sort((a, b) => {
      const ra = rank(members[a.userId]); const rb = rank(members[b.userId])
      if (ra !== rb) return ra - rb
      return (a.name || '').localeCompare(b.name || '')
    })
  }, [profiles, members])

  const pending = sorted.filter((p) => p.pendingRole && p.pendingRole !== '' && members[p.userId] !== 'teacher' && members[p.userId] !== 'admin')

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 pb-28" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 2rem)' }}>
        <Empty icon={ShieldHalf} title="Admins only" text="This console is restricted to college administrators." />
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-xl grid place-items-center text-white" style={{ background: 'linear-gradient(135deg,#4f46e5,#9333ea)' }}>
          <ShieldHalf size={19} />
        </div>
        <div>
          <h1 className="font-display font-bold text-[20px]">Admin console</h1>
          <p className="text-[12px] text-[var(--muted)]">{COLLEGE_NAME}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mt-4">
        {[
          { k: 'Members', v: (profiles || []).length, icon: Users },
          { k: 'Materials', v: counts.materials ?? '—', icon: FileText },
          { k: 'Notices', v: (notices || []).length, icon: Megaphone },
        ].map((s) => (
          <div key={s.k} className="card p-3.5">
            <s.icon size={16} className="text-[var(--primary)]" />
            <p className="font-display font-bold text-[19px] mt-1.5">{s.v}</p>
            <p className="text-[11px] text-[var(--muted)]">{s.k}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1.5 p-1 rounded-2xl mt-4" style={{ background: 'var(--surface-2)' }}>
        {[
          { k: 'accounts', l: 'Accounts' },
          { k: 'notices', l: 'Notices' },
          { k: 'reports', l: `Reports${(reports || []).length ? ` (${reports.length})` : ''}` },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className="flex-1 py-2 rounded-xl text-[12.5px] font-semibold transition"
            style={{ background: tab === t.k ? 'var(--surface)' : 'transparent', color: tab === t.k ? 'var(--primary)' : 'var(--muted)' }}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'accounts' && (
        <div className="mt-4">
          {pending.length > 0 && (
            <div className="card p-3.5 mb-3" style={{ borderColor: '#f59e0b' }}>
              <p className="text-[12px] font-semibold text-amber-500 uppercase tracking-wider mb-2">Awaiting approval</p>
              <div className="space-y-2">
                {pending.map((p) => (
                  <div key={p.id} className="flex items-center gap-2.5">
                    <Avatar name={p.name} size={34} />
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-semibold truncate">{p.name}</p>
                      <p className="text-[11px] text-[var(--muted)]">Requested: {p.pendingRole}</p>
                    </div>
                    <button
                      onClick={() => setRole(p, p.pendingRole === 'admin' ? 'admin' : 'teacher')}
                      disabled={busyId === p.id}
                      className="btn btn-primary !py-1.5 !px-2.5 !text-[11.5px]"
                    >
                      {busyId === p.id ? <Loader2 size={13} className="animate-spin" /> : <><Check size={13} /> Approve</>}
                    </button>
                    <button onClick={() => setRole(p, 'student')} className="btn btn-ghost !py-1.5 !px-2.5 !text-[11.5px]">
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {loadingProfiles && <Spinner label="Loading accounts…" />}

          <div className="space-y-2">
            {sorted.map((p) => {
              const r = members[p.userId] || (p.userId === user?.id ? 'admin' : 'student')
              return (
                <div key={p.id} className="card p-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="font-display font-semibold text-[13.5px] truncate">{p.name}</p>
                      <p className="text-[11.5px] text-[var(--muted)] truncate">
                        {p.year ? `${p.year === '2' ? '2nd' : '1st'} PUC · ${p.combo || p.stream}` : p.subject ? `Teacher · ${p.subject}` : 'Member'}
                      </p>
                    </div>
                    <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-1 rounded-full shrink-0" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      {r}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-2.5">
                    <p className="text-[11px] text-[var(--muted)] flex items-center gap-1.5">
                      <Phone size={11} /> {phones[p.userId] ? `+91 ${phones[p.userId]}` : 'no number'}
                    </p>
                    <div className="flex gap-1.5">
                      {['student', 'teacher', 'admin'].filter((x) => x !== r).map((x) => (
                        <button
                          key={x}
                          onClick={() => setRole(p, x)}
                          disabled={busyId === p.id}
                          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg"
                          style={{ background: 'var(--surface-2)', color: 'var(--text)' }}
                        >
                          {busyId === p.id ? '…' : `→ ${x}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          {sorted.length === 0 && !loadingProfiles && (
            <Empty icon={Users} title="No accounts yet" text="Students and teachers appear here as they register." />
          )}
        </div>
      )}

      {tab === 'notices' && (
        <div className="mt-4">
          <div className="card p-4">
            <p className="font-display font-semibold text-[14px]">Post an announcement</p>
            <input className="input mt-3" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
            <select className="input mt-2" value={category} onChange={(e) => setCategory(e.target.value)}>
              {['Notice', 'Exam', 'Holiday', 'Event', 'Result', 'Urgent'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <textarea className="input mt-2 resize-none" rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message for students…" />
            <button className="btn btn-primary w-full mt-3" disabled={posting} onClick={postNotice}>
              {posting ? <Loader2 size={16} className="animate-spin" /> : <><Megaphone size={15} /> Publish notice</>}
            </button>
          </div>

          <div className="space-y-2 mt-3">
            {(notices || []).map((n) => (
              <div key={n.id} className="card p-3.5">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--primary)]">{n.category || 'Notice'} · {timeAgo(n.createdAt)}</p>
                    <p className="font-display font-semibold text-[13.5px] mt-1">{n.title}</p>
                    <p className="text-[12px] text-[var(--muted)] mt-1 leading-relaxed whitespace-pre-wrap">{n.body}</p>
                  </div>
                  <button onClick={() => deleteNotice(n)} className="p-2 rounded-lg" style={{ color: '#ef4444' }} aria-label="Delete">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
            {(notices || []).length === 0 && <Empty icon={Megaphone} title="No notices" text="Publish your first announcement above." />}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="mt-4 space-y-2">
          {(reports || []).map((r) => (
            <div key={r.id} className="card p-3.5">
              <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-wider text-red-500">
                <Flag size={12} /> {r.roomType} · {timeAgo(r.createdAt)}
              </div>
              <p className="font-display font-semibold text-[13.5px] mt-1.5">{r.roomName}</p>
              <p className="text-[12px] text-[var(--muted)] mt-1 leading-relaxed">{r.reason}</p>
              <p className="text-[11px] text-[var(--muted)] mt-1.5">Reported by {r.reporterName || 'member'}</p>
            </div>
          ))}
          {(reports || []).length === 0 && <Empty icon={Flag} title="No reports" text="Reports raised by members appear here." />}
        </div>
      )}

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  )
}
