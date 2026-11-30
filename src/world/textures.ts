import { CanvasTexture, SRGBColorSpace, Texture } from 'three'
import { mulberry32 } from './noise'

/** All textures are painted procedurally, so nothing can fail to load. */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function finish(c: HTMLCanvasElement): Texture {
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

const cache = new Map<string, Texture>()
function memo(key: string, make: () => Texture) {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key)!
}

export const glowTexture = () =>
  memo('glow', () => {
    const [c, g] = canvas(128, 128)
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grd.addColorStop(0, 'rgba(255,255,255,1)')
    grd.addColorStop(0.25, 'rgba(255,255,255,0.55)')
    grd.addColorStop(0.6, 'rgba(255,255,255,0.12)')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.fillRect(0, 0, 128, 128)
    return finish(c)
  })

export const cloudTexture = () =>
  memo('cloud', () => {
    const [c, g] = canvas(256, 128)
    const r = mulberry32(42)
    for (let i = 0; i < 26; i++) {
      const x = 40 + r() * 176
      const y = 50 + r() * 40 - Math.abs(x - 128) * 0.12
      const rad = 18 + r() * 34
      const grd = g.createRadialGradient(x, y, 0, x, y, rad)
      grd.addColorStop(0, 'rgba(255,255,255,0.32)')
      grd.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = grd
      g.beginPath()
      g.arc(x, y, rad, 0, Math.PI * 2)
      g.fill()
    }
    return finish(c)
  })

function paperBase(g: CanvasRenderingContext2D, w: number, h: number, tone: string, seed: number) {
  const r = mulberry32(seed)
  g.fillStyle = tone
  g.fillRect(0, 0, w, h)
  // fibres and age spots
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(90,70,45,${r() * 0.05})`
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, 'rgba(80,55,30,0.35)')
  g.fillStyle = vg
  g.fillRect(0, 0, w, h)
}

/** An aged land document: abstract script lines, a plotted parcel and a seal. No legible words. */
export const documentTexture = () =>
  memo('document', () => {
    const w = 256, h = 340
    const [c, g] = canvas(w, h)
    paperBase(g, w, h, '#d7c7a5', 7)
    const r = mulberry32(11)
    g.strokeStyle = 'rgba(70,52,38,0.55)'
    g.lineWidth = 1.4
    for (let y = 40; y < 170; y += 12) {
      let x = 26
      g.beginPath()
      g.moveTo(x, y)
      while (x < w - 30) {
        const seg = 8 + r() * 26
        for (let s = 0; s < seg; s += 3) g.lineTo(x + s, y + Math.sin((x + s) * 0.9) * 1.6)
        x += seg + 6
        g.moveTo(x, y)
      }
      g.stroke()
    }
    // plotted parcel
    g.strokeStyle = 'rgba(120,80,50,0.8)'
    g.lineWidth = 1.6
    g.strokeRect(40, 190, 176, 100)
    g.beginPath()
    g.moveTo(40, 240); g.lineTo(216, 240)
    g.moveTo(128, 190); g.lineTo(128, 290)
    g.stroke()
    g.setLineDash([3, 4])
    g.beginPath()
    g.moveTo(40, 190); g.lineTo(216, 290)
    g.stroke()
    g.setLineDash([])
    // seal
    g.fillStyle = 'rgba(167,94,67,0.75)'
    g.beginPath(); g.arc(206, 310, 14, 0, Math.PI * 2); g.fill()
    return finish(c)
  })

/** A newspaper page: masthead bar and columns of grey text-lines (illegible on purpose). */
export const newspaperTexture = () =>
  memo('newspaper', () => {
    const w = 256, h = 340
    const [c, g] = canvas(w, h)
    paperBase(g, w, h, '#e3dccb', 19)
    const r = mulberry32(23)
    g.fillStyle = 'rgba(30,30,30,0.8)'
    g.fillRect(18, 16, w - 36, 22)
    g.fillStyle = 'rgba(30,30,30,0.55)'
    g.fillRect(18, 46, w - 36, 2)
    g.fillRect(18, 56, w * 0.62, 12)
    const cols = 3
    const cw = (w - 36 - (cols - 1) * 8) / cols
    for (let col = 0; col < cols; col++) {
      const x0 = 18 + col * (cw + 8)
      for (let y = 80; y < h - 18; y += 7) {
        const len = cw * (0.7 + r() * 0.3)
        g.fillStyle = `rgba(40,40,40,${0.25 + r() * 0.2})`
        g.fillRect(x0, y, len, 2.4)
      }
    }
    g.fillStyle = 'rgba(60,60,60,0.25)'
    g.fillRect(18 + cw + 8, 82, cw * 2 + 8, 70)
    return finish(c)
  })

/** A map fragment: contour lines, a coastline and a ruled boundary. */
export const mapTexture = () =>
  memo('map', () => {
    const w = 320, h = 256
    const [c, g] = canvas(w, h)
    paperBase(g, w, h, '#d9cba8', 31)
    g.strokeStyle = 'rgba(100,80,55,0.5)'
    g.lineWidth = 1.2
    for (let k = 0; k < 9; k++) {
      g.beginPath()
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
        const rad = 20 + k * 13 + Math.sin(a * 3 + k) * 7
        const x = 150 + Math.cos(a) * rad * 1.3
        const y = 128 + Math.sin(a) * rad
        if (a === 0) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
    g.strokeStyle = 'rgba(143,175,176,0.9)'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(0, 210)
    for (let x = 0; x <= w; x += 10) g.lineTo(x, 205 + Math.sin(x * 0.05) * 10)
    g.stroke()
    g.strokeStyle = 'rgba(167,94,67,0.85)'
    g.lineWidth = 1.6
    g.setLineDash([6, 4])
    g.strokeRect(60, 40, 150, 120)
    g.beginPath(); g.moveTo(135, 40); g.lineTo(135, 160); g.stroke()
    g.setLineDash([])
    return finish(c)
  })

export function disposeTextures() {
  cache.forEach((t) => t.dispose())
  cache.clear()
}
