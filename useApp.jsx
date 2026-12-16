import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { social } from '../lib/social'
import { team } from '../lib/team'
import { groupKeyFor } from '../data/curriculum'

export const COLLEGE_NAME = 'Sree Siddaganga PU College'
export const COLLEGE_GROUP = 'key:college'
export const classGroupId = (key) => `key:class-${key}`

/** Roles the owner picks from when approving a student. */
export const PEOPLE_ROLES = [
  { name: 'teacher', label: 'Teacher (can upload notes)', powers: ['read', 'write'] },
  { name: 'admin', label: 'Admin (runs the college)', admin: true },
]
export const PEOPLE_USER_ROLES = [{ name: 'student', label: 'Student' }]

const AppCtx = createContext(null)
export const useApp = () => useContext(AppCtx)

export function AppProvider({ children }) {
  const [user, setUser] = useState(auth.getCurrentUser())
  const [profile, setProfile] = useState(null)
  const [role, setRole] = useState('student')
  const [member, setMember] = useState(null)
  const [canManage, setCanManage] = useState(false)
  const [isOwner, setIsOwner] = useState(false)
  const [booting, setBooting] = useState(true)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('sspc:dark') === '1' } catch { return false }
  })

  useEffect(() => {
    const unsub = auth.onAuthChange((u) => setUser(u || null))
    return () => { try { unsub && unsub() } catch {} }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('theme-dark', dark)
    document.documentElement.style.setProperty('--color-bg', dark ? '7 9 23' : '246 247 253')
    document.body.style.background = dark ? '#070917' : '#f6f7fd'
    try { localStorage.setItem('sspc:dark', dark ? '1' : '0') } catch {}
  }, [dark])

  const loadProfile = useCallback(async (u = auth.getCurrentUser()) => {
    if (!u) { setProfile(null); return null }
    const p = await db.getShared('profiles', u.id)
    setProfile(p || null)
    return p || null
  }, [])

  useEffect(() => {
    let alive = true
    if (!user) {
      setProfile(null)
      setMember(null)
      setCanManage(false)
      setBooting(false)
      return
    }
    setBooting(true)
    ;(async () => {
      try {
        const owner = auth.isAppOwner()
        if (alive) setIsOwner(owner)

        // The college office owns the door: registrations wait for approval.
        if (owner) {
          try {
            await team.setSignup({ signup: 'approval', signupRoles: ['student'], defaultRole: 'student', keep: true })
          } catch {}
          try { await team.setLoginConfig({ loginName: 'phone' }) } catch {}
        }

        try { await social.joinGroup(COLLEGE_GROUP) } catch {}
        if (owner) {
          try { await social.claimGroupOwnership(COLLEGE_GROUP) } catch {}
          try { await social.setRolePowers(COLLEGE_GROUP, 'teacher', ['read', 'write']) } catch {}
        }

        let me = null
        try { me = await team.currentMember() } catch {}
        if (alive) setMember(me)

        let manage = false
        try { manage = await team.canManage() } catch { manage = false }
        if (alive) setCanManage(!!manage)

        let p = null
        try { p = await db.getShared('profiles', user.id) } catch {}
        if (p) {
          const gk = groupKeyFor(p)
          if (gk) { try { await social.joinGroup(classGroupId(gk)) } catch {} }
        }

        let r = 'student'
        if (owner) {
          r = 'admin'
        } else {
          const rosterRole = (me?.role || '').toLowerCase()
          if (rosterRole === 'admin' || rosterRole === 'owner') {
            r = 'admin'
          } else if (rosterRole === 'teacher') {
            r = 'teacher'
          } else {
            let mr = null
            try { mr = await social.getMyRole(COLLEGE_GROUP) } catch {}
            r = mr === 'admin' || mr === 'owner' ? 'admin' : mr === 'teacher' ? 'teacher' : 'student'
          }
          if (r === 'student' && p?.role === 'admin') r = 'admin'
          if (r === 'student' && p?.role === 'teacher') r = 'teacher'
        }
        if (alive) { setProfile(p || null); setRole(r) }
      } catch (e) {
        console.error('boot failed', e)
      } finally {
        if (alive) setBooting(false)
      }
    })()
    return () => { alive = false }
  }, [user?.id])

  const openPeople = useCallback(
    () => team.openAdmin({ roles: PEOPLE_ROLES, userRoles: PEOPLE_USER_ROLES }),
    [],
  )

  const value = {
    user,
    profile,
    member,
    role,
    isOwner,
    canManage,
    booting,
    dark,
    setDark,
    toggleDark: () => setDark((d) => !d),
    loadProfile,
    openPeople,
    isAdmin: role === 'admin',
    canUpload: role === 'teacher' || role === 'admin',
    signOut: () => auth.signOut(),
  }

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}
