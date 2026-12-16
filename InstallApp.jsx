import { useState } from 'react'
import { push } from '../lib/push'
import { Sheet } from './UI'
import { Download, Loader2, Smartphone } from 'lucide-react'

const IOS_STEPS = [
  'Open this app in Safari.',
  'Tap the Share button at the bottom (the square with an arrow).',
  'Scroll down and tap “Add to Home Screen”, then “Add”.',
]

const ANDROID_STEPS = [
  'Open this app in Chrome.',
  'Tap the ⋮ menu in the top-right corner.',
  'Tap “Install app” (or “Add to Home screen”).',
]

export default function InstallAppRow() {
  const [sheet, setSheet] = useState(null)
  const [busy, setBusy] = useState(false)

  const handle = async () => {
    let diag = null
    try { diag = push.diagnose() } catch {}
    if (diag?.installed) {
      return setSheet({
        title: 'Already installed',
        steps: ['This app is already on your home screen — just open it from its icon.'],
      })
    }
    let canPrompt = false
    try { canPrompt = !!push.canInstall() } catch {}
    if (canPrompt) {
      setBusy(true)
      try {
        const res = await push.promptInstall()
        if (res !== 'accepted' && res !== 'dismissed') {
          setSheet({ title: 'Install the app', steps: diag?.ios ? IOS_STEPS : ANDROID_STEPS })
        }
      } catch {
        setSheet({ title: 'Install the app', steps: diag?.ios ? IOS_STEPS : ANDROID_STEPS })
      } finally {
        setBusy(false)
      }
      return
    }
    setSheet({ title: 'Install the app', steps: diag?.ios ? IOS_STEPS : ANDROID_STEPS })
  }

  return (
    <>
      <button onClick={handle} className="w-full flex items-center gap-3 p-4 border-t active:opacity-70" style={{ borderColor: 'var(--line)' }}>
        <Download size={17} className="text-[var(--muted)]" />
        <div className="flex-1 text-left">
          <p className="text-[13px] font-semibold">Install the app</p>
          <p className="text-[11.5px] text-[var(--muted)] mt-0.5">Add it to your home screen — opens like a normal app</p>
        </div>
        {busy ? <Loader2 size={16} className="animate-spin text-[var(--muted)]" /> : <Smartphone size={16} className="text-[var(--muted)]" />}
      </button>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet?.title || 'Install'}>
        <ol className="space-y-3">
          {(sheet?.steps || []).map((s, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="w-6 h-6 rounded-full grid place-items-center text-[11.5px] font-bold shrink-0" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>{i + 1}</span>
              <p className="text-[13px] leading-relaxed pt-0.5">{s}</p>
            </li>
          ))}
        </ol>
        <button onClick={() => setSheet(null)} className="btn btn-soft w-full mt-5">Got it</button>
      </Sheet>
    </>
  )
}
