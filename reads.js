export function getReads() {
  try { return JSON.parse(localStorage.getItem('sspc:reads') || '{}') } catch { return {} }
}

export function getRead(id) {
  return getReads()[id] || null
}

export function markRead(id) {
  try {
    const r = getReads()
    r[id] = new Date().toISOString()
    localStorage.setItem('sspc:reads', JSON.stringify(r))
  } catch {}
}
