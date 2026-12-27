import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from "three"
import type { Material, WebGLRenderer } from "three"

/** A photo studio made of light panels, so the glass and metal have something to reflect without downloading an image. */
export function createStudio(renderer: WebGLRenderer) {
  const room = new Scene()
  room.background = new Color("#0b0b0d")
  const panel = (w: number, h: number, power: number, at: [number, number, number], tint = "#ffffff") => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tint).multiplyScalar(power), side: DoubleSide }))
    m.position.set(...at)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  panel(9, 5, 5, [0, 9, 3])
  panel(3, 9, 5.5, [-9, 2, 4], "#fff3e4")
  panel(2, 9, 4, [9, 2, 3], "#eef3ff")
  panel(2.4, 1.6, 9, [-1.6, 4.6, 9])
  panel(7, 3, 0.9, [0, 0.5, 10])
  panel(12, 3, 2.4, [0, 3, -9])
  panel(14, 14, 0.12, [0, -8, 0])
  const pmrem = new PMREMGenerator(renderer)
  const target = pmrem.fromScene(room, 0.02)
  pmrem.dispose()
  room.traverse(o => { if (o instanceof Mesh) { o.geometry.dispose(); (o.material as Material).dispose() } })
  return target
}
