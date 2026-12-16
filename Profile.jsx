import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, COLLEGE_NAME, COLLEGE_GROUP } from '../hooks/useApp'
import { db } from '../lib/db'
import { download } from '../lib/download'
import { storage } from '../lib/storage'
import { YEARS, STREAMS, subjectsFor } from '../data/curriculum'
import { Avatar, Sheet, Toast, fileSize } from '../components/UI'
import InstallAppRow from '../components/InstallApp'
import {
  Moon, Sun, LogOut, Bookmark, Download, Phone, Pencil, ShieldCheck,
  GraduationCap, ChevronRight, Loader2, ExternalLink, Trash2, UserCheck,
} from 'lucide-react'

export default function Profile() {
  const { user, profile, role, isOwner, canManage, openPeople, dark, toggleDark, loadProfile, signOut } = useApp()
  const [marks, setMarks] = useState([])
  const [editOpen, setEditOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [name, setName] = useState(profile?.name || '')
  const [year, setYear] = useState(profile?.year || '1')
  const [stream, setStream] = useState(profile?.stream || 'Science')
  const [combo, setCombo] = useState(profile?.combo || 'PCMB')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    setName(profile?.name || '')
    setYear(profile?.year || '1')
    setStream(profile?.stream || 'Science')
    setCombo(profile?.combo || 'PCMB')
  }, [profile?.id])

  useEffect(() => {
    if (!user) return
    ;(async () => {
      try {
        const rows = await db.select('bookmarks')
        setMarks(rows)
      } catch {}
      try {
        const c = await db.getShared('contacts', user.id)
        if (c?.phone) setPhone(c.phone)
      } catch {}
    })()
  }, [user?.id])

  const flash = (msg, err) => { setToast({ msg, type: err ? 'err' : 'ok' }); setTimeout(() => setToast(null), 2400) }

  const saveProfile = async () => {
    if (name.trim().length < 3) return flash('Name is too short', true)
    setBusy(true)
    try {
      await db.updateShared('profiles', user.id, {
        name: name.trim(),
        year,
        stream,
        combo: stream === 'Science' ? combo : stream,
      })
      if (phone.trim() && /^[6-9]\d{9}$/.test(phone.trim())) {
        await db.upsertShared('contacts', { userId: user.id, phone: phone.trim() }, user.id, {
          groupId: COLLEGE_GROUP,
          visibleTo: 'creator-and-admin',
        })
      }
      await loadProfile()
      setEditOpen(false)
      flash('Profile updated')
    } catch (e) { flash(e.message || 'Update failed', true) } finally { setBusy(false) }
  }

  const removeMark = async (m) => {
    try {
      await db.delete('bookmarks', m.id)
      setMarks(marks.filter((x) => x.id !== m.id))
    } catch { flash('Could not remove', true) }
  }

  const masked = phone ? `+91 ${phone.slice(0, 2)}****${phone.slice(-4)}` : 'Not added'

  return (
    <div className="max-w-3xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <div className="card p-5 flex items-center gap-4 anim-in">
        <Avatar name={profile?.name || 'Student'} size={62} />
        <div className="flex-1 min-w-0">
          <p className="font-display font-bold text-[17px] truncate">{profile?.name || user?.displayName || 'Student'}</p>
          <p className="text-[12px] text-[var(--muted)] truncate">{masked}</p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
              {role}
            </span>
            {profile?.year && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
                {profile.year === '2' ? '2nd' : '1st'} PUC · {profile.combo || profile.stream}
              </span>
            )}
            {isOwner && (
              <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(34,197,94,0.12)', color: '#16a34a' }}>
                App owner
              </span>
            )}
          </div>
        </div>
        <button onClick={() => setEditOpen(true)} className="p-2.5 rounded-xl" style={{ background: 'var(--surface-2)' }} aria-label="Edit profile">
          <Pencil size={16} />
        </button>
      </div>

      {profile?.pendingRole && role === 'student' && (
        <div className="card p-3.5 mt-3 flex items-center gap-2.5" style={{ borderColor: '#f59e0b' }}>
          <ShieldCheck size={17} className="text-amber-500" />
          <p className="text-[12px] leading-snug">Your <b className="capitalize">{profile.pendingRole}</b> request is pending admin approval.</p>
        </div>
      )}

      <div className="card mt-3 overflow-hidden">
        <div className="flex items-center gap-3 p-4 border-b" style={{ borderColor: 'var(--line)' }}>
          <Phone size={17} className="text-[var(--muted)]" />
          <div className="flex-1">
            <p className="text-[13px] font-semibold">Mobile number</p>
            <p className="text-[11.5px] text-[var(--muted)] mt-0.5">{masked} · visible to admins only</p>
          </div>
        </div>
        {canManage && (
          <button onClick={openPeople} className="w-full flex items-center gap-3 p-4 border-b active:opacity-70" style={{ borderColor: 'var(--line)' }}>
            <UserCheck size={17} className="text-[var(--muted)]" />
            <div className="flex-1 text-left">
              <p className="text-[13px] font-semibold">Manage students</p>
              <p className="text-[11.5px] text-[var(--muted)] mt-0.5">Approve registrations, fix names, reset logins</p>
            </div>
            <ChevronRight size={16} className="text-[var(--muted)]" />
          </button>
        )}
        <InstallAppRow />
        <button onClick={toggleDark} className="w-full flex items-center gap-3 p-4 border-b active:opacity-70" style={{ borderColor: 'var(--line)' }}>
          {dark ? <Moon size={17} className="text-[var(--muted)]" /> : <Sun size={17} className="text-[var(--muted)]" />}
          <div className="flex-1 text-left">
            <p className="text-[13px] font-semibold">Dark mode</p>
            <p className="text-[11.5px] text-[var(--muted)] mt-0.5">{dark ? 'On' : 'Off'} — also follows your setting on this device</p>
          </div>
          <div className="w-11 h-6 rounded-full p-0.5 transition" style={{ background: dark ? 'var(--primary)' : 'var(--surface-2)' }}>
            <div className="w-5 h-5 rounded-full bg-white transition-transform" style={{ transform: dark ? 'translateX(20px)' : 'translateX(0)' }} />
          </div>
        </button>
        {profile && (
          <div className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">Subjects</p>
            <div className="flex flex-wrap gap-1.5">
              {subjectsFor(profile.stream, profile.combo).map((s) => (
                <span key={s} className="text-[11.5px] font-medium px-2.5 py-1 rounded-full" style={{ background: 'var(--surface-2)', color: 'var(--text)' }}>{s}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-5 mb-2.5">
        <Bookmark size={16} className="text-[var(--primary)]" />
        <h2 className="font-display font-bold text-[15px]">Bookmarked material</h2>
        <span className="text-[11.5px] text-[var(--muted)]">{marks.length}</span>
      </div>

      <div className="space-y-2">
        {marks.map((m) => (
          <div key={m.id} className="card p-3.5 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-display font-semibold text-[13.5px] truncate">{m.title || 'Material'}</p>
              <p className="text-[11.5px] text-[var(--muted)] truncate">{m.subject || 'Saved'}</p>
            </div>
            <button onClick={() => window.open(m.url, '_blank')} className="p-2 rounded-lg" style={{ background: 'var(--surface-2)' }} aria-label="Open">
              <ExternalLink size={15} />
            </button>
            <button onClick={() => download.saveFile(m.url, `${m.title || 'material'}.pdf`).catch(() => flash('Download failed', true))} className="p-2 rounded-lg" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }} aria-label="Download">
              <Download size={15} />
            </button>
            <button onClick={() => removeMark(m)} className="p-2 rounded-lg" style={{ color: 'var(--muted)' }} aria-label="Remove">
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        {marks.length === 0 && (
          <div className="card-flat p-5 text-center">
            <p className="text-[12.5px] text-[var(--muted)]">Bookmark notes from Study Material to find them here.</p>
            <Link to="/study" className="btn btn-soft mt-3 !py-2 !text-[12.5px]">Browse material <ChevronRight size={14} /></Link>
          </div>
        )}
      </div>

      <button onClick={signOut} className="btn btn-danger w-full mt-5">
        <LogOut size={16} /> Sign out
      </button>
      <p className="text-[11px] text-[var(--muted)] text-center mt-3 flex items-center justify-center gap-1.5">
        <GraduationCap size={12} /> {COLLEGE_NAME}
      </p>

      <Sheet open={editOpen} onClose={() => setEditOpen(false)} title="Edit profile">
        <div className="space-y-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Name</p>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Mobile number (+91)</p>
            <input className="input" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="98765 43210" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">PUC year</p>
              <select className="input" value={year} onChange={(e) => setYear(e.target.value)}>
                {YEARS.map((y) => <option key={y.key} value={y.key}>{y.label}</option>)}
              </select>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Stream</p>
              <select className="input" value={stream} onChange={(e) => { setStream(e.target.value); setCombo(e.target.value === 'Science' ? 'PCMB' : e.target.value) }}>
                {STREAMS.map((s) => <option key={s.key} value={s.key}>{s.key}</option>)}
              </select>
            </div>
          </div>
          {stream === 'Science' && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5">Combination</p>
              <select className="input" value={combo} onChange={(e) => setCombo(e.target.value)}>
                <option value="PCMB">PCMB</option>
                <option value="PCMC">PCMC</option>
              </select>
            </div>
          )}
          <button className="btn btn-primary w-full" disabled={busy} onClick={saveProfile}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : 'Save changes'}
          </button>
        </div>
      </Sheet>

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  )
}
