import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../hooks/useApp'
import { db } from '../lib/db'
import { QUIZ_BANK, quizSubjectsFor } from '../data/curriculum'
import { Spinner } from '../components/UI'
import { Sparkles, Trophy, RotateCcw, Check, X, ArrowLeft } from 'lucide-react'

export default function Quiz() {
  const { user, profile } = useApp()
  const subjects = quizSubjectsFor(profile?.stream || 'Science', profile?.combo)
  const [subject, setSubject] = useState(null)
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState(null)
  const [answers, setAnswers] = useState([])
  const [done, setDone] = useState(false)
  const [bests, setBests] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user) return
    ;(async () => {
      try {
        const rows = await db.select('quiz_scores')
        const map = {}
        rows.forEach((r) => { map[r.id] = r.best || 0 })
        setBests(map)
      } catch {}
    })()
  }, [user?.id])

  const questions = useMemo(() => (subject ? QUIZ_BANK[subject] || [] : []), [subject])
  const q = questions[index]
  const score = answers.filter((a) => a.correct).length

  const choose = (i) => {
    if (picked !== null) return
    setPicked(i)
    setAnswers([...answers, { q: q.q, picked: i, correct: i === q.a, answer: q.a, options: q.o }])
  }

  const next = async () => {
    if (index + 1 < questions.length) {
      setIndex(index + 1)
      setPicked(null)
      return
    }
    setDone(true)
    const finalScore = answers.filter((a) => a.correct).length
    if (user) {
      setSaving(true)
      try {
        const prev = bests[subject] || 0
        if (finalScore > prev) {
          await db.upsert('quiz_scores', { best: finalScore, total: questions.length, subject, at: new Date().toISOString() }, subject)
          setBests((b) => ({ ...b, [subject]: finalScore }))
        }
      } catch {} finally { setSaving(false) }
    }
  }

  const reset = () => { setIndex(0); setPicked(null); setAnswers([]); setDone(false) }

  if (!subject) {
    return (
      <div className="max-w-4xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
        <h1 className="font-display font-bold text-[21px]">Practice Quiz</h1>
        <p className="text-[12.5px] text-[var(--muted)] mt-0.5">Subject-wise MCQs for PUC. Your best score is saved.</p>

        <div className="hero-grad rounded-3xl p-5 mt-4 text-white relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <Sparkles size={22} />
          <p className="font-display font-bold text-[18px] mt-2">Score full marks</p>
          <p className="text-[12.5px] text-white/80 mt-1 max-w-xs">Answer every question, then see the correct answers with explanations.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-4">
          {subjects.map((s, i) => (
            <button
              key={s}
              onClick={() => { setSubject(s); reset() }}
              className="card p-4 flex items-center gap-3 active:scale-[0.99] transition anim-in"
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <div className="w-10 h-10 rounded-xl grid place-items-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                <Trophy size={18} />
              </div>
              <div className="flex-1 text-left">
                <p className="font-display font-semibold text-[14px]">{s}</p>
                <p className="text-[11.5px] text-[var(--muted)] mt-0.5">{(QUIZ_BANK[s] || []).length} questions · Best {bests[s] || 0}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    )
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100)
    return (
      <div className="max-w-2xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
        <div className="card p-6 text-center anim-pop">
          <div className="w-16 h-16 rounded-full mx-auto grid place-items-center text-white" style={{ background: pct >= 60 ? 'linear-gradient(135deg,#22c55e,#16a34a)' : 'linear-gradient(135deg,#f59e0b,#ef4444)' }}>
            <Trophy size={28} />
          </div>
          <p className="font-display font-bold text-[22px] mt-3">{score} / {questions.length}</p>
          <p className="text-[13px] text-[var(--muted)] mt-1">{subject} · {pct}%{saving ? ' · saving…' : ''}</p>
          <p className="text-[13px] mt-3 font-semibold">
            {pct >= 80 ? 'Excellent work! 🎉' : pct >= 60 ? 'Good going — revise a bit more.' : 'Keep practising, you will get there.'}
          </p>
        </div>

        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mt-5 mb-2">Review answers</p>
        <div className="space-y-2.5">
          {answers.map((a, i) => (
            <div key={i} className="card p-4">
              <p className="font-display font-semibold text-[13.5px]">{i + 1}. {a.q}</p>
              <div className="mt-2 space-y-1.5">
                {a.options.map((o, oi) => {
                  const isAnswer = oi === a.answer
                  const isPicked = oi === a.picked
                  return (
                    <div
                      key={oi}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-[12.5px]"
                      style={{
                        background: isAnswer ? 'rgba(34,197,94,0.12)' : isPicked ? 'rgba(239,68,68,0.10)' : 'var(--surface-2)',
                        color: isAnswer ? '#16a34a' : isPicked ? '#dc2626' : 'var(--text)',
                        fontWeight: isAnswer || isPicked ? 600 : 400,
                      }}
                    >
                      {isAnswer ? <Check size={14} /> : isPicked ? <X size={14} /> : <span className="w-3.5" />}
                      {o}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mt-5">
          <button className="btn btn-ghost flex-1" onClick={() => setSubject(null)}><ArrowLeft size={15} /> Subjects</button>
          <button className="btn btn-primary flex-1" onClick={reset}><RotateCcw size={15} /> Try again</button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <div className="flex items-center gap-2">
        <button onClick={() => setSubject(null)} className="p-2 rounded-xl" style={{ background: 'var(--surface-2)' }} aria-label="Back">
          <ArrowLeft size={17} />
        </button>
        <div className="flex-1">
          <p className="font-display font-semibold text-[14px]">{subject}</p>
          <p className="text-[11.5px] text-[var(--muted)]">Question {index + 1} of {questions.length}</p>
        </div>
        <span className="text-[12px] font-bold px-2.5 py-1 rounded-full" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
          {score} correct
        </span>
      </div>

      <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ background: 'var(--surface-2)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${((index + (picked !== null ? 1 : 0)) / questions.length) * 100}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent))' }} />
      </div>

      <div className="card p-5 mt-4 anim-in">
        <p className="font-display font-semibold text-[16px] leading-snug">{q.q}</p>
        <div className="mt-4 space-y-2">
          {q.o.map((o, i) => {
            const isAnswer = i === q.a
            const chosen = picked === i
            let style = { background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid transparent' }
            if (picked !== null) {
              if (isAnswer) style = { background: 'rgba(34,197,94,0.12)', color: '#16a34a', border: '1px solid rgba(34,197,94,0.4)' }
              else if (chosen) style = { background: 'rgba(239,68,68,0.10)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.35)' }
            }
            return (
              <button key={i} onClick={() => choose(i)} className="w-full text-left px-3.5 py-3 rounded-2xl text-[13.5px] font-medium transition active:scale-[0.99]" style={style}>
                {o}
              </button>
            )
          })}
        </div>
        {picked !== null && (
          <button className="btn btn-primary w-full mt-4" onClick={next}>
            {index + 1 < questions.length ? 'Next question' : 'See result'}
          </button>
        )}
      </div>
    </div>
  )
}
