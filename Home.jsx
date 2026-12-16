import { Link, useNavigate } from 'react-router-dom'
import { useApp, COLLEGE_NAME } from '../hooks/useApp'
import { useLiveShared } from '../lib/useLive'
import { subjectsFor } from '../data/curriculum'
import { Avatar, timeAgo } from '../components/UI'
import {
  BookOpen, MessageCircle, CalendarDays, Sparkles, Bell, UploadCloud,
  ShieldHalf, ChevronRight, FileText, Clock, Gamepad2,
} from 'lucide-react'

const ACTIONS = [
  { to: '/study', icon: BookOpen, label: 'Study Material', sub: 'Notes & PDFs', tint: '#4f46e5' },
  { to: '/chat', icon: MessageCircle, label: 'Class Chat', sub: 'Groups & DMs', tint: '#9333ea' },
  { to: '/timetable', icon: CalendarDays, label: 'Timetable', sub: 'Weekly plan', tint: '#0ea5e9' },
  { to: '/quiz', icon: Sparkles, label: 'Quiz Game', sub: 'Practice', tint: '#f59e0b' },
  { to: '/chess', icon: Gamepad2, label: '3D Chess', sub: 'Play now', tint: '#6366f1' },
]

export default function Home() {
  const { user, profile, role, canUpload, isAdmin } = useApp()
  const { data: notices } = useLiveShared('notices', { order: '-createdAt', limit: 8 })
  const navigate = useNavigate()
  const subjects = profile ? subjectsFor(profile.stream, profile.combo) : []
  const pending = profile?.pendingRole && profile.pendingRole !== ''

  return (
    <div>
      <div className="hero-grad text-white px-5 pb-16 relative overflow-hidden" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.1rem)' }}>
        <div className="absolute -right-14 -top-8 w-48 h-48 rounded-full bg-white/10" />
        <div className="absolute left-24 top-16 w-16 h-16 rounded-full bg-white/[0.07]" />
        <div className="relative max-w-5xl mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/65">{COLLEGE_NAME}</p>
              <h1 className="font-display font-bold text-[22px] leading-tight mt-1.5">
                Hello, {(profile?.name || user?.displayName || 'Student').split(' ')[0]} 👋
              </h1>
              <p className="text-[12.5px] text-white/75 mt-1">
                {role === 'admin' ? 'Administrator' : role === 'teacher' ? 'Faculty' : 'Student'}
                {profile?.year ? ` · ${profile.year === '2' ? '2nd' : '1st'} PUC` : ''}
                {profile?.combo ? ` · ${profile.combo}` : ''}
              </p>
            </div>
            <Link to="/profile" className="shrink-0">
              <div className="rounded-full ring-2 ring-white/30">
                <Avatar name={profile?.name || 'Student'} size={44} />
              </div>
            </Link>
          </div>

          {subjects.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto mt-4 -mx-1 px-1 pb-1">
              {subjects.map((s) => (
                <button
                  key={s}
                  onClick={() => navigate(`/study?subject=${encodeURIComponent(s)}`)}
                  className="shrink-0 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur text-[11.5px] font-semibold active:scale-95 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 -mt-11 pb-28 md:pb-10 relative">
        {pending && (
          <div className="card p-3.5 mb-3 flex items-center gap-3 anim-in" style={{ borderColor: '#f59e0b' }}>
            <Clock size={18} className="text-amber-500 shrink-0" />
            <p className="text-[12.5px] leading-snug">
              Your <b className="capitalize">{profile.pendingRole}</b> account is awaiting admin approval. You have student access meanwhile.
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {ACTIONS.map((a, i) => (
            <Link
              key={a.to}
              to={a.to}
              className="card p-3.5 active:scale-[0.98] transition anim-in"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div className="w-10 h-10 rounded-xl grid place-items-center mb-2.5" style={{ background: `${a.tint}1a`, color: a.tint }}>
                <a.icon size={20} />
              </div>
              <p className="font-display font-semibold text-[13.5px] leading-tight">{a.label}</p>
              <p className="text-[11px] text-[var(--muted)] mt-0.5">{a.sub}</p>
            </Link>
          ))}
        </div>

        {(canUpload || isAdmin) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-2.5">
            {canUpload && (
              <Link to="/teach" className="card p-4 flex items-center gap-3 active:scale-[0.99] transition">
                <div className="w-10 h-10 rounded-xl grid place-items-center bg-indigo-500/10 text-indigo-500">
                  <UploadCloud size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-display font-semibold text-[13.5px]">Teacher dashboard</p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">Upload & manage material</p>
                </div>
                <ChevronRight size={17} className="text-[var(--muted)]" />
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="card p-4 flex items-center gap-3 active:scale-[0.99] transition">
                <div className="w-10 h-10 rounded-xl grid place-items-center bg-purple-500/10 text-purple-500">
                  <ShieldHalf size={20} />
                </div>
                <div className="flex-1">
                  <p className="font-display font-semibold text-[13.5px]">Admin console</p>
                  <p className="text-[11px] text-[var(--muted)] mt-0.5">Accounts, roles & content</p>
                </div>
                <ChevronRight size={17} className="text-[var(--muted)]" />
              </Link>
            )}
          </div>
        )}

        <div className="flex items-center justify-between mt-6 mb-2.5">
          <h2 className="font-display font-bold text-[15.5px] flex items-center gap-2">
            <Bell size={16} className="text-[var(--primary)]" /> Notices
          </h2>
          <span className="text-[11.5px] text-[var(--muted)]">{(notices || []).length} posted</span>
        </div>

        <div className="space-y-2.5">
          {(notices || []).slice(0, 4).map((n, i) => (
            <div key={n.id} className="card p-4 anim-in" style={{ animationDelay: `${i * 0.04}s` }}>
              <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--primary)]">
                <FileText size={12} />
                {n.category || 'Notice'}
                <span className="text-[var(--muted)] normal-case tracking-normal font-medium">· {timeAgo(n.createdAt)}</span>
              </div>
              <p className="font-display font-semibold text-[14px] mt-1.5">{n.title}</p>
              <p className="text-[12.5px] text-[var(--muted)] mt-1 leading-relaxed whitespace-pre-wrap">{n.body}</p>
              {n.author && <p className="text-[11px] text-[var(--muted)] mt-2">— {n.author}</p>}
            </div>
          ))}
          {(notices || []).length === 0 && (
            <div className="card-flat p-5 text-center">
              <p className="text-[13px] text-[var(--muted)]">No notices yet. Teachers can post announcements from their dashboard.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
