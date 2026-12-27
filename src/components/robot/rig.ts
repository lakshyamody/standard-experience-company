/** The skeleton shared by the robot and the guests. Poses say where the hands go; the elbows and knees are worked out from that. */
import { CylinderGeometry, Group, Matrix4, Mesh, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from "three"
import type { BufferGeometry, Material } from "three"
import { loft } from "./shape"
import type { Shape } from "./shape"

export type V3 = [x: number, y: number, z: number]

export type Hand = {
  /** Where the wrist is, and which way the elbow points */
  at: V3
  elbow: V3
  /** Directions the fingers point and the palm faces */
  fingers: V3
  palm: V3
  /** Thumb, index, middle, ring, little: 0 is straight, 1 is a fist */
  curl: number[]
  /** Set when the values above are positions on the stage, not relative to the body: for hands that meet */
  stage?: boolean
}

/** Angles are in radians. The right hand is the figure's own right, which is on the left as you look at it. */
export type Stance = {
  turn: number
  /** Forward, twist, sideways */
  lean: V3
  /** Movement of the hips; the feet stay where they are */
  hips: V3
  /** Down, turn, tilt */
  head: V3
  /** How far the right and left foot are off the floor */
  feet: [number, number]
  right: Hand
  left: Hand
}

const UPPER = 1.45
const FORE = 1.42
const THIGH = 2.3
const SHIN = 2.7
const HIP: V3 = [0.53, 5.5, 0]

export const add = (to: Group, g: BufferGeometry, m: Material, at: V3 = [0, 0, 0]) => {
  const part = new Mesh(g, m)
  part.position.set(...at)
  to.add(part)
  return part
}
/** A cylinder lying on its side, for hinges that turn about x */
export const hinge = (to: Group, r: number, width: number, m: Material, at: V3 = [0, 0, 0]) => {
  const g = new CylinderGeometry(r, r, width, 36)
  g.rotateZ(Math.PI / 2)
  return add(to, g, m, at)
}
export const hoop = (to: Group, r: number, tube: number, m: Material, at: V3) => {
  const g = new TorusGeometry(r, tube, 10, 44)
  g.rotateX(Math.PI / 2)
  return add(to, g, m, at)
}

/** A joint at `pivot`. Parts go in `body` using whole-figure coordinates, whatever the joint is doing. */
const jointAt = (parent: Group, [x, y, z]: V3) => {
  const joint = new Group()
  joint.position.set(x, y, z)
  const body = new Group()
  body.position.set(-x, -y, -z)
  joint.add(body)
  parent.add(joint)
  return { joint, body }
}

const m4 = new Matrix4()
const [ax, ay, az] = [new Vector3(), new Vector3(), new Vector3()]
const [dir, out, tmp] = [new Vector3(), new Vector3(), new Vector3()]

/** Points a two-part limb at a target. `sign` is 1 for arms, which fold forwards, and -1 for legs. */
function reach(upper: Group, lower: Group, to: Vector3, l1: number, l2: number, pole: Vector3, sign: number) {
  dir.subVectors(to, upper.position)
  const d = Math.min(Math.max(dir.length(), Math.abs(l1 - l2) + 0.3), l1 + l2 - 0.001)
  dir.normalize()
  out.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize()
  const a = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))
  ay.copy(dir).multiplyScalar(-Math.cos(a)).addScaledVector(out, -Math.sin(a))
  az.copy(out).multiplyScalar(-Math.cos(a)).addScaledVector(dir, Math.sin(a)).multiplyScalar(sign)
  ax.crossVectors(ay, az)
  upper.quaternion.setFromRotationMatrix(m4.makeBasis(ax, ay, az))
  lower.rotation.x = -sign * (Math.PI - Math.acos((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))
}

/** The rotation of a hand, whose model hangs down with its palm facing back */
function handTurn(fingers: V3, palm: V3, q: Quaternion) {
  ay.set(...fingers).normalize().negate()
  az.set(...palm)
  az.addScaledVector(ay, -az.dot(ay)).normalize().negate()
  ax.crossVectors(ay, az)
  return q.setFromRotationMatrix(m4.makeBasis(ax, ay, az))
}

// ---- Hands, the same for everyone ----

const PALM: Shape = {
  square: 3,
  open: false,
  rings: [[0, 0.01, 0.01], [-0.005, 0.1, 0.07], [-0.09, 0.145, 0.09], [-0.27, 0.205, 0.095], [-0.44, 0.21, 0.085], [-0.5, 0.19, 0.065], [-0.51, 0.01, 0.01]],
}
const PHALANX: Shape = {
  square: 2.3,
  open: false,
  rings: [[0, 0.005, 0.005], [-0.006, 0.75, 0.75], [-0.07, 1, 1], [-0.5, 1, 1], [-0.9, 0.86, 0.9], [-0.975, 0.6, 0.62], [-1, 0.005, 0.005]],
}

function makeHand(side: number, skin: Material, joint: Material) {
  const hand = new Group()
  add(hand, new CylinderGeometry(0.115, 0.125, 0.2, 28), joint)
  hoop(hand, 0.125, 0.018, joint, [0, -0.05, 0])
  const palm = new Group()
  palm.position.y = -0.1
  hand.add(palm)
  add(palm, loft(PALM, 32, 4), skin)

  const inward = -side
  const finger = (at: V3, splay: number, r: number, lengths: number[]) => {
    let parent = palm
    return lengths.map((length, i) => {
      const bone = new Group()
      if (i === 0) {
        bone.position.set(...at)
        bone.rotation.z = splay
      } else bone.position.y = -lengths[i - 1] - 0.035
      parent.add(bone)
      hinge(bone, r * 0.86, r * 1.75, joint)
      const g = loft(PHALANX, 16, 3)
      g.scale(r, length, r)
      add(bone, g, skin, [0, -0.028, 0])
      parent = bone
      return bone
    })
  }
  const fingers = [
    finger([inward * 0.2, -0.17, -0.02], inward * 0.72, 0.054, [0.21, 0.17, 0.13]),
    finger([inward * 0.155, -0.53, 0], inward * 0.09, 0.047, [0.22, 0.15, 0.12]),
    finger([inward * 0.052, -0.55, 0], inward * 0.025, 0.049, [0.25, 0.17, 0.13]),
    finger([inward * -0.052, -0.54, 0], inward * -0.035, 0.047, [0.23, 0.155, 0.12]),
    finger([inward * -0.152, -0.5, 0], inward * -0.11, 0.042, [0.18, 0.12, 0.1]),
  ]
  const setCurl = (curl: number[]) => {
    const [thumb, ...rest] = fingers
    thumb[0].rotation.x = 0.05 + curl[0] * 0.75
    thumb[1].rotation.z = thumb[2].rotation.z = side * (0.14 + curl[0] * 0.55)
    rest.forEach(([a, b, c], i) => {
      const k = curl[i + 1]
      a.rotation.x = 0.05 + k * 1.35
      b.rotation.x = 0.07 + k * 1.6
      c.rotation.x = 0.05 + k * 1.05
    })
    // With only these two up, they part into a V
    const v = Math.max(curl[3] - curl[1], 0) * 0.16
    rest[0][0].rotation.z = inward * (0.09 + v)
    rest[1][0].rotation.z = inward * (0.025 - v)
  }
  return { hand, setCurl }
}

// ---- The figure ----

const ARM = 15
const BODY = 12
const flat = (s: Stance) => [s.turn, ...s.lean, ...s.hips, ...s.head, ...s.feet]

export class Rig {
  root = new Group()
  hips
  waist
  chest
  head
  arms
  legs: { thigh: Group; shin: Group; foot: Group; side: number }[] = []
  private goal: number[] = []
  private mid: number[] = []
  private now: number[] = []

  constructor(readonly shoulder: number, skin: Material, joint: Material) {
    this.hips = jointAt(this.root, [0, 5.7, 0])
    // The spine bends in two places, so a bow curves instead of folding
    this.waist = jointAt(this.hips.body, [0, 6.1, 0])
    this.chest = jointAt(this.waist.body, [0, 6.95, 0])
    this.head = jointAt(this.chest.body, [0, 9.4, -0.05])
    this.arms = [-1, 1].map(side => {
      const upper = new Group()
      upper.position.set(side * shoulder, 8.15, 0)
      const fore = new Group()
      fore.position.y = -UPPER
      const { hand, setCurl } = makeHand(side, skin, joint)
      hand.position.y = -FORE
      hand.scale.setScalar(1.16)
      this.chest.body.add(upper)
      upper.add(fore)
      fore.add(hand)
      return { side, upper, fore, hand, setCurl }
    })
  }

  /** Adds legs whose parts are drawn for the +x side in whole-figure coordinates; the other leg is a mirror image. */
  addLegs(build: (thigh: Group, shin: Group, foot: Group) => void) {
    this.legs = [-1, 1].map(side => {
      const mirror = new Group()
      mirror.scale.x = side
      this.root.add(mirror)
      const thigh = new Group()
      const shin = new Group()
      shin.position.y = -THIGH
      const foot = new Group()
      const inner = [thigh, shin, foot].map((g, i) => {
        const b = new Group()
        b.position.set(-HIP[0], [-HIP[1], -HIP[1] + THIGH, 0][i], 0)
        g.add(b)
        return b
      })
      thigh.add(shin)
      mirror.add(thigh, foot)
      build(inner[0], inner[1], inner[2])
      return { thigh, shin, foot, side }
    })
  }

  /** Eases toward a stance, or jumps to it when `dt` is Infinity. */
  move(s: Stance, dt: number, breath = 0) {
    const { goal } = this
    goal.length = 0
    goal.push(...flat(s))
    const q = new Quaternion()
    for (const h of [s.right, s.left]) {
      const at = new Vector3(...h.at)
      const elbow = new Vector3(...h.elbow).normalize()
      handTurn(h.fingers, h.palm, q)
      if (h.stage) {
        this.chest.body.updateWorldMatrix(true, false)
        this.chest.body.worldToLocal(at)
        const turn = this.chest.body.getWorldQuaternion(new Quaternion()).invert()
        elbow.applyQuaternion(turn)
        q.premultiply(turn)
      }
      // A rotation has two spellings; use the one nearest to the current pose so the hand takes the short way round
      const o = goal.length + 6
      const n = this.mid
      const k = n.length && n[o] * q.x + n[o + 1] * q.y + n[o + 2] * q.z + n[o + 3] * q.w < 0 ? -1 : 1
      goal.push(...at.toArray(), ...elbow.toArray(), q.x * k, q.y * k, q.z * k, q.w * k, ...h.curl)
    }
    const f = this.now.length ? 1 - Math.exp(-dt * 9) : 1
    if (!this.now.length) { this.mid = [...goal]; this.now = [...goal] }
    // Two easing steps in a row: movements start softly as well as ending softly
    goal.forEach((g, i) => {
      this.mid[i] += (g - this.mid[i]) * f
      this.now[i] += (this.mid[i] - this.now[i]) * f
    })
    this.apply(breath)
  }

  private apply(breath: number) {
    const [turn, lx, ly, lz, hx, hy, hz, dx, dy, dz, fr, fl] = this.now
    this.root.rotation.y = turn
    this.hips.joint.position.set(hx, 5.7 + hy, hz)
    this.hips.joint.rotation.set(0, ly * 0.25, -lz * 0.35)
    this.waist.joint.rotation.set(lx * 0.45, ly * 0.35, lz * 0.5)
    this.chest.joint.rotation.set(lx * 0.55 + breath * 0.006, ly * 0.4, lz * 0.5)
    this.head.joint.rotation.set(dx + breath * 0.006, dy, dz)

    this.arms.forEach(({ upper, fore, hand, setCurl }, i) => {
      const o = BODY + i * ARM
      const n = this.now
      tmp.set(n[o], n[o + 1] + breath * 0.012, n[o + 2])
      reach(upper, fore, tmp, UPPER, FORE, new Vector3(n[o + 3], n[o + 4], n[o + 5]), 1)
      hand.quaternion.copy(upper.quaternion).multiply(fore.quaternion).invert()
        .multiply(new Quaternion(n[o + 6], n[o + 7], n[o + 8], n[o + 9]).normalize())
      setCurl(n.slice(o + 10, o + 15))
    })

    this.legs.forEach(({ thigh, shin, foot, side }) => {
      const lift = Math.max(side < 0 ? fr : fl, 0)
      // The hip travels with the pelvis; the ankle stays above its spot on the floor
      const hip = new Vector3(side * HIP[0], HIP[1] - 5.7, HIP[2]).applyEuler(this.hips.joint.rotation).add(this.hips.joint.position)
      thigh.position.set(hip.x * side, hip.y, hip.z)
      const ankle = new Vector3(HIP[0], HIP[1] - THIGH - SHIN + lift, lift * 0.25)
      reach(thigh, shin, ankle, THIGH, SHIN, new Vector3(0.12, 0, 1), -1)
      foot.position.set(HIP[0], lift, lift * 0.25)
      foot.rotation.x = lift * 0.35
    })
  }
}

/** A smooth ball that fills an elbow */
export const ball = (to: Group, r: number, m: Material, at: V3 = [0, 0, 0]) => add(to, new SphereGeometry(r, 28, 20), m, at)
