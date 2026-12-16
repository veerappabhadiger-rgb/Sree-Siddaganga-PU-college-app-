import { useState } from 'react'
import { useApp } from '../hooks/useApp'
import { timetableFor } from '../data/curriculum'
import { CalendarDays, Clock } from 'lucide-react'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function Timetable() {
  const { profile } = useApp()
  const [day, setDay] = useState(DAYS[Math.min(new Date().getDay() === 0 ? 0 : new Date().getDay() - 1, 5)])
  const rows = timetableFor(profile?.stream || 'Science', profile?.combo)
  const today = rows.find((r) => r.day === day) || rows[0]

  return (
    <div className="max-w-4xl mx-auto px-4 pb-28 md:pb-10" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
      <h1 className="font-display font-bold text-[21px]">Timetable</h1>
      <p className="text-[12.5px] text-[var(--muted)] mt-0.5">
        {profile?.year ? `${profile.year === '2' ? '2nd' : '1st'} PUC` : 'PUC'} · {profile?.combo || profile?.stream || 'Science'} · weekly schedule
      </p>

      <div className="flex gap-1.5 overflow-x-auto pb-3 mt-4">
        {DAYS.map((d) => (
          <button
            key={d}
            onClick={() => setDay(d)}
            className="chip"
            data-active={day === d}
            style={{ minWidth: 54, justifyContent: 'center' }}
          >
            {d}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {today.periods.map((p, i) => {
          const isBreak = p.subject === 'Games / Library' || p.subject === 'Practical'
          return (
            <div key={i} className="card p-3.5 flex items-center gap-3 anim-in" style={{ animationDelay: `${i * 0.04}s` }}>
              <div className="w-9 h-9 rounded-xl grid place-items-center shrink-0" style={{ background: i === 0 ? 'var(--primary-soft)' : 'var(--surface-2)', color: i === 0 ? 'var(--primary)' : 'var(--muted)' }}>
                <span className="font-display font-bold text-[13px]">{i + 1}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-display font-semibold text-[14px]">{p.subject}</p>
                <p className="text-[11.5px] text-[var(--muted)] flex items-center gap-1 mt-0.5">
                  <Clock size={11} /> {p.time}
                </p>
              </div>
              {isBreak && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                  Special
                </span>
              )}
            </div>
          )
        })}
      </div>

      <div className="card-flat p-3.5 mt-4 flex items-start gap-2.5">
        <CalendarDays size={16} className="text-[var(--muted)] mt-0.5 shrink-0" />
        <p className="text-[11.5px] text-[var(--muted)] leading-relaxed">
          Timings: 9:00 AM to 3:10 PM, Monday to Saturday. Lunch break 12:40 – 1:30 PM. Schedule may change during exams — check notices.
        </p>
      </div>
    </div>
  )
}
