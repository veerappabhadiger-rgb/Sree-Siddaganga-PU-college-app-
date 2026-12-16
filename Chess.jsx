import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createPortal } from 'react-dom'
import GameCanvas3D from '../components/GameCanvas3D'
import { setup } from '../game/chess/scene'
import {
  ArrowLeft, RotateCcw, Undo2, Settings, Crown, Info, Repeat2, X, Volume2, VolumeX, Flag, Cpu, Users,
} from 'lucide-react'

const GLYPH = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
}
const GOLD_TEXT = {
  background: 'linear-gradient(180deg,#fff8dd 0%,#f7dc9a 40%,#cf9f45 72%,#f8e6b0 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  filter: 'drop-shadow(0 2px 10px rgba(220,170,70,0.45))',
}
const PANEL = {
  background: 'linear-gradient(135deg, rgba(11,19,44,0.86), rgba(8,12,28,0.66))',
  backdropFilter: 'blur(10px)',
}

function SideButton({ icon: Icon, label, onClick, tone = 'blue', disabled }) {
  const glow = tone === 'violet' ? 'rgba(168,85,247,0.55)' : tone === 'gold' ? 'rgba(226,180,86,0.55)' : 'rgba(60,120,255,0.55)'
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="pointer-events-auto flex flex-col items-center justify-center gap-1 rounded-2xl border w-[62px] h-[62px] md:w-[72px] md:h-[72px] active:scale-95 transition disabled:opacity-40"
      style={{
        ...PANEL,
        borderColor: 'rgba(255,255,255,0.16)',
        boxShadow: `0 8px 22px -10px ${glow}, inset 0 1px 0 rgba(255,255,255,0.14)`,
        color: '#e8eeff',
      }}
    >
      <Icon size={20} />
      <span className="text-[9.5px] font-semibold tracking-wide opacity-85">{label}</span>
    </button>
  )
}

function PlayerPanel({ side, active, title, name, captured }) {
  const isW = side === 'w'
  const accent = isW ? '96,165,250' : '192,132,252'
  return (
    <div
      className="flex-1 min-w-0 max-w-[210px] md:max-w-[280px] rounded-2xl border px-2.5 py-2 flex items-center gap-2 transition-all duration-300"
      style={{
        ...PANEL,
        borderColor: active ? `rgba(${accent},0.9)` : 'rgba(255,255,255,0.12)',
        boxShadow: active ? `0 0 24px -4px rgba(${accent},0.65), inset 0 1px 0 rgba(255,255,255,0.15)` : 'none',
      }}
    >
      <div
        className="shrink-0 w-9 h-9 md:w-11 md:h-11 rounded-full grid place-items-center border"
        style={{
          background: `radial-gradient(circle at 30% 25%, rgba(${accent},0.55), rgba(8,12,28,0.9))`,
          borderColor: `rgba(${accent},0.75)`,
          color: isW ? '#ffffff' : '#e9d5ff',
        }}
      >
        <span className="text-[19px] md:text-[23px] leading-none">{isW ? '♔' : '♚'}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11.5px] md:text-[13px] font-semibold text-white leading-tight truncate">{title}</p>
        <p className="text-[10px] md:text-[11px]" style={{ color: `rgb(${accent})` }}>{name}</p>
        {captured.length > 0 && (
          <p className="text-[11px] md:text-[13px] leading-none mt-0.5 truncate" style={{ color: isW ? '#cfe0ff' : '#e2c8ff' }}>
            {captured.map((t, i) => <span key={i} className="opacity-80">{GLYPH[isW ? 'b' : 'w'][t]}</span>)}
          </p>
        )}
      </div>
      {active && <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />}
    </div>
  )
}

export default function Chess() {
  const navigate = useNavigate()
  const gameRef = useRef(null)
  const lastKey = useRef('')
  const [hud, setHud] = useState(null)
  const [settings, setSettings] = useState(false)

  const onFrame = useCallback((s) => {
    const key = JSON.stringify([
      s.turn, s.mode, s.level, s.thinking, s.soundOn, s.flipped, s.check, s.pendingPromo,
      s.status, s.result, s.lastMove, s.moveCount, s.gameOver, s.capturedByWhite, s.capturedByBlack,
    ])
    if (key === lastKey.current) return
    lastKey.current = key
    setHud(s)
  }, [])

  const onReady = useCallback((game) => {
    gameRef.current = game
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setSettings(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const turn = hud?.turn || 'w'
  const mode = hud?.mode || 'ai'
  const level = hud?.level ?? 2
  const status = hud?.status || 'Your Move'
  const gameOver = !!hud?.gameOver

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#05070f' }}>
      <GameCanvas3D setup={setup} onReady={onReady} onFrame={onFrame}>
        <div
          className="absolute inset-0 flex flex-col justify-between"
          style={{
            paddingTop: 'calc(env(safe-area-inset-top, 0px) + 0.5rem)',
            paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.7rem)',
            paddingLeft: 'env(safe-area-inset-left, 0px)',
            paddingRight: 'env(safe-area-inset-right, 0px)',
          }}
        >
          {/* ── top bar ── */}
          <div className="flex items-start justify-center gap-1.5 md:gap-4 px-2 md:px-6">
            <PlayerPanel
              side="w"
              active={!gameOver && turn === 'w'}
              title={mode === 'ai' ? 'Player 1' : 'Player 1'}
              name="(White)"
              captured={hud?.capturedByWhite || []}
            />

            <div className="shrink-0 text-center px-1 md:px-3">
              <Crown size={15} className="mx-auto md:mb-0.5" style={{ color: '#f0c977', filter: 'drop-shadow(0 0 8px rgba(240,200,110,0.6))' }} />
              <div className="flex items-center justify-center gap-1 md:gap-2">
                <span className="hidden sm:block text-[17px] md:text-[26px] leading-none" style={{ color: '#c9a24a' }}>♞</span>
                <span
                  className="font-display font-extrabold leading-none tracking-[0.14em] text-[19px] md:text-[30px]"
                  style={GOLD_TEXT}
                >
                  CHESS
                </span>
                <span className="hidden sm:block text-[17px] md:text-[26px] leading-none" style={{ color: '#c9a24a' }}>♞</span>
              </div>
              <div className="h-[2px] mt-1 mx-auto w-16 md:w-24 rounded-full" style={{ background: 'linear-gradient(90deg, transparent, rgba(240,200,120,0.85), transparent)' }} />
            </div>

            <PlayerPanel
              side="b"
              active={!gameOver && turn === 'b'}
              title="Player 2"
              name="(Black)"
              captured={hud?.capturedByBlack || []}
            />
          </div>

          {/* ── middle row: desktop side controls ── */}
          <div className="hidden md:flex items-start justify-between px-6 flex-1 pointer-events-none">
            <div className="flex flex-col gap-2.5 mt-6">
              <SideButton icon={ArrowLeft} label="Back" onClick={() => navigate('/')} />
              <SideButton icon={RotateCcw} label="Restart" onClick={() => gameRef.current?.restart()} />
              <SideButton icon={Undo2} label="Undo" tone="violet" onClick={() => gameRef.current?.undo()} />
              <SideButton icon={Settings} label="Settings" tone="violet" onClick={() => setSettings(true)} />
            </div>

            <div className="w-[220px] mt-4 flex flex-col gap-3 pointer-events-auto">
              <div className="rounded-2xl border p-3.5" style={{ ...PANEL, borderColor: 'rgba(120,160,255,0.35)', boxShadow: '0 12px 30px -18px rgba(0,0,0,0.9)' }}>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-2.5" style={{ color: '#9db9ff' }}>
                  <Info size={13} /> Game Info
                </div>
                <p className="text-[11px] uppercase tracking-wider text-white/45">Turn</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[20px] leading-none" style={{ color: turn === 'w' ? '#ffffff' : '#c9b3ff' }}>{GLYPH[turn].k}</span>
                  <span className="text-[14px] font-semibold text-white">{turn === 'w' ? 'White' : 'Black'}</span>
                </div>
                <div className="h-px my-2.5" style={{ background: 'rgba(255,255,255,0.1)' }} />
                <p className="text-[11px] uppercase tracking-wider text-white/45">Status</p>
                <p className="text-[13.5px] font-bold mt-1" style={{ color: gameOver ? '#fca5a5' : status === 'Check!' ? '#fbbf24' : '#4ade80' }}>
                  {status}
                </p>
                {hud?.lastMove && (
                  <p className="text-[11px] mt-2 text-white/45">Last move · <span className="text-white/70 font-semibold">{hud.lastMove}</span></p>
                )}
              </div>
              <SideButton icon={Repeat2} label="Flip" tone="gold" onClick={() => gameRef.current?.flip()} />
            </div>
          </div>

          {/* ── bottom block (mobile controls) ── */}
          <div className="md:hidden px-3">
            <div
              className="rounded-2xl border px-3 py-2 flex items-center justify-between gap-2 mb-2.5"
              style={{ ...PANEL, borderColor: 'rgba(120,160,255,0.35)' }}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[16px] leading-none" style={{ color: turn === 'w' ? '#ffffff' : '#c9b3ff' }}>{GLYPH[turn].k}</span>
                <span className="text-[11.5px] text-white/60">Turn</span>
                <span className="text-[12px] font-semibold text-white">{turn === 'w' ? 'White' : 'Black'}</span>
              </div>
              <span className="text-[12.5px] font-bold truncate" style={{ color: gameOver ? '#fca5a5' : status === 'Check!' ? '#fbbf24' : '#4ade80' }}>
                {status}
              </span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <SideButton icon={ArrowLeft} label="Back" onClick={() => navigate('/')} />
              <SideButton icon={RotateCcw} label="Restart" onClick={() => gameRef.current?.restart()} />
              <SideButton icon={Undo2} label="Undo" tone="violet" onClick={() => gameRef.current?.undo()} />
              <SideButton icon={Repeat2} label="Flip" tone="gold" onClick={() => gameRef.current?.flip()} />
              <SideButton icon={Settings} label="Settings" tone="violet" onClick={() => setSettings(true)} />
            </div>
          </div>
        </div>
      </GameCanvas3D>

      {/* ── promotion ── */}
      {hud?.pendingPromo && (
        <div className="fixed inset-0 z-40 grid place-items-center px-6" style={{ background: 'rgba(3,6,16,0.72)', height: 'var(--visual-height, 100dvh)' }}>
          <div className="anim-pop rounded-3xl border p-5 w-full max-w-xs text-center" style={{ ...PANEL, borderColor: 'rgba(226,180,86,0.5)' }}>
            <p className="font-display font-bold text-[15px] text-white">Promote your pawn</p>
            <p className="text-[11.5px] text-white/50 mt-1">Choose a piece</p>
            <div className="grid grid-cols-4 gap-2 mt-4">
              {['q', 'r', 'b', 'n'].map((t) => (
                <button
                  key={t}
                  onClick={() => gameRef.current?.choosePromotion(t)}
                  className="h-16 rounded-2xl grid place-items-center border active:scale-95 transition"
                  style={{ background: 'rgba(255,255,255,0.06)', borderColor: 'rgba(226,180,86,0.4)' }}
                >
                  <span className="text-[26px] leading-none" style={{ color: hud.pendingPromo === 'w' ? '#fff' : '#c9b3ff' }}>
                    {GLYPH[hud.pendingPromo][t]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── game over ── */}
      {gameOver && !settings && (
        <div className="fixed inset-0 z-30 grid place-items-center px-6" style={{ background: 'rgba(3,6,16,0.6)', height: 'var(--visual-height, 100dvh)' }}>
          <div className="anim-pop rounded-3xl border p-6 w-full max-w-xs text-center" style={{ ...PANEL, borderColor: 'rgba(226,180,86,0.45)' }}>
            <Crown size={26} className="mx-auto mb-2" style={{ color: '#f0c977' }} />
            <p className="font-display font-bold text-[17px] text-white">{hud?.result || 'Game over'}</p>
            <p className="text-[11.5px] text-white/50 mt-1">{hud?.moveCount ?? 0} moves played</p>
            <div className="flex gap-2 mt-5">
              <button onClick={() => gameRef.current?.restart()} className="btn btn-primary flex-1">Play again</button>
              <button onClick={() => navigate('/')} className="btn btn-ghost flex-1" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}>Exit</button>
            </div>
          </div>
        </div>
      )}

      {/* ── settings ── */}
      {settings && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6"
          style={{ background: 'rgba(3,6,16,0.7)', height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setSettings(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl border p-5 overflow-y-auto"
            style={{ ...PANEL, borderColor: 'rgba(120,160,255,0.3)', maxHeight: 'calc(var(--visual-height, 100dvh) - 1rem)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <p className="font-display font-bold text-[15px] text-white flex items-center gap-2"><Settings size={16} /> Settings</p>
              <button onClick={() => setSettings(false)} className="w-9 h-9 grid place-items-center rounded-full" style={{ background: 'rgba(255,255,255,0.08)', color: '#fff' }}>
                <X size={16} />
              </button>
            </div>

            <p className="text-[11px] uppercase tracking-wider text-white/45 mb-2">Opponent</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'ai', label: 'Computer', icon: Cpu },
                { key: 'pvp', label: '2 Players', icon: Users },
              ].map((o) => (
                <button
                  key={o.key}
                  onClick={() => gameRef.current?.setMode(o.key)}
                  className="flex items-center justify-center gap-2 h-12 rounded-2xl border text-[13px] font-semibold transition"
                  style={{
                    background: mode === o.key ? 'rgba(99,132,255,0.22)' : 'rgba(255,255,255,0.05)',
                    borderColor: mode === o.key ? 'rgba(129,160,255,0.85)' : 'rgba(255,255,255,0.14)',
                    color: '#fff',
                  }}
                >
                  <o.icon size={16} /> {o.label}
                </button>
              ))}
            </div>

            {mode === 'ai' && (
              <>
                <p className="text-[11px] uppercase tracking-wider text-white/45 mt-4 mb-2">Difficulty</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { v: 1, label: 'Easy' },
                    { v: 2, label: 'Medium' },
                    { v: 3, label: 'Hard' },
                  ].map((d) => (
                    <button
                      key={d.v}
                      onClick={() => gameRef.current?.setLevel(d.v)}
                      className="h-11 rounded-2xl border text-[12.5px] font-semibold transition"
                      style={{
                        background: level === d.v ? 'rgba(168,85,247,0.22)' : 'rgba(255,255,255,0.05)',
                        borderColor: level === d.v ? 'rgba(192,132,252,0.85)' : 'rgba(255,255,255,0.14)',
                        color: '#fff',
                      }}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              onClick={() => gameRef.current?.setSound(!hud?.soundOn)}
              className="mt-4 w-full h-12 rounded-2xl border flex items-center justify-between px-4 text-[13px] font-semibold"
              style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.14)', color: '#fff' }}
            >
              <span className="flex items-center gap-2">{hud?.soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />} Sound</span>
              <span className="text-[11.5px]" style={{ color: hud?.soundOn ? '#4ade80' : '#94a3b8' }}>{hud?.soundOn ? 'On' : 'Off'}</span>
            </button>

            <button
              onClick={() => { gameRef.current?.flip(); setSettings(false) }}
              className="mt-2 w-full h-12 rounded-2xl border flex items-center gap-2 px-4 text-[13px] font-semibold"
              style={{ background: 'rgba(255,255,255,0.05)', borderColor: 'rgba(255,255,255,0.14)', color: '#fff' }}
            >
              <Repeat2 size={16} /> Flip the board
            </button>

            <button
              onClick={() => { gameRef.current?.resign(); setSettings(false) }}
              className="mt-2 w-full h-12 rounded-2xl border flex items-center gap-2 px-4 text-[13px] font-semibold"
              style={{ background: 'rgba(239,68,68,0.12)', borderColor: 'rgba(239,68,68,0.4)', color: '#fca5a5' }}
            >
              <Flag size={16} /> Resign this game
            </button>
          </div>
        </div>,
        document.getElementById('app-shell') || document.body,
      )}
    </div>
  )
}
