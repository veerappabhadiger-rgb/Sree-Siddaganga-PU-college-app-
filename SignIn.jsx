import { useEffect, useState } from 'react'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { social } from '../lib/social'
import { team } from '../lib/team'
import { useApp, COLLEGE_NAME, COLLEGE_GROUP, classGroupId } from '../hooks/useApp'
import { YEARS, STREAMS, subjectsFor, groupKeyFor } from '../data/curriculum'
import {
  ArrowRight, Loader2, UserRound, Smartphone, ShieldCheck, BookOpen,
  MessagesSquare, Sparkles, GraduationCap, Clock3, ChevronLeft, KeyRound,
} from 'lucide-react'

const MOBILE_RE = /^[6-9]\d{9}$/
const NAME_RE = /^\p{L}[\p{L}\s.'-]*$/u
const normName = (s) => (s || '').toLowerCase().replace(/[^\p{L}]/gu, '')
// The mobile number IS the student's login; the app derives the secret itself so a
// student never has to remember a password.
const secretFor = (m) => `sspc-${m}`

function namesMatch(a, b) {
  const x = normName(a)
  const y = normName(b)
  if (!x || !y) return true
  return x === y || x.includes(y) || y.includes(x)
}

function friendly(err) {
  const status = err?.status || 0
  const code = err?.code || ''
  if (!status) return 'No internet connection. Check your network and try again.'
  if (status === 429) return 'Too many attempts. Please wait a few minutes and try again.'
  if (code === 'GATED') return 'Please try again in a moment.'
  return 'Something went wrong. Please try again.'
}

function Field({ label, icon: Icon, children, hint }) {
  return (
    <div>
      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-1.5">{label}</p>
      <div className="flex items-center gap-2.5 rounded-2xl px-3.5 transition focus-within:ring-2" style={{ background: 'var(--surface-2)', boxShadow: 'inset 0 0 0 1px var(--line)' }}>
        {Icon && <Icon size={17} className="text-[var(--muted)] shrink-0" />}
        {children}
      </div>
      {hint && <p className="text-[11px] text-[var(--muted)] mt-1.5 leading-relaxed">{hint}</p>}
    </div>
  )
}

export default function SignIn() {
  const { user, profile, member, loadProfile } = useApp()
  const [name, setName] = useState('')
  const [mobile, setMobile] = useState(() => {
    try { return localStorage.getItem('sspc:mobile') || '' } catch { return '' }
  })
  const [pending, setPending] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const [year, setYear] = useState('1')
  const [stream, setStream] = useState('Science')
  const [combo, setCombo] = useState('PCMB')
  const [detailName, setDetailName] = useState('')
  const [detailBusy, setDetailBusy] = useState(false)

  const needDetails = !!user && !profile

  useEffect(() => {
    if (needDetails) {
      setDetailName((d) => d || (member?.displayName || name || '').trim())
      const m = member?.handle
      if (m && !mobile) setMobile(m)
    }
  }, [needDetails, member?.displayName, member?.handle])

  const signIn = async (e) => {
    e?.preventDefault?.()
    setErr('')
    const cleanName = name.trim().replace(/\s+/g, ' ')
    if (cleanName.length < 3 || !NAME_RE.test(cleanName)) {
      return setErr('Please enter your full name as it appears in the college records.')
    }
    if (!MOBILE_RE.test(mobile)) {
      return setErr('Enter a valid 10-digit mobile number (starting with 6, 7, 8 or 9).')
    }
    setBusy(true)
    try { localStorage.setItem('sspc:mobile', mobile) } catch {}
    try {
      // 1 — returning student: the college has this number on record
      try {
        const res = await team.login({ handle: mobile, password: secretFor(mobile) })
        const registered = (res?.user?.displayName || '').trim()
        if (registered && !namesMatch(registered, cleanName)) {
          try { auth.signOut() } catch {}
          setErr(`This number is registered to a different name (${registered}). Check the number, or ask the college office to correct your name.`)
          return
        }
        setPending(false)
        return
      } catch (loginErr) {
        const status = loginErr?.status || 0
        if (status === 403) { setPending(true); return }
        if (!status) { setErr(friendly(loginErr)); return }
        if (status === 429) { setErr(friendly(loginErr)); return }
        if (status !== 401) { setErr(friendly(loginErr)); return }
      }

      // 2 — new student: send the registration for college approval
      try {
        const res = await team.signUp({ handle: mobile, password: secretFor(mobile), displayName: cleanName, role: 'student' })
        if (res?.pending) { setPending(true); return }
        // registration opened for everyone — already signed in
      } catch (signErr) {
        const status = signErr?.status || 0
        if (status === 409) {
          setErr('This mobile number already has an account, but the details did not match. If the college office created your login, use the office sign-in below.')
        } else if (status === 403) {
          setErr('Student registration is not open yet. Please ask the college office to open it.')
        } else {
          setErr(friendly(signErr))
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const createProfile = async () => {
    setErr('')
    const finalName = (detailName || member?.displayName || name || '').trim()
    if (finalName.length < 3) return setErr('Please enter your full name.')
    const u = auth.getCurrentUser()
    if (!u) return setErr('Your session expired. Please sign in again.')
    setDetailBusy(true)
    try {
      const isStudent = !member?.role || member.role === 'student'
      const phone = member?.handle || mobile
      const row = {
        userId: u.id,
        name: finalName,
        role: isStudent ? 'student' : member.role,
        pendingRole: '',
        year: isStudent ? year : '',
        stream: isStudent ? stream : '',
        combo: isStudent ? (stream === 'Science' ? combo : stream) : '',
        subject: '',
        about: '',
      }
      await db.insertShared('profiles', row, u.id, { groupId: COLLEGE_GROUP, visibleTo: 'public' })
      try {
        await db.insertShared('contacts', { userId: u.id, phone, email: '' }, u.id, {
          groupId: COLLEGE_GROUP,
          visibleTo: 'creator-and-admin',
        })
      } catch {}
      try {
        if (isStudent) {
          const gk = groupKeyFor(row)
          if (gk) await social.joinGroup(classGroupId(gk))
        }
      } catch {}
      await loadProfile()
    } catch (e) {
      setErr(e?.say || 'Could not save your profile. Please try again.')
    } finally {
      setDetailBusy(false)
    }
  }

  const openOffice = () => { team.signIn({ appName: COLLEGE_NAME }).catch(() => {}) }

  /* ────────────────────────── shared chrome ────────────────────────── */
  const Brand = ({ compact }) => (
    <div
      className="relative overflow-hidden text-white hero-grad"
      style={{
        paddingTop: 'calc(env(safe-area-inset-top, 0px) + ' + (compact ? '2rem' : '2.75rem') + ')',
        paddingBottom: compact ? '4.5rem' : '3rem',
      }}
    >
      <div className="absolute -right-20 -top-16 w-64 h-64 rounded-full bg-white/10 blur-[2px]" />
      <div className="absolute right-16 top-32 w-28 h-28 rounded-full bg-white/10" />
      <div className="absolute -left-14 bottom-0 w-52 h-52 rounded-full bg-black/10" />
      <div className="relative max-w-md mx-auto px-6 md:px-10 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur grid place-items-center shrink-0">
            <GraduationCap size={24} />
          </div>
          <div className="leading-tight">
            <p className="font-display font-bold text-[14px]">Sree Siddaganga</p>
            <p className="text-[10.5px] tracking-[0.18em] uppercase text-white/65">PU College · Tumakuru</p>
          </div>
        </div>

        <h1 className="font-display font-extrabold text-[27px] md:text-[32px] leading-[1.12] mt-6 tracking-tight">
          Your campus,<br className="hidden md:block" /> in your pocket.
        </h1>
        <p className="text-[13px] text-white/75 mt-2.5 max-w-xs leading-relaxed">
          Notes, question papers, class groups and practice quizzes for 1st &amp; 2nd PUC.
        </p>

        <div className="hidden md:flex flex-col gap-2.5 mt-8">
          {[
            { icon: BookOpen, t: 'Chapter-wise notes & papers' },
            { icon: MessagesSquare, t: 'Class and subject groups' },
            { icon: Sparkles, t: 'Practice quizzes with scores' },
          ].map((f) => (
            <div key={f.t} className="flex items-center gap-2.5 text-[12.5px] text-white/85">
              <span className="w-7 h-7 rounded-xl bg-white/15 grid place-items-center shrink-0"><f.icon size={14} /></span>
              {f.t}
            </div>
          ))}
        </div>

        <p className="hidden md:block text-[10.5px] tracking-[0.16em] uppercase text-white/45 mt-10">Since 1965</p>
      </div>
    </div>
  )

  return (
    <div className="h-full overflow-y-auto app-bg">
      <div className="min-h-full md:grid md:grid-cols-2">

        {/* brand side */}
        <div className="md:flex md:flex-col md:justify-center md:min-h-full">
          <div className="hidden md:block h-full"><Brand /></div>
          <div className="md:hidden"><Brand compact /></div>
        </div>

        {/* form side */}
        <div className="px-5 md:px-10 lg:px-14 pb-12 -mt-10 md:mt-0 md:flex md:items-center md:justify-center">
          <div className="w-full max-w-md mx-auto anim-in">

            {!user && !pending && (
              <form onSubmit={signIn} className="card p-5 md:p-7">
                <div className="flex items-center gap-2 text-[var(--primary)]">
                  <ShieldCheck size={15} />
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em]">Student login</p>
                </div>
                <h2 className="font-display font-bold text-[21px] mt-2 leading-tight">Sign in to your campus</h2>
                <p className="text-[12.5px] text-[var(--muted)] mt-1.5 leading-relaxed">
                  Enter your full name and mobile number. New students are added after the college office approves the request.
                </p>

                <div className="space-y-4 mt-5">
                  <Field label="Full name" icon={UserRound}>
                    <input
                      value={name}
                      onChange={(e) => { setName(e.target.value); setErr('') }}
                      placeholder="e.g. Ananya R"
                      autoComplete="name"
                      className="flex-1 bg-transparent outline-none py-3.5 text-[15px]"
                      style={{ color: 'var(--text)' }}
                    />
                  </Field>

                  <Field label="Mobile number" icon={Smartphone}>
                    <span className="text-[14px] font-semibold text-[var(--muted)] py-3.5 border-r pr-2.5 shrink-0" style={{ borderColor: 'var(--line)' }}>+91</span>
                    <input
                      value={mobile}
                      onChange={(e) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); setErr('') }}
                      inputMode="numeric"
                      autoComplete="tel"
                      placeholder="98765 43210"
                      className="flex-1 bg-transparent outline-none py-3.5 text-[16px] tracking-[0.06em]"
                      style={{ color: 'var(--text)' }}
                    />
                    {MOBILE_RE.test(mobile) && <ShieldCheck size={15} className="text-emerald-500 shrink-0" />}
                  </Field>
                </div>

                {err && (
                  <div className="mt-4 rounded-2xl px-3.5 py-2.5 text-[12px] leading-snug" style={{ background: 'rgba(239,68,68,0.10)', color: '#dc2626' }}>
                    {err}
                  </div>
                )}

                <button type="submit" className="btn btn-primary w-full mt-5 !py-3.5" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" size={18} /> : <><span>Continue</span><ArrowRight size={17} /></>}
                </button>

                <div className="flex items-start gap-2 mt-4 text-[11px] text-[var(--muted)] leading-relaxed">
                  <KeyRound size={13} className="mt-0.5 shrink-0" />
                  <p>Your number is your login and stays private — only the college office can see it.</p>
                </div>

                <div className="my-4 h-px" style={{ background: 'var(--line)' }} />

                <button type="button" onClick={openOffice} className="w-full flex items-center justify-center gap-2 text-[12.5px] font-semibold text-[var(--muted)] py-2.5 rounded-xl hover:bg-[var(--surface-2)] transition">
                  <GraduationCap size={15} /> Teacher / college office sign-in
                </button>
              </form>
            )}

            {!user && pending && (
              <div className="card p-6 md:p-7 anim-pop">
                <div className="w-12 h-12 rounded-2xl grid place-items-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  <Clock3 size={23} />
                </div>
                <h2 className="font-display font-bold text-[20px] mt-4 leading-tight">Registration sent</h2>
                <p className="text-[12.5px] text-[var(--muted)] mt-1.5 leading-relaxed">
                  The college office checks every new student. Once your name is approved you can sign in with the same mobile number.
                </p>

                <div className="mt-4 rounded-2xl p-3.5 space-y-1.5" style={{ background: 'var(--surface-2)' }}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--muted)]">Name</span>
                    <span className="text-[13px] font-semibold truncate">{name.trim() || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-[var(--muted)]">Mobile</span>
                    <span className="text-[13px] font-semibold">+91 {mobile}</span>
                  </div>
                </div>

                {err && (
                  <div className="mt-3 rounded-2xl px-3.5 py-2.5 text-[12px] leading-snug" style={{ background: 'rgba(239,68,68,0.10)', color: '#dc2626' }}>
                    {err}
                  </div>
                )}

                <button onClick={signIn} className="btn btn-primary w-full mt-5 !py-3.5" disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" size={18} /> : <><span>Check approval status</span><ArrowRight size={17} /></>}
                </button>
                <button onClick={() => { setPending(false); setErr('') }} className="w-full flex items-center justify-center gap-1.5 text-[12px] font-semibold text-[var(--muted)] mt-3 py-2">
                  <ChevronLeft size={14} /> Use a different number
                </button>
              </div>
            )}

            {needDetails && (
              <div className="card p-5 md:p-7 anim-pop">
                <div className="flex items-center gap-2 text-[var(--primary)]">
                  <ShieldCheck size={15} />
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em]">Approved</p>
                </div>
                <h2 className="font-display font-bold text-[21px] mt-2 leading-tight">Set up your profile</h2>
                <p className="text-[12.5px] text-[var(--muted)] mt-1.5 leading-relaxed">
                  {(member?.role && member.role !== 'student')
                    ? 'Confirm your name to finish your college account.'
                    : 'This sets your subjects, timetable and class group.'}
                </p>

                <div className="space-y-4 mt-5">
                  <Field label="Full name" icon={UserRound}>
                    <input
                      value={detailName}
                      onChange={(e) => { setDetailName(e.target.value); setErr('') }}
                      placeholder="e.g. Ananya R"
                      className="flex-1 bg-transparent outline-none py-3.5 text-[15px]"
                      style={{ color: 'var(--text)' }}
                    />
                  </Field>

                  {(!member?.role || member.role === 'student') && (
                    <>
                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-1.5">PUC year</p>
                        <div className="grid grid-cols-2 gap-2">
                          {YEARS.map((y) => (
                            <button
                              key={y.key}
                              type="button"
                              onClick={() => setYear(y.key)}
                              className="py-3 rounded-2xl text-[13.5px] font-semibold border transition"
                              style={{
                                borderColor: year === y.key ? 'var(--primary)' : 'var(--line)',
                                background: year === y.key ? 'var(--primary-soft)' : 'var(--surface)',
                                color: year === y.key ? 'var(--primary)' : 'var(--text)',
                              }}
                            >
                              {y.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-1.5">Stream</p>
                        <div className="grid grid-cols-3 gap-2">
                          {STREAMS.map((s) => (
                            <button
                              key={s.key}
                              type="button"
                              onClick={() => { setStream(s.key); setCombo(s.combos[0]) }}
                              className="py-3 rounded-2xl text-[13px] font-semibold border transition"
                              style={{
                                borderColor: stream === s.key ? 'var(--primary)' : 'var(--line)',
                                background: stream === s.key ? 'var(--primary-soft)' : 'var(--surface)',
                                color: stream === s.key ? 'var(--primary)' : 'var(--text)',
                              }}
                            >
                              {s.key}
                            </button>
                          ))}
                        </div>
                      </div>

                      {stream === 'Science' && (
                        <div>
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--muted)] mb-1.5">Combination</p>
                          <div className="grid grid-cols-2 gap-2">
                            {['PCMB', 'PCMC'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setCombo(c)}
                                className="py-3 rounded-2xl text-[13px] font-semibold border transition"
                                style={{
                                  borderColor: combo === c ? 'var(--primary)' : 'var(--line)',
                                  background: combo === c ? 'var(--primary-soft)' : 'var(--surface)',
                                  color: combo === c ? 'var(--primary)' : 'var(--text)',
                                }}
                              >
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
                        Subjects: {subjectsFor(stream, combo).join(' · ')}
                      </p>
                    </>
                  )}
                </div>

                {err && (
                  <div className="mt-4 rounded-2xl px-3.5 py-2.5 text-[12px] leading-snug" style={{ background: 'rgba(239,68,68,0.10)', color: '#dc2626' }}>
                    {err}
                  </div>
                )}

                <button onClick={createProfile} className="btn btn-primary w-full mt-5 !py-3.5" disabled={detailBusy}>
                  {detailBusy ? <Loader2 className="animate-spin" size={18} /> : <><span>Finish</span><ArrowRight size={17} /></>}
                </button>
                <button onClick={() => auth.signOut()} className="w-full text-[11.5px] font-semibold text-[var(--muted)] mt-3 py-2">
                  Not you? Sign out
                </button>
              </div>
            )}

            <p className="text-[10.5px] text-[var(--muted)] text-center mt-5 leading-relaxed px-4">
              Sree Siddaganga PU College · Tumakuru<br />
              Student accounts are verified and approved by the college office.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
