/** Draws the robot and its guests into an element and plays the activities. */
import { ACESFilmicToneMapping, DirectionalLight, Material, Mesh, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from "three"
import { ACTIVITIES, SOLO } from "./activities"
import type { ActivityId } from "./activities"
import { createMan, createWoman } from "./guests"
import { createRobot } from "./robot"
import { createStudio } from "./studio"

const FOV = 20
const HEIGHT = 10.8
/** Room above for raised hands and below for the feet */
const TALL = HEIGHT + 1.2

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

type Options = {
  /** Only the robot, in a tall narrow frame */
  solo?: boolean
  /** The canvas a finished photo is printed on */
  print?: HTMLCanvasElement | null
  onActivity?: (id: ActivityId) => void
  /** A photo has been taken, or the last one should go away */
  onPrint?: (shown: boolean) => void
}

export function createStage(el: HTMLElement, { solo = false, print, onActivity, onPrint }: Options) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.domElement.setAttribute("aria-hidden", "true")
  el.append(renderer.domElement)

  const scene = new Scene()
  const studio = createStudio(renderer)
  scene.environment = studio.texture
  const key = new DirectionalLight("#fff6ec", 1)
  key.position.set(-4, 8, 8)
  const rim = new DirectionalLight("#ffffff", 1.4)
  rim.position.set(4, 8, -8)
  const { rig, phone, camera: held } = createRobot()
  scene.add(key, rim, rig.root)
  const guests = solo ? [] : [{ who: "woman" as const, level: 0, ...createWoman() }, { who: "man" as const, level: 0, ...createMan() }]
  guests.forEach(g => scene.add(g.rig.root))
  const camera = new PerspectiveCamera(FOV, 1, 1, 200)

  const list = solo ? SOLO.map(id => ACTIVITIES.find(a => a.id === id)!) : ACTIVITIES
  const still = window.matchMedia("(prefers-reduced-motion: reduce)")
  const look = { x: 0, y: 0, toX: 0, toY: 0 }
  const view = { x: 0, span: 0 }
  const props = { phone: 0, camera: 0 }
  let now = list[0]
  let chosen = false
  let t = 0
  let clock = 0
  let flash = 0
  let last = 0
  let frame = 0
  let onScreen = false

  const start = (next: typeof now) => {
    now = next
    t = 0
    onPrint?.(false)
    onActivity?.(next.id)
  }

  const [a, b] = [new Vector3(), new Vector3()]
  /** Moves everything on by `dt` seconds; Infinity goes straight to the final position */
  const step = (dt: number) => {
    const toward = (from: number, to: number, speed: number) => from + (to - from) * (1 - Math.exp(-dt * speed))
    const breath = Number.isFinite(dt) ? Math.sin(clock * 1.5) : 0
    look.x = toward(look.x, look.toX, 4)
    look.y = toward(look.y, look.toY, 4)

    const s = now.robot(t, solo)
    // It watches the pointer when nobody else is there to look at
    const free = solo || !(now.woman || now.man) ? 1 : 0
    rig.move({ ...s, head: [s.head[0] - look.y * 0.16 * free, s.head[1] + look.x * 0.4 * free, s.head[2]] }, dt, breath)

    for (const g of guests) {
      const part = now[g.who]
      if (part) {
        // Someone who was away takes up their pose unseen, then steps into the light
        const away = g.level < 0.02
        g.rig.root.position.x = away ? part.x : toward(g.rig.root.position.x, part.x, 5)
        g.rig.root.position.z = away ? part.z : toward(g.rig.root.position.z, part.z, 5)
        g.rig.move(part.stance(t), away ? Infinity : dt, -breath)
      }
      g.level = toward(g.level, part ? 1 : 0, part ? 3.5 : 9)
      g.rig.root.visible = g.level > 0.02
      g.light(g.level)
    }

    props.phone = toward(props.phone, now.holds === "phone" ? 1 : 0, 8)
    props.camera = toward(props.camera, now.holds === "camera" ? 1 : 0, 8)
    phone.visible = props.phone > 0.02
    phone.scale.setScalar(props.phone)
    held.visible = props.camera > 0.02
    held.scale.setScalar(props.camera * 1.25)
    // The camera sits between the two hands
    rig.arms[0].hand.getWorldPosition(a)
    rig.arms[1].hand.getWorldPosition(b)
    rig.chest.body.worldToLocal(a.add(b).multiplyScalar(0.5))
    held.position.set(a.x, a.y + 0.68, a.z + 0.42)

    const [centre, width] = solo ? [-0.2, 4.7] : now.view
    view.x = toward(view.x, centre, 3)
    view.span = toward(view.span || TALL, Math.max(TALL, width / camera.aspect), 3)
    camera.position.set(view.x, HEIGHT / 2 + 0.2, view.span / 2 / Math.tan((FOV * Math.PI) / 360))
    renderer.toneMappingExposure = 1 + flash * 2.4
  }
  const draw = () => renderer.render(scene, camera)

  /** Copies what is on the canvas onto the print. Must run straight after drawing. */
  const develop = () => {
    const ctx = print?.getContext("2d")
    if (!ctx || !print || !now.print) return
    const [x, y, width] = now.print
    const from = renderer.domElement
    const unit = from.height / view.span
    const w = width * unit
    const h = (w * print.height) / print.width
    const backdrop = ctx.createLinearGradient(0, 0, 0, print.height)
    backdrop.addColorStop(0, "#3a3a3e")
    backdrop.addColorStop(1, "#1a1a1c")
    ctx.fillStyle = backdrop
    ctx.fillRect(0, 0, print.width, print.height)
    ctx.drawImage(from, from.width / 2 + (x - view.x) * unit - w / 2, from.height / 2 - (y - HEIGHT / 2 - 0.2) * unit - h / 2, w, h, 0, 0, print.width, print.height)
    onPrint?.(true)
  }

  const drawStill = () => {
    t = now.still
    flash = 0
    step(Infinity)
    // Guests need a second pass: the first brings up their light
    step(Infinity)
    draw()
    if (now.print) develop()
  }
  const tick = (time: number) => {
    frame = requestAnimationFrame(tick)
    const dt = Math.min((time - last) / 1000, 0.05)
    last = time
    clock += dt
    const before = t
    t += dt
    if (t > now.length) {
      if (chosen) t = 0
      else start(list[(list.indexOf(now) + 1) % list.length])
    }
    const shot = now.shots?.some(at => before < at && t >= at)
    flash = shot ? 1 : flash * Math.exp(-dt * 7)
    step(dt)
    draw()
    // The print is made once the flash has died down
    if (now.shots?.some(at => before < at + 0.45 && t >= at + 0.45)) develop()
  }
  const update = () => {
    cancelAnimationFrame(frame)
    if (!onScreen || document.hidden) return
    if (still.matches) return drawStill()
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const sizes = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    view.span = Math.max(TALL, (solo ? 4.7 : now.view[1]) / camera.aspect)
    if (still.matches) drawStill()
    else {
      step(0)
      draw()
    }
  })
  sizes.observe(el)
  const seen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    update()
  })
  seen.observe(el)

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !onScreen) return
    const box = el.getBoundingClientRect()
    look.toX = clamp((e.clientX - box.left - box.width / 2) / (window.innerWidth / 2), -1, 1)
    look.toY = clamp((box.top + box.height * 0.12 - e.clientY) / (window.innerHeight / 2), -1, 1)
  }
  const onLeave = () => { look.toX = look.toY = 0 }
  window.addEventListener("pointermove", onMove, { passive: true })
  document.documentElement.addEventListener("pointerleave", onLeave)
  document.addEventListener("visibilitychange", update)
  still.addEventListener("change", update)

  return {
    /** Plays one activity and stays on it */
    play(id: ActivityId) {
      chosen = true
      start(list.find(x => x.id === id)!)
      if (still.matches) drawStill()
    },
    /** Moves on to the next activity */
    next() {
      start(list[(list.indexOf(now) + 1) % list.length])
      if (still.matches) drawStill()
    },
    dispose() {
      cancelAnimationFrame(frame)
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      document.removeEventListener("visibilitychange", update)
      still.removeEventListener("change", update)
      scene.traverse(o => {
        if (!(o instanceof Mesh)) return
        o.geometry.dispose()
        ;(o.material as Material).dispose()
      })
      studio.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
