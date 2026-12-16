// 3D chess piece + board material builders (pure Three.js geometry).
import * as THREE from 'three'

export function makeMats() {
  return {
    white: new THREE.MeshStandardMaterial({ color: 0xf6eddc, roughness: 0.3, metalness: 0.12 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1a1e2c, roughness: 0.26, metalness: 0.44 }),
    walnut: new THREE.MeshStandardMaterial({ color: 0x4b2b17, roughness: 0.44, metalness: 0.2 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.34, metalness: 0.8 }),
  }
}

// Lathe profiles — [radius, height] from the base up.
const PROFILES = {
  p: [[0, 0], [0.26, 0], [0.29, 0.05], [0.27, 0.1], [0.17, 0.15], [0.145, 0.24], [0.145, 0.44], [0.195, 0.5], [0.195, 0.55], [0.12, 0.59], [0, 0.6]],
  r: [[0, 0], [0.3, 0], [0.33, 0.06], [0.31, 0.11], [0.24, 0.17], [0.235, 0.58], [0.29, 0.64], [0.31, 0.7], [0.3, 0.86], [0.24, 0.9], [0.13, 0.9], [0, 0.88]],
  b: [[0, 0], [0.29, 0], [0.32, 0.06], [0.28, 0.12], [0.16, 0.2], [0.145, 0.52], [0.19, 0.58], [0.13, 0.63], [0.19, 0.7], [0.21, 0.82], [0.14, 0.96], [0.06, 1.04], [0, 1.05]],
  q: [[0, 0], [0.31, 0], [0.34, 0.06], [0.3, 0.12], [0.17, 0.21], [0.155, 0.66], [0.2, 0.72], [0.26, 0.78], [0.235, 0.86], [0.3, 0.98], [0.335, 1.14], [0.3, 1.22], [0.18, 1.28], [0, 1.3]],
  k: [[0, 0], [0.32, 0], [0.35, 0.06], [0.31, 0.12], [0.18, 0.22], [0.165, 0.74], [0.21, 0.8], [0.27, 0.86], [0.245, 0.94], [0.31, 1.06], [0.345, 1.22], [0.31, 1.3], [0.19, 1.36], [0, 1.38]],
  n: [[0, 0], [0.3, 0], [0.33, 0.06], [0.3, 0.12], [0.22, 0.18], [0.2, 0.28], [0.23, 0.32], [0.26, 0.36], [0, 0.38]],
}

function lathe(points, material, segments = 26) {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y))
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(vecs, segments), material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function knightHead(material) {
  const s = new THREE.Shape()
  s.moveTo(-0.17, 0)
  s.lineTo(-0.21, 0.26)
  s.quadraticCurveTo(-0.2, 0.46, -0.04, 0.54)
  s.lineTo(-0.06, 0.7)
  s.lineTo(0.06, 0.58)
  s.quadraticCurveTo(0.14, 0.62, 0.2, 0.54)
  s.quadraticCurveTo(0.34, 0.52, 0.42, 0.4)
  s.quadraticCurveTo(0.5, 0.28, 0.34, 0.24)
  s.quadraticCurveTo(0.22, 0.22, 0.17, 0.12)
  s.lineTo(0.14, 0)
  s.lineTo(-0.17, 0)
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.24,
    bevelEnabled: true,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 2,
    curveSegments: 10,
  })
  geo.translate(0, 0, -0.12)
  const mesh = new THREE.Mesh(geo, material)
  mesh.castShadow = true
  mesh.position.y = 0.31
  return mesh
}

export function makePiece(type, color, mats) {
  // Each piece owns its material so disposing one never breaks the others.
  const material = color === 'w' ? mats.white.clone() : mats.black.clone()
  const group = new THREE.Group()
  group.add(lathe(PROFILES[type], material))

  if (type === 'p') {
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 16), material)
    head.position.y = 0.71
    head.castShadow = true
    group.add(head)
  }

  if (type === 'r') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.1), material)
      merlon.position.set(Math.cos(a) * 0.235, 0.96, Math.sin(a) * 0.235)
      merlon.rotation.y = -a
      merlon.castShadow = true
      group.add(merlon)
    }
  }

  if (type === 'n') {
    const head = knightHead(material)
    head.rotation.y = color === 'w' ? Math.PI / 2 : -Math.PI / 2
    group.add(head)
  }

  if (type === 'b') {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), material)
    ball.position.y = 1.09
    ball.castShadow = true
    group.add(ball)
  }

  if (type === 'q') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const spike = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), material)
      spike.position.set(Math.cos(a) * 0.27, 1.26, Math.sin(a) * 0.27)
      spike.castShadow = true
      group.add(spike)
    }
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), material)
    top.position.y = 1.33
    top.castShadow = true
    group.add(top)
  }

  if (type === 'k') {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.26, 0.075), material)
    upright.position.y = 1.5
    upright.castShadow = true
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.07), material)
    crossbar.position.y = 1.49
    crossbar.castShadow = true
    group.add(upright, crossbar)
  }

  return group
}

// ── Procedural textures ───────────────────────────────────────────────────

export function woodTexture(base, dark) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = base
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 200; i++) {
    const y = Math.random() * 256
    g.strokeStyle = Math.random() > 0.45 ? dark : '#ffffff'
    g.globalAlpha = 0.04 + Math.random() * 0.1
    g.lineWidth = 0.6 + Math.random() * 3.4
    g.beginPath()
    g.moveTo(-12, y)
    g.bezierCurveTo(70, y + (Math.random() - 0.5) * 24, 170, y + (Math.random() - 0.5) * 24, 268, y + (Math.random() - 0.5) * 16)
    g.stroke()
  }
  g.globalAlpha = 1
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function labelTexture(char) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')
  g.clearRect(0, 0, 128, 128)
  g.font = '700 78px Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#f0d9a8'
  g.fillText(char, 64, 68)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function radialBackground() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const g = c.getContext('2d')
  const base = g.createRadialGradient(256, 300, 30, 256, 300, 380)
  base.addColorStop(0, '#1b2550')
  base.addColorStop(0.45, '#101833')
  base.addColorStop(1, '#04060e')
  g.fillStyle = base
  g.fillRect(0, 0, 512, 512)

  const blue = g.createRadialGradient(40, 180, 10, 40, 180, 260)
  blue.addColorStop(0, 'rgba(45,110,255,0.55)')
  blue.addColorStop(1, 'rgba(45,110,255,0)')
  g.fillStyle = blue
  g.fillRect(0, 0, 512, 512)

  const violet = g.createRadialGradient(480, 200, 10, 480, 200, 270)
  violet.addColorStop(0, 'rgba(168,85,247,0.5)')
  violet.addColorStop(1, 'rgba(168,85,247,0)')
  g.fillStyle = violet
  g.fillRect(0, 0, 512, 512)

  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
