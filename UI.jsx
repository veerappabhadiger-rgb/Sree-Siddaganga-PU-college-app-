import { GraduationCap, X, Loader2 } from 'lucide-react'

export function Avatar({ name, size = 40, color }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')
  return (
    <div
      className="shrink-0 rounded-full grid place-items-center font-display font-bold text-white"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: color || 'linear-gradient(135deg, #4f46e5, #9333ea)',
      }}
    >
      {initials}
    </div>
  )
}

export function Logo({ size = 44 }) {
  return (
    <div
      className="rounded-2xl grid place-items-center text-white shrink-0"
      style={{ width: size, height: size, background: 'linear-gradient(135deg,#4f46e5,#9333ea)' }}
    >
      <GraduationCap size={size * 0.58} strokeWidth={2.2} />
    </div>
  )
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-[var(--muted)]">
      <Loader2 className="animate-spin" size={26} />
      <p className="text-sm">{label}</p>
    </div>
  )
}

export function Empty({ icon: Icon, title, text, children }) {
  return (
    <div className="flex flex-col items-center justify-center text-center gap-3 py-14 px-6">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl grid place-items-center" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
          <Icon size={26} />
        </div>
      )}
      <p className="font-display font-semibold text-base">{title}</p>
      {text && <p className="text-sm text-[var(--muted)] max-w-xs leading-relaxed">{text}</p>}
      {children}
    </div>
  )
}

export function Sheet({ open, onClose, title, children, wide }) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px]"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${wide ? 'md:max-w-2xl' : 'md:max-w-md'} rounded-t-3xl md:rounded-3xl overflow-y-auto anim-pop`}
        style={{
          background: 'var(--surface)',
          maxHeight: 'calc(var(--visual-height, 100dvh) - 2rem)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div className="sticky top-0 flex items-center justify-between px-5 py-4 border-b" style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
          <h3 className="font-display font-semibold text-[15px]">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-full" style={{ background: 'var(--surface-2)' }} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Label({ children }) {
  return <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5 mt-4 first:mt-0">{children}</p>
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex gap-1.5 p-1 rounded-2xl overflow-x-auto" style={{ background: 'var(--surface-2)' }}>
      {options.map((o) => (
        <button
          key={o.key ?? o}
          onClick={() => onChange(o.key ?? o)}
          className="flex-1 shrink-0 px-3 py-2 rounded-xl text-[13px] font-semibold transition"
          style={{
            background: (o.key ?? o) === value ? 'var(--surface)' : 'transparent',
            color: (o.key ?? o) === value ? 'var(--primary)' : 'var(--muted)',
            boxShadow: (o.key ?? o) === value ? '0 2px 8px -4px rgba(0,0,0,.3)' : 'none',
          }}
        >
          {o.label ?? o}
        </button>
      ))}
    </div>
  )
}

export function Toast({ msg, type = 'ok' }) {
  if (!msg) return null
  return (
    <div className="fixed left-1/2 -translate-x-1/2 z-50 anim-pop" style={{ bottom: 'calc(env(safe-area-inset-bottom,0px) + 5.5rem)' }}>
      <div
        className="px-4 py-2.5 rounded-full text-[13px] font-semibold text-white shadow-lg max-w-[86vw] text-center"
        style={{ background: type === 'err' ? '#dc2626' : '#111827' }}
      >
        {msg}
      </div>
    </div>
  )
}

export function fileSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function timeAgo(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const diff = (Date.now() - d.getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
