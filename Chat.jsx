import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp, classGroupId } from '../hooks/useApp'
import { getReads } from '../hooks/reads'
import { messaging } from '../lib/messaging'
import { useLiveShared } from '../lib/useLive'
import { CLASS_GROUPS } from '../data/curriculum'
import { Avatar, Empty, timeAgo, Spinner } from '../components/UI'
import { MessageCircle, Search, Users, ChevronRight, ShieldAlert } from 'lucide-react'

export default function Chat() {
  const { user } = useApp()
  const navigate = useNavigate()
  const [tab, setTab] = useState('groups')
  const [channels, setChannels] = useState(null)
  const [reads, setReads] = useState({})
  const [q, setQ] = useState('')
  const { data: recent } = useLiveShared('class_messages', { order: '-createdAt', limit: 200 })
  const { data: profiles } = useLiveShared('profiles', { limit: 200 })

  useEffect(() => { setReads(getReads()) }, [recent?.length])

  useEffect(() => {
    if (!user) return
    let alive = true
    ;(async () => {
      try {
        const chans = await messaging.getChannels()
        if (alive) setChannels(chans || [])
      } catch {
        if (alive) setChannels([])
      }
    })()
    return () => { alive = false }
  }, [user?.id])

  const lastByGroup = useMemo(() => {
    const map = {}
    ;(recent || []).forEach((m) => { if (m.groupKey && !map[m.groupKey]) map[m.groupKey] = m })
    return map
  }, [recent])

  const unreadFor = (key) => {
    const last = reads[classGroupId(key)]
    const rows = (recent || []).filter((m) => m.groupKey === key && m.senderId !== user?.id)
    return last ? rows.filter((m) => m.createdAt > last).length : rows.length
  }

  const others = (profiles || []).filter((p) => p.userId !== user?.id)
  const filteredPeople = others.filter((p) =>
    !q.trim() || (p.name || '').toLowerCase().includes(q.trim().toLowerCase()))

  const openDM = async (person) => {
    try {
      const ch = await messaging.createDM(person.userId)
      navigate(`/chat/d/${ch.id}`)
    } catch (e) {
      alert(e.message || 'Could not open chat')
    }
  }

  const dmChannels = (channels || []).filter((c) => c.otherUser || c.type === 'dm')
  const shownGroups = CLASS_GROUPS.filter((g) => !q.trim() || g.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="max-w-4xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <h1 className="font-display font-bold text-[21px]">Chat</h1>
      <p className="text-[12.5px] text-[var(--muted)] mt-0.5">Class groups and private messages — college members only</p>

      <div className="flex items-center gap-2 rounded-2xl px-3.5 mt-4 mb-3" style={{ background: 'var(--surface-2)' }}>
        <Search size={16} className="text-[var(--muted)]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={tab === 'groups' ? 'Search groups…' : 'Search classmates & teachers…'}
          className="flex-1 bg-transparent outline-none py-3 text-[13.5px]"
          style={{ color: 'var(--text)' }}
        />
      </div>

      <div className="flex gap-1.5 p-1 rounded-2xl mb-4" style={{ background: 'var(--surface-2)' }}>
        {[{ k: 'groups', l: 'Groups' }, { k: 'direct', l: 'Direct messages' }].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className="flex-1 py-2 rounded-xl text-[13px] font-semibold transition"
            style={{ background: tab === t.k ? 'var(--surface)' : 'transparent', color: tab === t.k ? 'var(--primary)' : 'var(--muted)' }}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === 'groups' && (
        <div className="space-y-2.5">
          {shownGroups.map((g, i) => {
            const last = lastByGroup[g.key]
            const unread = unreadFor(g.key)
            return (
              <button
                key={g.key}
                onClick={() => navigate(`/chat/g/${g.key}`)}
                className="card w-full text-left p-3.5 flex items-center gap-3 active:scale-[0.99] transition anim-in"
                style={{ animationDelay: `${i * 0.04}s` }}
              >
                <div className="w-11 h-11 rounded-2xl grid place-items-center text-white shrink-0" style={{ background: g.color }}>
                  <Users size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-semibold text-[14px] truncate">{g.name}</p>
                    {last && <span className="text-[10.5px] text-[var(--muted)] shrink-0">{timeAgo(last.createdAt)}</span>}
                  </div>
                  <p className="text-[12px] text-[var(--muted)] truncate mt-0.5">
                    {last ? `${last.senderName ? last.senderName + ': ' : ''}${last.text || ''}` : g.desc}
                  </p>
                </div>
                {unread > 0 && (
                  <span className="min-w-[22px] h-[22px] px-1.5 rounded-full text-[11px] font-bold text-white grid place-items-center" style={{ background: '#22c55e' }}>
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </button>
            )
          })}
          <div className="card-flat p-3.5 flex items-start gap-2.5 mt-1">
            <ShieldAlert size={16} className="text-[var(--muted)] mt-0.5 shrink-0" />
            <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
              Group messages are visible only to members of that class group.
            </p>
          </div>
        </div>
      )}

      {tab === 'direct' && (
        <div className="space-y-2.5">
          {channels === null && <Spinner label="Loading conversations…" />}

          {dmChannels.length > 0 && (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] pt-1">Recent</p>
              {dmChannels.map((c) => {
                const other = c.otherUser || {}
                const name = other.displayName || 'Member'
                return (
                  <Link key={c.id} to={`/chat/d/${c.id}`} className="card p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
                    <Avatar name={name} size={42} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display font-semibold text-[14px] truncate">{name}</p>
                        <span className="text-[10.5px] text-[var(--muted)] shrink-0">{timeAgo(c.lastMessage?.createdAt || c.updatedAt)}</span>
                      </div>
                      <p className="text-[12px] text-[var(--muted)] truncate mt-0.5">{c.lastMessage?.content || 'No messages yet'}</p>
                    </div>
                    <ChevronRight size={16} className="text-[var(--muted)]" />
                  </Link>
                )
              })}
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] pt-3">College members</p>
            </>
          )}

          {filteredPeople.map((p) => (
            <button key={p.id} onClick={() => openDM(p)} className="card w-full text-left p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
              <Avatar name={p.name} size={42} />
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-[14px] truncate">{p.name}</p>
                <p className="text-[12px] text-[var(--muted)] truncate mt-0.5">
                  {p.role === 'teacher' ? 'Teacher' : p.role === 'admin' ? 'Admin' : 'Student'}
                  {p.year ? ` · ${p.year === '2' ? '2nd' : '1st'} PUC · ${p.combo || p.stream}` : ''}
                </p>
              </div>
              <ChevronRight size={17} className="text-[var(--muted)]" />
            </button>
          ))}

          {filteredPeople.length === 0 && channels !== null && (
            <Empty icon={MessageCircle} title="No members found" text="Only registered college members appear here." />
          )}

          <div className="card-flat p-3.5 flex items-start gap-2.5 mt-3">
            <ShieldAlert size={16} className="text-[var(--muted)] mt-0.5 shrink-0" />
            <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
              Mobile numbers are never shown in chats. Report inappropriate messages from inside a conversation.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
