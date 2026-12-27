/** The humanoid robot: white shell, black glass visor, brushed metal waist, black joints. It stands on y = 0 and faces +z. */
import {
  CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector3,
} from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { add, hinge, hoop, Rig } from "./rig"
import { bell, loft, mesh3, seam, surface, TAU, toFront } from "./shape"
import type { Shape } from "./shape"

const HEAD: Shape = {
  open: false,
  square: 2.15,
  rings: [
    [0.88, 0.01, 0.01, -0.06], [0.865, 0.17, 0.2, -0.06], [0.79, 0.345, 0.41, -0.05], [0.62, 0.49, 0.58, -0.03], [0.36, 0.575, 0.68, -0.01],
    [0.05, 0.595, 0.7, 0], [-0.26, 0.555, 0.645, 0.03], [-0.52, 0.455, 0.53, 0.09], [-0.7, 0.33, 0.385, 0.16], [-0.8, 0.17, 0.21, 0.2], [-0.82, 0.01, 0.01, 0.21],
  ],
}

const CHEST: Shape = {
  square: 2.35,
  rings: [
    [8.72, 0.36, 0.33, -0.04], [8.66, 0.52, 0.38, -0.04], [8.52, 0.76, 0.43, -0.03], [8.26, 0.92, 0.5, 0], [7.9, 0.95, 0.55, 0.03],
    [7.5, 0.91, 0.55, 0.03], [7.1, 0.81, 0.49, 0.02], [6.75, 0.73, 0.44, 0.01], [6.5, 0.7, 0.42, 0],
  ],
  bend: p => {
    if (p.z > 0) p.z += 0.075 * (bell(p.x - 0.4, 0.34) + bell(p.x + 0.4, 0.34)) * bell(p.y - 7.95, 0.42)
    // The lower edge arches up over the metal waist, more at the front than the back
    const low = Math.min(Math.max((7.7 - p.y) / 1.2, 0), 1)
    p.y += low * low * (0.28 + 0.28 * toFront(p.z)) * bell(p.x, 0.5)
  },
}

const WAIST: Shape = { square: 2.3, rings: [[7.5, 0.69, 0.42], [7, 0.685, 0.415], [6.55, 0.635, 0.385], [6.15, 0.635, 0.39], [5.7, 0.62, 0.4]] }

const PELVIS: Shape = {
  square: 2.2,
  rings: [
    [6.42, 0.735, 0.46], [6.2, 0.765, 0.485], [5.95, 0.69, 0.485], [5.7, 0.53, 0.465], [5.45, 0.37, 0.42], [5.22, 0.25, 0.36], [5.06, 0.17, 0.28], [4.98, 0.07, 0.13],
  ],
  bend: p => {
    const high = Math.min(Math.max((p.y - 5.4) / 1, 0), 1)
    p.y -= high * 0.36 * bell(p.x, 0.5)
  },
}

/** Leg shapes are for the +x side and are mirrored for the other one. The hip end is cut on a slant, high on the outside. */
const THIGH: Shape = {
  square: 2.15,
  rings: [[5.42, 0.44, 0.47, 0, 0.6], [5.1, 0.475, 0.5, 0, 0.58], [4.7, 0.46, 0.49, 0.01, 0.56], [4.25, 0.41, 0.44, 0.02, 0.54], [3.8, 0.345, 0.38, 0.02, 0.53], [3.42, 0.31, 0.345, 0.01, 0.53]],
  bend: p => {
    const high = Math.min(Math.max((p.y - 4.3) / 1.1, 0), 1)
    p.y += high * high * (0.1 + 1.05 * (p.x - 0.6))
    const low = Math.min(Math.max((3.9 - p.y) / 0.5, 0), 1)
    p.y -= low * 0.1 * toFront(p.z)
  },
}

const SHIN: Shape = {
  square: 2.1,
  rings: [[3.02, 0.29, 0.31, 0.02, 0.53], [2.75, 0.32, 0.36, -0.02, 0.53], [2.3, 0.325, 0.38, -0.05, 0.53], [1.7, 0.265, 0.31, -0.04, 0.53], [1.1, 0.2, 0.235, -0.02, 0.53], [0.72, 0.185, 0.215, -0.01, 0.53]],
  bend: p => {
    const high = Math.min(Math.max((p.y - 2.6) / 0.42, 0), 1)
    p.y += high * 0.12 * toFront(p.z)
  },
}

const FOOT: Shape = {
  square: 2.6,
  open: false,
  rings: [[0.5, 0.01, 0.01, -0.05], [0.49, 0.15, 0.2, -0.05], [0.42, 0.21, 0.32, 0.02], [0.28, 0.25, 0.52, 0.16], [0.13, 0.275, 0.64, 0.24], [0.04, 0.27, 0.64, 0.24], [0, 0.24, 0.6, 0.24], [0, 0.01, 0.01, 0.24]],
}

/** Arm parts hang from their joint, which sits at y = 0. */
const UPPER_ARM: Shape = {
  square: 2,
  rings: [[0.4, 0.01, 0.01, 0, -0.06], [0.385, 0.1, 0.12, 0, -0.055], [0.31, 0.205, 0.245, 0, -0.03], [0.15, 0.282, 0.325, 0, -0.01], [-0.12, 0.305, 0.345], [-0.5, 0.272, 0.3], [-0.9, 0.232, 0.25], [-1.24, 0.205, 0.215]],
}
const FOREARM: Shape = {
  square: 2.1,
  rings: [[-0.22, 0.215, 0.225], [-0.45, 0.24, 0.255], [-0.75, 0.232, 0.245], [-1.1, 0.19, 0.2], [-1.36, 0.155, 0.16]],
}
/** How far forward the helmet's surface is at a given x and y, so the visor can follow it. */
const headFront = (x: number, y: number) => {
  // Find the ring height by bisection, then read the helmet's depth at this x
  let lo = 0
  let hi = 1
  const p = new Vector3()
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2
    if (surface(HEAD, mid, 0, p).y > y) lo = mid
    else hi = mid
  }
  const half = surface(HEAD, lo, Math.PI / 2, p).x
  const front = surface(HEAD, lo, 0, p).z
  const mid = (front + surface(HEAD, lo, Math.PI, p).z) / 2
  return mid + (front - mid) * Math.max(1 - Math.abs(x / half) ** 2.15, 0) ** (1 / 2.15)
}
const visorEdge = (angle: number): [number, number] => {
  const y = Math.sin(angle)
  return [Math.cos(angle) * (0.5 + 0.045 * y), -0.01 + y * (y > 0 ? 0.68 : 0.665)]
}
function visorGeometry() {
  const rings = 18
  const around = 72
  const points = [new Vector3(0, -0.01, headFront(0, -0.01) + 0.028)]
  const index: number[] = []
  for (let r = 1; r <= rings; r++)
    for (let a = 0; a < around; a++) {
      const k = r / rings
      const [ex, ey] = visorEdge((a / around) * TAU)
      const [x, y] = [ex * k, -0.01 + (ey + 0.01) * k]
      points.push(new Vector3(x, y, headFront(x, y) + 0.028 * (1 - k ** 5)))
      const b = (a + 1) % around
      const [here, next] = [1 + (r - 1) * around + a, 1 + (r - 1) * around + b]
      if (r === 1) index.push(0, here, next)
      else index.push(here - around, here, next, here - around, next, next - around)
    }
  return mesh3(points, index)
}
function visorRim() {
  const points = Array.from({ length: 72 }, (_, a) => {
    const [x, y] = visorEdge((a / 72) * TAU)
    return new Vector3(x, y, headFront(x, y) - 0.008)
  })
  return new TubeGeometry(new CatmullRomCurve3(points, true), 128, 0.042, 12, true)
}

export function createRobot() {
  const shell = new MeshPhysicalMaterial({ color: "#e9e7e3", roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.1, side: DoubleSide })
  const joint = new MeshStandardMaterial({ color: "#121316", metalness: 0.75, roughness: 0.36 })
  const dark = new MeshStandardMaterial({ color: "#08090a", metalness: 0.2, roughness: 0.6 })
  const steel = new MeshStandardMaterial({ color: "#b4b6ba", metalness: 1, roughness: 0.42 })
  const glass = new MeshPhysicalMaterial({ color: "#020203", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, side: DoubleSide })
  const line = new MeshBasicMaterial({ color: "#77767a" })

  const rig = new Rig(1.19, shell, joint)
  const torso = rig.chest.body
  add(torso, loft(CHEST, 80, 8), shell)
  add(torso, seam(CHEST, [0.2, 0], [1, 0]), line)
  add(rig.waist.body, loft(WAIST, 64, 4), steel)
  add(rig.hips.body, loft(PELVIS, 72), shell)

  // Neck: a dark core with ribs, rising from a collar
  add(torso, new CylinderGeometry(0.235, 0.27, 0.9, 40), dark, [0, 8.95, -0.03])
  for (let i = 0; i < 5; i++) hoop(torso, 0.245 + (i === 0 ? 0.05 : 0), 0.026, joint, [0, 8.74 + i * 0.095, -0.03])
  hoop(torso, 0.335, 0.05, joint, [0, 8.71, -0.04])

  const head = new Group()
  head.position.y = 9.9
  rig.head.body.add(head)
  add(head, loft(HEAD, 80, 6), shell)
  add(head, visorGeometry(), glass)
  add(head, visorRim(), shell)
  for (const side of [-1, 1]) {
    hinge(head, 0.235, 0.09, dark, [side * 0.575, 0.02, -0.12])
    hinge(head, 0.215, 0.1, shell, [side * 0.61, 0.02, -0.12])
    const ring = new TorusGeometry(0.135, 0.008, 8, 40)
    ring.rotateY(Math.PI / 2)
    add(head, ring, joint, [side * 0.661, 0.02, -0.12])
    const hip = new SphereGeometry(0.44, 36, 24)
    hip.scale(0.86, 1.2, 0.84)
    add(rig.hips.body, hip, joint, [side * 0.5, 5.55, 0])
    hinge(rig.hips.body, 0.2, 0.2, dark, [side * 0.52, 5.62, 0.24])
    const socket = new CylinderGeometry(0.3, 0.33, 0.36, 44)
    socket.rotateZ(Math.PI / 2)
    add(torso, socket, joint, [side * 0.96, 8.13, 0])
  }

  rig.addLegs((thigh, shin, foot) => {
    add(thigh, loft(THIGH, 60), shell)
    const knee = new SphereGeometry(0.29, 36, 24)
    knee.scale(0.95, 1, 1.04)
    add(thigh, knee, joint, [0.53, 3.2, 0])
    hinge(thigh, 0.15, 0.57, steel, [0.53, 3.2, -0.02])
    add(shin, loft(SHIN, 52, 5), shell)
    add(shin, new CylinderGeometry(0.13, 0.15, 0.42, 32), joint, [0.53, 0.62, -0.03])
    add(foot, loft(FOOT, 52, 5), shell, [0.53, 0.04, 0])
    const sole = new CylinderGeometry(1, 1, 0.05, 56)
    sole.scale(0.265, 1, 0.625)
    add(foot, sole, dark, [0.53, 0.025, 0.24])
  })

  for (const { upper, fore } of rig.arms) {
    add(upper, loft(UPPER_ARM), shell)
    add(upper, new CylinderGeometry(0.15, 0.15, 0.3, 32), joint, [0, -1.32, 0])
    hinge(fore, 0.2, 0.36, joint)
    hinge(fore, 0.145, 0.44, shell)
    hinge(fore, 0.07, 0.455, joint)
    add(fore, new CylinderGeometry(0.14, 0.15, 0.3, 32), joint, [0, -0.2, 0])
    add(fore, loft(FOREARM), shell)
  }

  // Things it holds. The phone sits in the right hand; the camera floats in front of the chest and both hands go to it
  const phone = new Group()
  phone.position.set(0, -0.78, -0.17)
  add(phone, new RoundedBoxGeometry(0.62, 1.24, 0.075, 4, 0.036), joint)
  add(phone, new RoundedBoxGeometry(0.26, 0.28, 0.03, 3, 0.014), dark, [-0.14, -0.42, 0.045])
  for (const y of [-0.36, -0.48]) {
    const lens = new CylinderGeometry(0.045, 0.045, 0.03, 24)
    lens.rotateX(Math.PI / 2)
    add(phone, lens, glass, [-0.17, y, 0.065])
  }
  rig.arms[0].hand.add(phone)

  const camera = new Group()
  add(camera, new RoundedBoxGeometry(1.02, 0.66, 0.42, 4, 0.07), dark)
  add(camera, new RoundedBoxGeometry(1.03, 0.2, 0.43, 4, 0.06), steel, [0, 0.24, 0])
  add(camera, new RoundedBoxGeometry(0.38, 0.22, 0.34, 3, 0.05), steel, [0, 0.4, 0])
  const barrel = (r: number, length: number, z: number, m = joint) => {
    const g = new CylinderGeometry(r, r, length, 44)
    g.rotateX(Math.PI / 2)
    add(camera, g, m, [0, -0.03, z])
  }
  barrel(0.27, 0.3, 0.32)
  barrel(0.285, 0.05, 0.37, steel)
  barrel(0.245, 0.2, 0.5)
  barrel(0.2, 0.01, 0.603, glass)
  torso.add(camera)

  return { rig, phone, camera }
}
