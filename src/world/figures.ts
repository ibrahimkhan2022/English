import { BufferGeometry, CanvasTexture, CapsuleGeometry, LatheGeometry, RepeatWrapping, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * Human silhouettes: deliberately simple, dark and anonymous. No costume,
 * regalia or symbols. They are people working and gathering, nothing more.
 */
function strip(g: BufferGeometry) {
  const out = g.index ? g.toNonIndexed() : g
  out.deleteAttribute('uv')
  return out
}

export function standingFigure(): BufferGeometry {
  const legL = new CapsuleGeometry(0.1, 0.72, 3, 6).translate(-0.1, 0.46, 0)
  const legR = new CapsuleGeometry(0.1, 0.72, 3, 6).translate(0.1, 0.46, 0)
  const torso = new CapsuleGeometry(0.2, 0.42, 3, 8).translate(0, 1.18, 0)
  const armL = new CapsuleGeometry(0.06, 0.5, 2, 5).translate(-0.27, 1.12, 0)
  const armR = new CapsuleGeometry(0.06, 0.5, 2, 5).translate(0.27, 1.12, 0)
  const head = new SphereGeometry(0.13, 10, 8).translate(0, 1.64, 0)
  const g = mergeGeometries([legL, legR, torso, armL, armR, head].map(strip))!
  g.computeVertexNormals()
  return g
}

export function bendingFigure(): BufferGeometry {
  const legL = new CapsuleGeometry(0.1, 0.62, 3, 6).translate(-0.1, 0.42, 0)
  const legR = new CapsuleGeometry(0.1, 0.62, 3, 6).translate(0.1, 0.42, 0)
  const a = 1.15
  const hipY = 0.82
  const dirY = Math.cos(a), dirZ = Math.sin(a)
  const torso = new CapsuleGeometry(0.19, 0.42, 3, 8).rotateX(a).translate(0, hipY + dirY * 0.38, dirZ * 0.38)
  const head = new SphereGeometry(0.13, 10, 8).translate(0, hipY + dirY * 0.8 + 0.04, dirZ * 0.8)
  const armL = new CapsuleGeometry(0.055, 0.48, 2, 5).translate(-0.2, hipY + dirY * 0.62 - 0.3, dirZ * 0.62)
  const armR = new CapsuleGeometry(0.055, 0.48, 2, 5).translate(0.2, hipY + dirY * 0.62 - 0.3, dirZ * 0.62 + 0.05)
  const g = mergeGeometries([legL, legR, torso, head, armL, armR].map(strip))!
  g.computeVertexNormals()
  return g
}

let wicker: CanvasTexture | null = null
export function wickerTexture() {
  if (wicker) return wicker
  const c = document.createElement('canvas')
  c.width = 128; c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#8c6a48'
  g.fillRect(0, 0, 128, 64)
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 128; x += 16) {
      const off = (y / 8) % 2 ? 8 : 0
      g.fillStyle = 'rgba(190,150,100,0.55)'
      g.fillRect(x + off, y + 1, 12, 6)
      g.fillStyle = 'rgba(50,35,20,0.5)'
      g.fillRect(x + off + 12, y, 2, 8)
    }
    g.fillStyle = 'rgba(40,28,16,0.45)'
    g.fillRect(0, y, 128, 1)
  }
  wicker = new CanvasTexture(c)
  wicker.colorSpace = SRGBColorSpace
  wicker.wrapS = wicker.wrapT = RepeatWrapping
  wicker.repeat.set(3, 1)
  return wicker
}

export function basketGeometry(): BufferGeometry {
  const pts = [
    new Vector2(0.0, 0.0), new Vector2(0.15, 0.0), new Vector2(0.19, 0.03), new Vector2(0.22, 0.14),
    new Vector2(0.245, 0.26), new Vector2(0.255, 0.28),
  ]
  const body = new LatheGeometry(pts, 18)
  const handle = new TorusGeometry(0.23, 0.014, 5, 20, Math.PI).translate(0, 0.28, 0)
  const g = mergeGeometries([body.toNonIndexed(), handle.toNonIndexed()])!
  g.computeVertexNormals()
  return g
}

let slats: CanvasTexture | null = null
export function crateTexture() {
  if (slats) return slats
  const c = document.createElement('canvas')
  c.width = 64; c.height = 64
  const g = c.getContext('2d')!
  g.fillStyle = '#a3825e'
  g.fillRect(0, 0, 64, 64)
  for (let y = 0; y < 64; y += 16) {
    g.fillStyle = 'rgba(60,40,25,0.65)'
    g.fillRect(0, y + 12, 64, 4)
    g.fillStyle = 'rgba(255,230,190,0.12)'
    g.fillRect(0, y, 64, 2)
  }
  g.strokeStyle = 'rgba(60,40,25,0.6)'
  g.lineWidth = 3
  g.strokeRect(1.5, 1.5, 61, 61)
  slats = new CanvasTexture(c)
  slats.colorSpace = SRGBColorSpace
  return slats
}
