// Pure chess rules — no rendering, no platform imports.
// Board index: i = rankIndex * 8 + fileIndex  (rankIndex 0 = rank 1, fileIndex 0 = file a)

export const FILES = 'abcdefgh'

export const fileOf = (i) => i % 8
export const rankOf = (i) => (i - (i % 8)) / 8
export const idx = (f, r) => r * 8 + f
export const toName = (i) => FILES[fileOf(i)] + (rankOf(i) + 1)
export const onBoard = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8
export const other = (c) => (c === 'w' ? 'b' : 'w')

const BACK = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const DIAG = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const KING = [...DIAG, ...ORTH]

export const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

export function initialBoard() {
  const b = new Array(64).fill(null)
  for (let f = 0; f < 8; f++) {
    b[idx(f, 0)] = { t: BACK[f], c: 'w' }
    b[idx(f, 1)] = { t: 'p', c: 'w' }
    b[idx(f, 6)] = { t: 'p', c: 'b' }
    b[idx(f, 7)] = { t: BACK[f], c: 'b' }
  }
  return b
}

export function newGame() {
  return {
    board: initialBoard(),
    turn: 'w',
    castling: { wk: true, wq: true, bk: true, bq: true },
    ep: -1,
    halfmove: 0,
    fullmove: 1,
  }
}

export function cloneState(s) {
  return {
    board: s.board.map((p) => (p ? { t: p.t, c: p.c } : null)),
    turn: s.turn,
    castling: { ...s.castling },
    ep: s.ep,
    halfmove: s.halfmove,
    fullmove: s.fullmove,
  }
}

export function findKing(b, color) {
  for (let i = 0; i < 64; i++) {
    const p = b[i]
    if (p && p.c === color && p.t === 'k') return i
  }
  return -1
}

export function isAttacked(b, target, by) {
  if (target < 0) return false
  const tf = fileOf(target)
  const tr = rankOf(target)

  // pawns
  const pr = tr + (by === 'w' ? -1 : 1)
  for (const df of [-1, 1]) {
    const f = tf + df
    if (onBoard(f, pr)) {
      const p = b[idx(f, pr)]
      if (p && p.c === by && p.t === 'p') return true
    }
  }
  // knights
  for (const [df, dr] of KNIGHT) {
    const f = tf + df
    const r = tr + dr
    if (!onBoard(f, r)) continue
    const p = b[idx(f, r)]
    if (p && p.c === by && p.t === 'n') return true
  }
  // king
  for (const [df, dr] of KING) {
    const f = tf + df
    const r = tr + dr
    if (!onBoard(f, r)) continue
    const p = b[idx(f, r)]
    if (p && p.c === by && p.t === 'k') return true
  }
  // sliding: rook / queen
  for (const [df, dr] of ORTH) {
    let f = tf + df
    let r = tr + dr
    while (onBoard(f, r)) {
      const p = b[idx(f, r)]
      if (p) {
        if (p.c === by && (p.t === 'r' || p.t === 'q')) return true
        break
      }
      f += df
      r += dr
    }
  }
  // sliding: bishop / queen
  for (const [df, dr] of DIAG) {
    let f = tf + df
    let r = tr + dr
    while (onBoard(f, r)) {
      const p = b[idx(f, r)]
      if (p) {
        if (p.c === by && (p.t === 'b' || p.t === 'q')) return true
        break
      }
      f += df
      r += dr
    }
  }
  return false
}

export function inCheck(b, color) {
  return isAttacked(b, findKing(b, color), other(color))
}

function pushPawn(out, from, to, promo, extra) {
  if (promo) {
    for (const p of ['q', 'r', 'b', 'n']) out.push({ from, to, promo: p, ...extra })
  } else {
    out.push({ from, to, ...extra })
  }
}

export function pseudoMoves(state, color = state.turn) {
  const b = state.board
  const out = []
  for (let i = 0; i < 64; i++) {
    const p = b[i]
    if (!p || p.c !== color) continue
    const f = fileOf(i)
    const r = rankOf(i)

    if (p.t === 'p') {
      const dir = color === 'w' ? 1 : -1
      const startRank = color === 'w' ? 1 : 6
      const promoRank = color === 'w' ? 7 : 0
      const one = r + dir
      if (onBoard(f, one) && !b[idx(f, one)]) {
        pushPawn(out, i, idx(f, one), one === promoRank)
        if (r === startRank && !b[idx(f, r + 2 * dir)]) {
          out.push({ from: i, to: idx(f, r + 2 * dir), dbl: true })
        }
      }
      for (const df of [-1, 1]) {
        const nf = f + df
        const nr = r + dir
        if (!onBoard(nf, nr)) continue
        const to = idx(nf, nr)
        if (b[to] && b[to].c !== color) pushPawn(out, i, to, nr === promoRank)
        else if (!b[to] && to === state.ep) out.push({ from: i, to, ep: true, capSq: idx(nf, r) })
      }
      continue
    }

    if (p.t === 'n' || p.t === 'k') {
      for (const [df, dr] of p.t === 'n' ? KNIGHT : KING) {
        const nf = f + df
        const nr = r + dr
        if (!onBoard(nf, nr)) continue
        const to = idx(nf, nr)
        if (!b[to] || b[to].c !== color) out.push({ from: i, to })
      }
      if (p.t === 'k') {
        const home = color === 'w' ? 0 : 7
        const enemy = other(color)
        if (r === home && f === 4 && !isAttacked(b, i, enemy)) {
          const kRight = color === 'w' ? state.castling.wk : state.castling.bk
          const qRight = color === 'w' ? state.castling.wq : state.castling.bq
          if (kRight && !b[idx(5, home)] && !b[idx(6, home)] &&
            !isAttacked(b, idx(5, home), enemy) && !isAttacked(b, idx(6, home), enemy)) {
            out.push({ from: i, to: idx(6, home), castle: 'k', rookFrom: idx(7, home), rookTo: idx(5, home) })
          }
          if (qRight && !b[idx(3, home)] && !b[idx(2, home)] && !b[idx(1, home)] &&
            !isAttacked(b, idx(3, home), enemy) && !isAttacked(b, idx(2, home), enemy)) {
            out.push({ from: i, to: idx(2, home), castle: 'q', rookFrom: idx(0, home), rookTo: idx(3, home) })
          }
        }
      }
      continue
    }

    const dirs = p.t === 'b' ? DIAG : p.t === 'r' ? ORTH : KING
    for (const [df, dr] of dirs) {
      let nf = f + df
      let nr = r + dr
      while (onBoard(nf, nr)) {
        const to = idx(nf, nr)
        if (!b[to]) out.push({ from: i, to })
        else {
          if (b[to].c !== color) out.push({ from: i, to })
          break
        }
        nf += df
        nr += dr
      }
    }
  }
  return out
}

export function apply(state, move) {
  const s = cloneState(state)
  const b = s.board
  const p = b[move.from]
  const capSq = move.ep ? move.capSq : move.to
  const captured = b[capSq]

  b[move.to] = move.promo ? { t: move.promo, c: p.c } : { t: p.t, c: p.c }
  b[move.from] = null
  if (move.ep) b[move.capSq] = null
  if (move.castle) {
    b[move.rookTo] = b[move.rookFrom]
    b[move.rookFrom] = null
  }

  if (p.t === 'k') {
    if (p.c === 'w') { s.castling.wk = false; s.castling.wq = false }
    else { s.castling.bk = false; s.castling.bq = false }
  }
  if (p.t === 'r') {
    if (move.from === 0) s.castling.wq = false
    if (move.from === 7) s.castling.wk = false
    if (move.from === 56) s.castling.bq = false
    if (move.from === 63) s.castling.bk = false
  }
  if (capSq === 0) s.castling.wq = false
  if (capSq === 7) s.castling.wk = false
  if (capSq === 56) s.castling.bq = false
  if (capSq === 63) s.castling.bk = false

  s.ep = move.dbl ? (move.from + move.to) / 2 : -1
  s.halfmove = captured || p.t === 'p' ? 0 : s.halfmove + 1
  if (s.turn === 'b') s.fullmove += 1
  s.turn = other(s.turn)
  return s
}

export function legalMoves(state, color = state.turn) {
  const out = []
  for (const m of pseudoMoves(state, color)) {
    const next = apply(state, m)
    if (!inCheck(next.board, color)) out.push(m)
  }
  return out
}

export function positionStatus(state, movesMaybe) {
  const moves = movesMaybe || legalMoves(state, state.turn)
  const check = inCheck(state.board, state.turn)
  if (!moves.length) {
    if (check) return { over: true, winner: other(state.turn), reason: 'checkmate', check: true }
    return { over: true, winner: null, reason: 'stalemate', check: false }
  }
  if (state.halfmove >= 100) return { over: true, winner: null, reason: 'fifty', check }
  return { over: false, check }
}

export function capturedPieces(board) {
  const base = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 }
  const left = { w: { ...base }, b: { ...base } }
  for (const p of board) if (p) left[p.c][p.t] -= 1
  const list = (side) => {
    const out = []
    for (const t of ['q', 'r', 'b', 'n', 'p']) {
      for (let i = 0; i < Math.max(0, base[t] - left[side][t]); i++) out.push(t)
    }
    return out
  }
  return { byWhite: list('b'), byBlack: list('w') }
}

// ── Simple engine for the computer opponent ────────────────────────────────

function evalFor(state, color) {
  let score = 0
  for (let i = 0; i < 64; i++) {
    const p = state.board[i]
    if (!p) continue
    let v = PIECE_VALUE[p.t]
    if (p.t !== 'k') {
      const f = fileOf(i)
      const r = rankOf(i)
      const center = Math.abs(3.5 - f) + Math.abs(3.5 - r)
      v += Math.round((7 - center) * 3)
      if (p.t === 'p') v += (p.c === 'w' ? r : 7 - r) * 5
    }
    score += p.c === color ? v : -v
  }
  return score
}

function ordered(moves, state) {
  const b = state.board
  return moves.slice().sort((a, z) => {
    const sa = (b[a.to] ? 10 : 0) + (a.promo === 'q' ? 9 : 0)
    const sz = (b[z.to] ? 10 : 0) + (z.promo === 'q' ? 9 : 0)
    return sz - sa
  })
}

function search(state, depth, alpha, beta) {
  const me = state.turn
  const moves = legalMoves(state, me)
  if (!moves.length) return inCheck(state.board, me) ? -100000 - depth : 0
  if (depth <= 0) return evalFor(state, me)
  let best = -Infinity
  for (const m of ordered(moves, state)) {
    const score = -search(apply(state, m), depth - 1, -beta, -alpha)
    if (score > best) best = score
    if (best > alpha) alpha = best
    if (alpha >= beta) break
  }
  return best
}

export function bestMove(state, depth = 2) {
  const moves = legalMoves(state, state.turn)
  if (!moves.length) return null
  let best = -Infinity
  let pick = []
  let alpha = -Infinity
  for (const m of ordered(moves, state)) {
    const score = -search(apply(state, m), depth - 1, -Infinity, -alpha)
    if (score > best) {
      best = score
      pick = [m]
    } else if (score === best) {
      pick.push(m)
    }
    if (score > alpha) alpha = score
  }
  return pick[Math.floor(Math.random() * pick.length)] || moves[0]
}
