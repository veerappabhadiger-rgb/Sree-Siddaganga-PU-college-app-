import { Atom, FlaskConical, Sigma, Leaf, Languages, Landmark, TrendingUp, BookOpen } from 'lucide-react'

const TONES = [
  [/phys/, ['#1e3a8a', '#3b82f6'], Atom, 'PHYSICS'],
  [/chem/, ['#5b21b6', '#a855f7'], FlaskConical, 'CHEMISTRY'],
  [/math/, ['#1e1b4b', '#4f46e5'], Sigma, 'MATHS'],
  [/bio/, ['#065f46', '#22c55e'], Leaf, 'BIOLOGY'],
  [/kannad/, ['#9a3412', '#f97316'], Languages, 'KANNADA'],
  [/english/, ['#0e7490', '#22d3ee'], Languages, 'ENGLISH'],
  [/hindi|sanskrit/, ['#831843', '#ec4899'], Languages, 'LANGUAGE'],
  [/hist/, ['#78350f', '#d97706'], Landmark, 'HISTORY'],
  [/econ|commerce|account|business/, ['#134e4a', '#14b8a6'], TrendingUp, 'COMMERCE'],
  [/comput|science/, ['#312e81', '#6366f1'], BookOpen, 'COMPUTER'],
  [/geo/, ['#14532d', '#4ade80'], Landmark, 'GEOGRAPHY'],
]

const FALLBACK = [['#312e81', '#7c3aed'], BookOpen, 'STUDY']

function toneFor(subject = '', title = '') {
  const hay = `${subject} ${title}`.toLowerCase()
  for (const [re, colors, icon, label] of TONES) if (re.test(hay)) return { colors, icon, label }
  return { colors: FALLBACK[0], icon: FALLBACK[1], label: FALLBACK[2] }
}

export default function Book3D({ subject = '', title = '', type = 'Notes' }) {
  const { colors, icon: Icon, label } = toneFor(subject, title)
  const sub = type === 'Video' ? 'VIDEO' : type === 'Question Paper' ? 'Q. PAPER' : type === 'Model Paper' ? 'MODEL' : type === 'Assignment' ? 'ASSIGNMENT' : type === 'Other' ? 'NOTES' : (type || 'NOTES').toUpperCase()

  return (
    <div className="book3d" aria-hidden="true">
      <div className="book3d-inner">
        <div className="book3d-pages" />
        <div className="book3d-cover" style={{ background: `linear-gradient(150deg, ${colors[0]} 0%, ${colors[1]} 100%)` }}>
          <div className="book3d-spine" />
          <div className="book3d-gloss" />
          <div className="book3d-face">
            <span className="book3d-title">{label}</span>
            <Icon size={15} strokeWidth={2.1} style={{ opacity: 0.95 }} />
            <span className="book3d-sub">{sub}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
