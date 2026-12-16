// 3D chess table — scene, interaction and game flow (Three.js via GameCanvas3D).
import * as THREE from 'three'
import { frameShortAxis, sfx, disposeTree } from '../../lib/game3d'
import {
  newGame, legalMoves, apply, inCheck, positionStatus, capturedPieces,
  fileOf, rankOf, idx, toName, other, bestMove,
} from './engine'
import { makeMats, makePiece, woodTexture, labelTexture, radialBackground } from './pieces'

const sqX = (i) => fileOf(i) - 3.5
const sqZ = (i) => 3.5 - rankOf(i)

// ── board geometry ────────────────────────────────────────────────────────

function buildBoard(mats) {
  const group = new THREE.Group()

  const slab = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.42, 9.5), mats.walnut)
  slab.position.y = -0.26
  slab.castShadow = true
  slab.receiveShadow = true
  group.add(slab)

  const rim = new THREE.Mesh(new THREE.BoxGeometry(8.78, 0.1, 8.78), mats.gold)
  rim.position.y = -0.09
  rim.receiveShadow = true
  group.add(rim)

  const lights = [woodTexture('#e2c69c', '#b98d5f'), woodTexture('#dcc095', '#b0844f'), woodTexture('#e7cba4', '#bd9265')]
  const darks = [woodTexture('#96613a', '#6b3f1e'), woodTexture('#8d5a33', '#5f3618'), woodTexture('#9c6740', '#71431f')]

  for (let f = 0; f < 8; f++) {
    for (let r = 0; r < 8; r++) {
      const i = idx(f, r)
      const pool = (f + r) % 2 === 1 ? lights : darks
      const tex = pool[(f * 3 + r * 5) % pool.length]
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.09 })
      const sq = new THREE.Mesh(new THREE.BoxGeometry(1, 0.08, 1), mat)
      sq.position.set(sqX(i), -0.04, sqZ(i))
      sq.receiveShadow = true
      group.add(sq)
    }
  }

  for (let r = 0; r < 8; r++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: labelTexture(String(r + 1)), transparent: true, depthWrite: false }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(-4.55, -0.02, 3.5 - r)
    group.add(m)
  }
  for (let f = 0; f < 8; f++) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.34),
      new THREE.MeshBasicMaterial({ map: labelTexture('ABCDEFGH'[f]), transparent: true, depthWrite: false }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(f - 3.5, -0.02, 4.55)
    group.add(m)
  }

  return group
}

// ── game ──────────────────────────────────────────────────────────────────

export function setup({ renderer, canvas, input, size }) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  const scene = new THREE.Scene()
  scene.background = radialBackground()
  scene.fog = new THREE.Fog(0x060912, 32, 62)

  const camera = new THREE.PerspectiveCamera(45, size.aspect || 1, 0.1, 160)
  const mats = makeMats()

  const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x2a1a45, 1.15)
  scene.add(hemi)

  const key = new THREE.DirectionalLight(0xfff2d8, 2.5)
  key.position.set(5.5, 13, 7)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.left = -8
  key.shadow.camera.right = 8
  key.shadow.camera.top = 8
  key.shadow.camera.bottom = -8
  key.shadow.camera.near = 1
  key.shadow.camera.far = 42
  key.shadow.bias = -0.0009
  key.shadow.camera.updateProjectionMatrix()
  scene.add(key)

  const blueLight = new THREE.PointLight(0x3f6bff, 210, 42, 2)
  blueLight.position.set(-9, 5, 4)
  scene.add(blueLight)

  const violetLight = new THREE.PointLight(0xa855f7, 200, 42, 2)
  violetLight.position.set(9, 5, -3)
  scene.add(violetLight)

  const table = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({ color: 0x0a0f1e, roughness: 0.34, metalness: 0.65 }),
  )
  table.rotation.x = -Math.PI / 2
  table.position.y = -0.48
  table.receiveShadow = true
  scene.add(table)

  const board = buildBoard(mats)
  scene.add(board)

  const piecesGroup = new THREE.Group()
  board.add(piecesGroup)
  const markGroup = new THREE.Group()
  board.add(markGroup)

  const pickPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  )
  pickPlane.rotation.x = -Math.PI / 2
  pickPlane.position.y = 0.02
  board.add(pickPlane)

  const markGeo = {
    dot: new THREE.CircleGeometry(0.15, 24),
    ring: new THREE.RingGeometry(0.35, 0.45, 30),
    square: new THREE.PlaneGeometry(0.94, 0.94),
    last: new THREE.PlaneGeometry(0.98, 0.98),
  }
  const markMat = {
    dot: new THREE.MeshBasicMaterial({ color: 0x8ef0ff, transparent: true, opacity: 0.5, depthWrite: false }),
    ring: new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75, depthWrite: false }),
    select: new THREE.MeshBasicMaterial({ color: 0xf3c76b, transparent: true, opacity: 0.42, depthWrite: false }),
    check: new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.4, depthWrite: false }),
    last: new THREE.MeshBasicMaterial({ color: 0x7aa2ff, transparent: true, opacity: 0.22, depthWrite: false }),
  }

  // ── state ──
  let state = newGame()
  let history = []
  let legal = legalMoves(state)
  let selected = null
  let targets = []
  let pendingPromo = null
  let lastMove = null
  let checkNow = false
  let gameOver = false
  let resultText = ''
  let mode = 'ai'
  let level = 2
  let soundOn = true
  let thinking = false
  let thinkAt = 0
  let flipped = false
  let anims = []
  let meshes = {} // square index -> { group, type, color }

  const beep = (freq, dur, type = 'sine', gain = 0.05, slide = 0) => {
    if (!soundOn) return
    try { sfx.beep({ freq, dur, type, gain, slide }) } catch { /* no audio */ }
  }

  // ── pieces ──
  function addPiece(i, piece) {
    const group = makePiece(piece.t, piece.c, mats)
    group.position.set(sqX(i), 0, sqZ(i))
    piecesGroup.add(group)
    meshes[i] = { group, type: piece.t, color: piece.c }
  }

  function clearPieces() {
    for (const key in meshes) {
      piecesGroup.remove(meshes[key].group)
      disposeTree(meshes[key].group)
    }
    meshes = {}
  }

  function rebuildPieces() {
    clearPieces()
    for (let i = 0; i < 64; i++) {
      const p = state.board[i]
      if (p) addPiece(i, p)
    }
  }

  function clearMarks() {
    while (markGroup.children.length) markGroup.remove(markGroup.children[0])
  }

  function addMark(geo, mat, i, y = 0.008) {
    const m = new THREE.Mesh(geo, mat)
    m.rotation.x = -Math.PI / 2
    m.position.set(sqX(i), y, sqZ(i))
    markGroup.add(m)
  }

  function showMarks() {
    clearMarks()
    if (lastMove) {
      addMark(markGeo.last, markMat.last, lastMove.from, 0.004)
      addMark(markGeo.last, markMat.last, lastMove.to, 0.006)
    }
    if (checkNow) {
      for (let i = 0; i < 64; i++) {
        const p = state.board[i]
        if (p && p.c === state.turn && p.t === 'k') addMark(markGeo.square, markMat.check, i, 0.01)
      }
    }
    if (selected != null) addMark(markGeo.square, markMat.select, selected, 0.012)
    for (const m of targets) {
      const capture = !!state.board[m.to] || m.ep
      addMark(capture ? markGeo.ring : markGeo.dot, capture ? markMat.ring : markMat.dot, m.to, 0.014)
    }
  }

  function syncStatus() {
    legal = legalMoves(state)
    const st = positionStatus(state, legal)
    checkNow = !!st.check
    if (st.over) {
      gameOver = true
      resultText = st.winner
        ? `Checkmate — ${st.winner === 'w' ? 'White' : 'Black'} wins`
        : st.reason === 'fifty' ? 'Draw — 50 move rule' : 'Draw — stalemate'
    } else {
      gameOver = false
      resultText = ''
    }
  }

  // ── move execution ──
  function moveVisuals(move, prevBoard) {
    const mover = prevBoard[move.from]
    const capSq = move.ep ? move.capSq : move.to
    const victim = prevBoard[capSq]

    if (victim && capSq !== move.from) {
      const vm = meshes[capSq]
      if (vm) {
        delete meshes[capSq]
        anims.push({ mesh: vm.group, kind: 'shrink', t: 0, dur: 0.3 })
      }
    }

    const moving = meshes[move.from]
    if (moving) {
      delete meshes[move.from]
      meshes[move.to] = moving
      anims.push({
        mesh: moving.group,
        kind: 'slide',
        t: 0,
        dur: 0.32,
        from: moving.group.position.clone(),
        to: new THREE.Vector3(sqX(move.to), 0, sqZ(move.to)),
        arc: moving.type === 'n' ? 0.55 : 0.1,
      })
    }

    if (move.castle) {
      const rook = meshes[move.rookFrom]
      if (rook) {
        delete meshes[move.rookFrom]
        meshes[move.rookTo] = rook
        anims.push({
          mesh: rook.group,
          kind: 'slide',
          t: 0,
          dur: 0.34,
          from: rook.group.position.clone(),
          to: new THREE.Vector3(sqX(move.rookTo), 0, sqZ(move.rookTo)),
          arc: 0.08,
        })
      }
    }

    if (move.promo) {
      const old = meshes[move.to]
      if (old) {
        anims = anims.filter((a) => a.mesh !== old.group)
        piecesGroup.remove(old.group)
        disposeTree(old.group)
        delete meshes[move.to]
      }
      addPiece(move.to, { t: move.promo, c: mover.c })
    }
  }

  function commitMove(move) {
    const prevBoard = state.board
    const wasCapture = !!prevBoard[move.ep ? move.capSq : move.to]

    history.push(state)
    if (history.length > 240) history.shift()

    moveVisuals(move, prevBoard)
    state = apply(state, move)
    lastMove = move
    selected = null
    targets = []
    syncStatus()
    showMarks()

    if (wasCapture) beep(180, 0.1, 'triangle', 0.07, -40)
    else beep(330 + Math.random() * 40, 0.055, 'sine', 0.045, -20)

    if (checkNow && !gameOver) beep(760, 0.09, 'square', 0.05, 120)
    if (gameOver) {
      beep(520, 0.16, 'sine', 0.06)
      setTimeout(() => beep(660, 0.2, 'sine', 0.06), 150)
      return
    }
    if (mode === 'ai' && state.turn === 'b') {
      thinking = true
      thinkAt = performance.now() + 380
    }
  }

  function runAi() {
    try {
      const move = bestMove(state, level >= 3 ? 3 : level >= 2 ? 2 : 1)
      if (move) commitMove(move)
    } catch (err) {
      console.error('chess ai failed', err)
    }
    thinking = false
  }

  function applyPromotion(type) {
    if (!pendingPromo) return
    const move = legal.find(
      (m) => m.from === pendingPromo.from && m.to === pendingPromo.to && m.promo === type,
    )
    pendingPromo = null
    if (move) commitMove(move)
    else showMarks()
  }

  function onSquare(i) {
    if (i < 0 || gameOver || thinking || pendingPromo) return
    if (mode === 'ai' && state.turn === 'b') return

    if (selected != null) {
      const hit = targets.filter((m) => m.to === i)
      if (hit.length) {
        if (hit.length > 1 && hit[0].promo) {
          pendingPromo = { from: hit[0].from, to: hit[0].to }
          showMarks()
          beep(620, 0.06, 'sine', 0.05)
          return
        }
        commitMove(hit[0])
        return
      }
    }

    const piece = state.board[i]
    if (piece && piece.c === state.turn) {
      selected = i
      targets = legal.filter((m) => m.from === i)
      showMarks()
      beep(560, 0.04, 'sine', 0.035)
    } else {
      selected = null
      targets = []
      showMarks()
    }
  }

  // ── camera framing ──
  let viewW = size.width
  let viewH = size.height
  function applyView(width, height) {
    viewW = width
    viewH = height
    const aspect = Math.max(0.2, width / Math.max(1, height))
    const portrait = aspect < 1.05
    const tilt = portrait ? 66 : 47
    const dist = portrait ? 18 : 15
    const rad = (tilt * Math.PI) / 180
    camera.position.set(0, Math.sin(rad) * dist, Math.cos(rad) * dist * (flipped ? -1 : 1))
    camera.lookAt(0, 0.1, 0)
    frameShortAxis(camera, {
      width,
      height,
      worldShort: portrait ? 11.4 : 9.6,
      distance: dist,
    })
  }
  applyView(size.width, size.height)
  rebuildPieces()
  syncStatus()
  showMarks()

  // ── pick ──
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()

  function pickSquare() {
    ndc.set(input.pointer.x * 2 - 1, -(input.pointer.y * 2 - 1))
    raycaster.setFromCamera(ndc, camera)
    const hit = raycaster.intersectObject(pickPlane, false)[0]
    if (!hit) return -1
    const f = Math.floor(hit.point.x + 4)
    const r = Math.floor(4 - hit.point.z)
    if (f < 0 || f > 7 || r < 0 || r > 7) return -1
    return idx(f, r)
  }

  // ── public surface ──
  function statusText() {
    if (gameOver) return resultText
    if (pendingPromo) return 'Choose your piece'
    if (thinking) return 'Thinking…'
    if (checkNow) return 'Check!'
    if (mode === 'ai' && state.turn === 'b') return "Opponent's Move"
    return 'Your Move'
  }

  const game = {
    scene,
    camera,
    resize({ width, height }) {
      applyView(width, height)
    },
    update(dt) {
      for (let k = anims.length - 1; k >= 0; k--) {
        const a = anims[k]
        a.t += dt / a.dur
        const p = Math.min(1, a.t)
        if (a.kind === 'slide') {
          const e = 1 - Math.pow(1 - p, 3)
          a.mesh.position.lerpVectors(a.from, a.to, e)
          a.mesh.position.y = Math.sin(p * Math.PI) * a.arc
          if (p >= 1) {
            a.mesh.position.copy(a.to)
            anims.splice(k, 1)
          }
        } else {
          a.mesh.scale.setScalar(Math.max(0.001, 1 - p))
          a.mesh.position.y = p * 0.35
          a.mesh.rotation.y = p * 1.6
          if (p >= 1) {
            piecesGroup.remove(a.mesh)
            disposeTree(a.mesh)
            anims.splice(k, 1)
          }
        }
      }

      if (thinking && performance.now() >= thinkAt) runAi()

      if (input.tapped) {
        const i = pickSquare()
        if (i >= 0) onSquare(i)
      }

      // subtle idle glow breathing
      const t = performance.now() / 1000
      blueLight.intensity = 200 + Math.sin(t * 0.7) * 26
      violetLight.intensity = 192 + Math.cos(t * 0.6) * 24
    },
    start() {
      if (gameOver) game.restart()
    },
    restart() {
      state = newGame()
      history = []
      selected = null
      targets = []
      pendingPromo = null
      lastMove = null
      thinking = false
      anims = []
      rebuildPieces()
      syncStatus()
      showMarks()
      beep(420, 0.08, 'sine', 0.05, 60)
    },
    undo() {
      if (thinking || !history.length) return
      let prev = history.pop()
      if (mode === 'ai' && prev.turn === 'b' && history.length) prev = history.pop()
      state = prev
      selected = null
      targets = []
      pendingPromo = null
      lastMove = null
      anims = []
      rebuildPieces()
      syncStatus()
      showMarks()
      beep(300, 0.07, 'sine', 0.04, -60)
    },
    flip() {
      flipped = !flipped
      applyView(viewW, viewH)
    },
    choosePromotion(type) {
      applyPromotion(type)
    },
    setMode(next) {
      mode = next
      thinking = false
      if (mode === 'ai' && state.turn === 'b') {
        thinking = true
        thinkAt = performance.now() + 500
      }
    },
    setLevel(next) {
      level = next
    },
    setSound(on) {
      soundOn = !!on
      if (soundOn) beep(600, 0.05, 'sine', 0.05)
    },
    resign() {
      if (gameOver) return
      gameOver = true
      const loser = mode === 'ai' ? 'w' : state.turn
      resultText = `Resigned — ${other(loser) === 'w' ? 'White' : 'Black'} wins`
      checkNow = false
      showMarks()
    },
    state() {
      const caps = capturedPieces(state.board)
      return {
        running: true,
        score: history.length,
        gameOver,
        turn: state.turn,
        mode,
        level,
        thinking,
        soundOn,
        flipped,
        check: checkNow,
        pendingPromo: pendingPromo ? state.turn : null,
        status: statusText(),
        result: resultText,
        lastMove: lastMove ? `${toName(lastMove.from)}${toName(lastMove.to)}` : '',
        moveCount: history.length,
        capturedByWhite: caps.byWhite,
        capturedByBlack: caps.byBlack,
      }
    },
    _debug: { pickSquare, getState: () => state },
  }

  return game
}
