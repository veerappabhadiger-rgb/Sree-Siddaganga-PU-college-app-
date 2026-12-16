import { useEffect, useRef } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom'
import { AppProvider, useApp, COLLEGE_NAME } from './hooks/useApp'
import SignIn from './pages/SignIn'
import Home from './pages/Home'
import Materials from './pages/Materials'
import Chat from './pages/Chat'
import Room from './pages/Room'
import Timetable from './pages/Timetable'
import Quiz from './pages/Quiz'
import Profile from './pages/Profile'
import Admin from './pages/Admin'
import Teacher from './pages/Teacher'
import Chess from './pages/Chess'
import { Logo } from './components/UI'
import { Home as HomeIcon, BookOpen, MessageCircle, Sparkles, UserRound, ShieldHalf, CalendarDays, UserCheck, Gamepad2 } from 'lucide-react'

const NAV = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/study', label: 'Study', icon: BookOpen },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
  { to: '/quiz', label: 'Quiz', icon: Sparkles },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = 0 }, [pathname])
  return null
}

function Splash() {
  return (
    <div className="h-full hero-grad flex flex-col items-center justify-center text-white gap-4">
      <div className="w-16 h-16 rounded-3xl bg-white/15 grid place-items-center">
        <Logo size={44} />
      </div>
      <div className="text-center px-8">
        <p className="font-display font-bold text-[19px]">{COLLEGE_NAME}</p>
        <p className="text-[12px] text-white/70 mt-1">Loading your campus…</p>
      </div>
      <div className="w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
    </div>
  )
}

function Sidebar() {
  const { isAdmin, canUpload, canManage, openPeople } = useApp()
  return (
    <aside className="hidden md:flex md:w-60 shrink-0 flex-col border-r p-4 gap-1" style={{ borderColor: 'var(--line)', background: 'var(--surface)', paddingTop: 'calc(env(safe-area-inset-top,0px) + 1rem)' }}>
      <div className="flex items-center gap-2.5 px-1 mb-4">
        <Logo size={38} />
        <div className="leading-tight">
          <p className="font-display font-bold text-[13.5px]">Sree Siddaganga</p>
          <p className="text-[10.5px] text-[var(--muted)]">PU College</p>
        </div>
      </div>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/'}
          className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition ${isActive ? '' : 'hover:bg-[var(--surface-2)]'}`}
          style={({ isActive }) => isActive ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : { color: 'var(--muted)' }}
        >
          <n.icon size={17} /> {n.label}
        </NavLink>
      ))}
      <div className="mt-2 pt-2 border-t space-y-1" style={{ borderColor: 'var(--line)' }}>
        <NavLink to="/timetable" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold ${isActive ? '' : 'hover:bg-[var(--surface-2)]'}`}
          style={({ isActive }) => isActive ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : { color: 'var(--muted)' }}>
          <CalendarDays size={17} /> Timetable
        </NavLink>
        {isAdmin && (
          <NavLink to="/admin" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold ${isActive ? '' : 'hover:bg-[var(--surface-2)]'}`}
            style={({ isActive }) => isActive ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : { color: 'var(--muted)' }}>
            <ShieldHalf size={17} /> Admin
          </NavLink>
        )}
        {canUpload && (
          <NavLink to="/teach" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold ${isActive ? '' : 'hover:bg-[var(--surface-2)]'}`}
            style={({ isActive }) => isActive ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : { color: 'var(--muted)' }}>
            <BookOpen size={17} /> Teacher
          </NavLink>
        )}
        {canManage && (
          <button onClick={openPeople} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold hover:bg-[var(--surface-2)]" style={{ color: 'var(--muted)' }}>
            <UserCheck size={17} /> Manage students
          </button>
        )}
        <NavLink to="/chess" className={({ isActive }) => `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13.5px] font-semibold ${isActive ? '' : 'hover:bg-[var(--surface-2)]'}`}
          style={({ isActive }) => isActive ? { background: 'var(--primary-soft)', color: 'var(--primary)' } : { color: 'var(--muted)' }}>
          <Gamepad2 size={17} /> 3D Chess
        </NavLink>
      </div>
      <div className="mt-auto px-1 pt-4">
        <p className="text-[10.5px] text-[var(--muted)] leading-relaxed">Sree Siddaganga PU College · Tumakuru</p>
      </div>
    </aside>
  )
}

function BottomNav() {
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-20 px-2.5"
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 10px)',
        paddingRight: 'calc(env(safe-area-inset-right, 0px) + 10px)',
      }}
    >
      <div
        className="flex items-stretch gap-0.5 rounded-[26px] px-1.5 py-1.5"
        style={{
          background: 'var(--surface)',
          border: '1px solid rgba(18,21,46,0.06)',
          boxShadow: '0 20px 44px -24px rgba(35,26,110,0.65), 0 2px 10px -6px rgba(35,26,110,0.3)',
          backdropFilter: 'blur(14px)',
        }}
      >
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className="flex-1 flex flex-col items-center justify-center gap-1 py-1.5 min-h-[56px] rounded-[20px] transition"
            style={({ isActive }) => ({
              color: isActive ? 'var(--primary)' : 'var(--muted)',
              background: isActive ? 'var(--primary-soft)' : 'transparent',
            })}
          >
            {({ isActive }) => (
              <>
                <n.icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                <span className="text-[10px] font-semibold tracking-tight">{n.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function Shell() {
  const { user, profile, booting } = useApp()
  const location = useLocation()
  const scrollRef = useRef(null)
  const isRoom = /^\/chat\/(g|d)\//.test(location.pathname)

  if (!user) return <SignIn />
  if (booting) return <Splash />
  if (!profile) return <SignIn />

  // The chess game owns the whole screen (no sidebar, no tab bar).
  if (location.pathname === '/chess') {
    return (
      <Routes>
        <Route path="/chess" element={<Chess />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    )
  }

  return (
    <div className="h-full flex app-bg">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <main ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
          <ScrollReset scrollRef={scrollRef} />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/study" element={<Materials />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/chat/g/:key" element={<Room mode="group" />} />
            <Route path="/chat/d/:id" element={<Room mode="dm" />} />
            <Route path="/timetable" element={<Timetable />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/teach" element={<Teacher />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {!isRoom && <BottomNav />}
      </div>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Shell />
      </AppProvider>
    </HashRouter>
  )
}
