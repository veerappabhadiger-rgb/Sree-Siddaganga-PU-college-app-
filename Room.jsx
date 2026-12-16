import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp, COLLEGE_GROUP, classGroupId } from '../hooks/useApp'
import { markRead } from '../hooks/reads'
import { db } from '../lib/db'
import { messaging } from '../lib/messaging'
import { useLiveShared } from '../lib/useLive'
import { CLASS_GROUPS } from '../data/curriculum'
import { Avatar, Sheet, Toast } from '../components/UI'
import { ArrowLeft, Send, Flag, Users, Loader2 } from 'lucide-react'

export default function Room({ mode }) {
  const { key, id } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useApp()
  const group = CLASS_GROUPS.find((g) => g.key === key)

  const [text, setText] = useState('')
  const [dmMessages, setDmMessages] = useState(null)
  const [other, setOther] = useState(null)
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportText, setReportText] = useState('')
  const endRef = useRef(null)

  const { data: groupMessages } = useLiveShared('class_messages', {
    filters: { groupKey: key || '__none__' },
    order: 'createdAt',
    limit: 200,
  })

  useEffect(() => {
    if (mode !== 'dm' || !id) return
    let alive = true
    ;(async () => {
      try {
        const msgs = await messaging.getMessages(id, { limit: 50 })
        if (alive) setDmMessages(msgs || [])
      } catch { if (alive) setDmMessages([]) }
      try {
        const chans = await messaging.getChannels()
        const c = (chans || []).find((x) => x.id === id)
        if (alive && c?.otherUser) setOther(c.otherUser)
      } catch {}
    })()
    const sub = messaging.onMessage(id, (msg) => {
      setDmMessages((prev) => {
        if (!prev) return [msg]
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg]
      })
      markRead(id)
    })
    return () => { alive = false; try { sub && sub.unsubscribe() } catch {} }
  }, [mode, id])

  useEffect(() => {
    if (mode === 'group' && key) markRead(classGroupId(key))
    if (mode === 'dm' && id) markRead(id)
  }, [mode, key, id, (groupMessages || []).length, (dmMessages || []).length])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [(groupMessages || []).length, (dmMessages || []).length])

  const messages = mode === 'group' ? (groupMessages || []) : (dmMessages || [])

  const flash = (msg, err) => { setToast({ msg, type: err ? 'err' : 'ok' }); setTimeout(() => setToast(null), 2400) }

  const send = async () => {
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setText('')
    try {
      if (mode === 'group') {
        await db.insertShared(
          'class_messages',
          {
            groupKey: key,
            text: body,
            senderId: user?.id || null,
            senderName: profile?.name || user?.displayName || 'Member',
            senderRole: profile?.role || 'student',
          },
          undefined,
          { groupId: classGroupId(key), visibleTo: 'group', writableBy: 'members' },
        )
      } else {
        await messaging.send(id, { text: body })
        const msgs = await messaging.getMessages(id, { limit: 50 })
        setDmMessages(msgs || [])
      }
      markRead(mode === 'group' ? classGroupId(key) : id)
    } catch (e) {
      setText(body)
      flash(e.message || 'Message not sent — check your connection', true)
    } finally { setSending(false) }
  }

  const submitReport = async () => {
    try {
      await db.insertShared(
        'reports',
        {
          roomType: mode,
          roomId: mode === 'group' ? key : id,
          roomName: mode === 'group' ? (group?.name || key) : (other?.displayName || 'Direct message'),
          reason: reportText.trim() || 'Reported by member',
          reporterId: user?.id || null,
          reporterName: profile?.name || '',
        },
        undefined,
        { groupId: COLLEGE_GROUP, visibleTo: 'creator-and-admin' },
      )
      setReportOpen(false)
      setReportText('')
      flash('Report sent to college admins')
    } catch (e) {
      flash(e.message || 'Could not send report', true)
    }
  }

  const title = mode === 'group' ? (group?.name || 'Group') : (other?.displayName || 'Direct message')

  return (
    <div className="fixed inset-0 z-30 flex flex-col" style={{ background: 'var(--bg)' }}>
      <div
        className="flex items-center gap-2.5 px-3 border-b shrink-0"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.55rem)',
          paddingBottom: '0.55rem',
          background: 'var(--surface)',
          borderColor: 'var(--line)',
        }}
      >
        <button onClick={() => navigate('/chat')} className="p-2 rounded-xl" style={{ background: 'var(--surface-2)' }} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        {mode === 'group' ? (
          <div className="w-9 h-9 rounded-xl grid place-items-center text-white shrink-0" style={{ background: group?.color || '#4f46e5' }}>
            <Users size={17} />
          </div>
        ) : (
          <Avatar name={other?.displayName || 'Member'} size={36} />
        )}
        <div className="flex-1 min-w-0">
          <p className="font-display font-semibold text-[14px] truncate">{title}</p>
          <p className="text-[11px] text-[var(--muted)] truncate">
            {mode === 'group' ? 'Class group · members only' : 'Private message'}
          </p>
        </div>
        <button onClick={() => setReportOpen(true)} className="p-2 rounded-xl" style={{ background: 'var(--surface-2)' }} aria-label="Report">
          <Flag size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="max-w-3xl mx-auto space-y-2">
          {messages.length === 0 && (
            <div className="text-center py-16">
              <p className="text-[13px] text-[var(--muted)]">No messages yet. Say hello 👋</p>
            </div>
          )}
          {messages.map((m) => {
            const mine = m.senderId === user?.id
            return (
              <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className="max-w-[80%]">
                  {!mine && mode === 'group' && (
                    <p className="text-[10.5px] font-semibold text-[var(--muted)] mb-0.5 ml-1">{m.senderName || 'Member'}</p>
                  )}
                  <div
                    className="px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-relaxed whitespace-pre-wrap break-words"
                    style={mine
                      ? { background: 'linear-gradient(120deg, var(--primary), var(--accent))', color: '#fff', borderBottomRightRadius: 6 }
                      : { background: 'var(--surface)', color: 'var(--text)', border: '1px solid var(--line)', borderBottomLeftRadius: 6 }}
                  >
                    {m.text || m.content}
                  </div>
                  <p className={`text-[10px] text-[var(--muted)] mt-1 ${mine ? 'text-right mr-1' : 'ml-1'}`}>
                    {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            )
          })}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t px-3 pt-2.5" style={{ background: 'var(--surface)', borderColor: 'var(--line)', paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.7rem)' }}>
        <div className="max-w-3xl mx-auto flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            rows={1}
            placeholder="Message…"
            className="input flex-1 resize-none !py-3 max-h-28"
            style={{ borderRadius: 18 }}
          />
          <button onClick={send} disabled={sending || !text.trim()} className="btn btn-primary !p-3.5 !rounded-2xl" aria-label="Send">
            {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>

      <Sheet open={reportOpen} onClose={() => setReportOpen(false)} title="Report conversation">
        <p className="text-[12.5px] text-[var(--muted)] leading-relaxed">
          Reports go privately to college admins. Your name is attached so they can follow up.
        </p>
        <textarea
          className="input mt-3 resize-none"
          rows={3}
          value={reportText}
          onChange={(e) => setReportText(e.target.value)}
          placeholder="What happened?"
        />
        <button className="btn btn-primary w-full mt-3" onClick={submitReport}>Send report</button>
      </Sheet>

      <Toast msg={toast?.msg} type={toast?.type} />
    </div>
  )
}
