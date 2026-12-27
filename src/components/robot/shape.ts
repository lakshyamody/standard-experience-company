/** Tools for modelling smooth body parts in code, so the page never downloads a 3D file. One unit is roughly 16 cm. */
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, TubeGeometry, Vector3 } from "three"

export const TAU = Math.PI * 2
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const bell = (d: number, width: number) => Math.exp(-(d * d) / (width * width))
/** 0 at a part's side and back, easing to 1 at its front */
export const toFront = (z: number) => { const t = Math.min(Math.max(z / 0.3, 0), 1); return t * t * (3 - 2 * t) }

/** One cross-section of a body part: height, half width, half depth, then optional depth offset and sideways offset. */
type Ring = [y: number, rx: number, rz: number, cz?: number, cx?: number]
export type Shape = { rings: Ring[]; square?: number; open?: boolean; bend?: (p: Vector3) => void }

/** A point on a part's surface. `t` runs along the rings from 0 to 1; `angle` 0 is the front, a quarter turn is +x. */
export function surface({ rings, square = 2, bend }: Shape, t: number, angle: number, out = new Vector3()) {
  const f = Math.min(Math.max(t, 0), 1) * (rings.length - 1)
  const i = Math.min(Math.floor(f), rings.length - 2)
  const u = f - i
  const at = (k: number) => {
    const p = (j: number) => rings[Math.min(Math.max(j, 0), rings.length - 1)][k] ?? 0
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
  }
  const round = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / square)
  out.set(at(4) + Math.max(at(1), 0) * round(Math.sin(angle)), at(0), at(3) + Math.max(at(2), 0) * round(Math.cos(angle)))
  bend?.(out)
  return out
}

/** Skins a smooth shell over the rings. Open ends get a rolled lip, so panels look like they have thickness. */
export function loft(shape: Shape, around = 56, along = 6) {
  const steps = (shape.rings.length - 1) * along
  const rows: Vector3[][] = []
  for (let s = 0; s <= steps; s++) rows.push(Array.from({ length: around }, (_, a) => surface(shape, s / steps, (a / around) * TAU)))

  if (shape.open !== false) {
    const lip = (row: Vector3[], inner: Vector3[]) => {
      const mid = row.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(row.length)
      return [[0.985, -0.012], [0.95, 0], [0.9, 0.1]].map(([k, depth]) =>
        row.map((p, a) => new Vector3(lerp(mid.x, p.x, k), p.y + Math.sign(inner[a].y - p.y) * depth, lerp(mid.z, p.z, k))))
    }
    rows.unshift(...lip(rows[0], rows[2]).reverse())
    rows.push(...lip(rows[rows.length - 1], rows[rows.length - 3]))
  }

  const index: number[] = []
  for (let r = 0; r < rows.length - 1; r++)
    for (let a = 0; a < around; a++) {
      const b = (a + 1) % around
      const [p, q, m, n] = [r * around + a, r * around + b, (r + 1) * around + a, (r + 1) * around + b]
      index.push(p, m, q, q, m, n)
    }
  return mesh3(rows.flat(), index)
}

export function mesh3(points: Vector3[], index: number[]) {
  const g = new BufferGeometry()
  g.setAttribute("position", new Float32BufferAttribute(points.flatMap(p => [p.x, p.y, p.z]), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** A hairline panel gap that follows a part's surface. */
export const seam = (shape: Shape, from: [number, number], to: [number, number], lift = 0.001, thick = 0.0045) =>
  new TubeGeometry(
    new CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => {
      const k = i / 23
      const p = surface(shape, lerp(from[0], to[0], k), lerp(from[1], to[1], k))
      p.z += lift
      return p
    })), 48, thick, 6)
