import * as React from "react"
import gsap from "gsap"
import { CustomEase } from "gsap/CustomEase"

gsap.registerPlugin(CustomEase)
const EASE = CustomEase.create("kinetic", "0.65, 0.01, 0.05, 0.99")

type Item = { id: string; label: string }
type Props = {
  brand: string
  items: Item[]
  /** id of the section on screen */
  active: string
  /** gives the bar a background once the page has scrolled */
  solid: boolean
  onNavigate: (id: string) => void
}

/** One drawing per menu item, shown behind the list while that item is hovered or focused. */
const SHAPES = [
  <><circle cx="80" cy="120" r="40" /><circle cx="300" cy="80" r="60" /><circle cx="200" cy="300" r="80" /><circle cx="350" cy="280" r="30" /></>,
  <g fill="none" stroke="currentColor"><path d="M0 200Q100 100 200 200T400 200" strokeWidth="60" /><path d="M0 280Q100 180 200 280T400 280" strokeWidth="40" /></g>,
  <>{[50, 150, 250, 350].flatMap((y, r) => (r % 2 ? [100, 200, 300] : [50, 150, 250, 350]).map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={[8, 12, 10, 6][r]} />))}</>,
  <><path d="M100 100Q150 50 200 100Q250 150 200 200Q150 250 100 200Q50 150 100 100" /><path d="M250 200Q300 150 350 200Q400 250 350 300Q300 350 250 300Q200 250 250 200" /></>,
  <g stroke="currentColor"><path d="M0 100 300 400" strokeWidth="30" /><path d="M100 0 400 300" strokeWidth="25" /><path d="M200 0 400 200" strokeWidth="20" /></g>,
]

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Site header with a full-height menu that slides in as three stacked panels. */
export function KineticNavigation({ brand, items, active, solid, onNavigate }: Props) {
  const root = React.useRef<HTMLDivElement>(null)
  const toggle = React.useRef<HTMLButtonElement>(null)
  const shown = React.useRef(false)
  const [open, setOpen] = React.useState(false)

  /* Styles are only reverted on unmount, so closing can animate from wherever opening got to. */
  React.useLayoutEffect(() => {
    const ctx = gsap.context(() => {}, root)
    return () => {
      ctx.revert()
      shown.current = false
    }
  }, [])

  React.useLayoutEffect(() => {
    if (!open && !shown.current) return
    shown.current = true
    const q = gsap.utils.selector(root)
    const tl = gsap.timeline({ defaults: { ease: EASE, duration: 0.7 } })
    if (open) {
      tl.set(q(".kn"), { display: "block" })
        .set(q(".kn-panel"), { xPercent: 0 })
        .to(q(".kn-swap > span"), { yPercent: -100, stagger: 0.1 }, 0)
        .to(q(".kn-plus"), { rotate: 315 }, 0)
        .fromTo(q(".kn-overlay"), { autoAlpha: 0 }, { autoAlpha: 1 }, 0)
        .fromTo(q(".kn-layer"), { xPercent: 101 }, { xPercent: 0, stagger: 0.12, duration: 0.575 }, 0)
        .fromTo(q(".kn-link"), { yPercent: 140, rotate: 10 }, { yPercent: 0, rotate: 0, stagger: 0.05 }, 0.35)
    } else {
      tl.to(q(".kn-overlay"), { autoAlpha: 0 }, 0)
        .to(q(".kn-panel"), { xPercent: 120 }, 0)
        .to(q(".kn-swap > span"), { yPercent: 0 }, 0)
        .to(q(".kn-plus"), { rotate: 0 }, 0)
        .set(q(".kn"), { display: "none" })
    }
    if (reduced()) tl.progress(1)
    return () => { tl.kill() }
  }, [open])

  /* While open: the page behind is inert and does not scroll, and Escape closes. */
  React.useEffect(() => {
    if (!open) return
    const behind = [...root.current!.parentElement!.children].filter((el) => el !== root.current)
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    behind.forEach((el) => el.toggleAttribute("inert", true))
    document.documentElement.toggleAttribute("data-modal", true)
    window.addEventListener("keydown", onKey)
    return () => {
      behind.forEach((el) => el.removeAttribute("inert"))
      document.documentElement.removeAttribute("data-modal")
      window.removeEventListener("keydown", onKey)
    }
  }, [open])

  const close = () => {
    setOpen(false)
    toggle.current?.focus({ preventScroll: true })
  }

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (open) close()
    requestAnimationFrame(() => onNavigate(id))
  }

  const shape = (i: number, on: boolean) => () => {
    const svg = root.current!.querySelectorAll(".kn-shape")[i % SHAPES.length]
    const parts = svg.querySelectorAll("circle, path")
    const duration = reduced() ? 0 : on ? 0.6 : 0.3
    if (on) gsap.fromTo(parts, { scale: 0.5, opacity: 0, rotation: -10, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, rotation: 0, duration, stagger: duration && 0.04, ease: "back.out(1.7)", overwrite: true })
    else gsap.to(parts, { scale: 0.8, opacity: 0, duration, ease: "power2.in", overwrite: true })
  }

  return (
    <div ref={root}>
      <header className="nav" data-solid={(solid && !open) || undefined}>
        <div className="nav-in">
          <a className="brand" href="#top" onClick={pick("top")}>{brand}</a>
          <a className="btn btn-light nav-cta" href="#contact" onClick={pick("contact")}>Enquire</a>
          <button ref={toggle} className="kn-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
            <span className="kn-swap" aria-hidden="true"><span>Menu</span><span>Close</span></span>
            <svg className="kn-plus" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0v16M0 8h16" stroke="currentColor" strokeWidth="1.4" /></svg>
          </button>
        </div>
      </header>

      <div className="kn" id="site-menu">
        <div className="kn-overlay" onClick={close} />
        <nav className="kn-panel" aria-label="Main">
          <div className="kn-layer" /><div className="kn-layer" /><div className="kn-layer" />
          <div className="kn-shapes" aria-hidden="true">
            {SHAPES.map((s, i) => <svg key={i} className="kn-shape" viewBox="0 0 400 400" fill="currentColor">{s}</svg>)}
          </div>
          <ul className="kn-list">
            {items.map((n, i) => (
              <li key={n.id} onMouseEnter={shape(i, true)} onMouseLeave={shape(i, false)} onFocus={shape(i, true)} onBlur={shape(i, false)}>
                <a className="kn-link" href={"#" + n.id} aria-current={active === n.id ? "location" : undefined} onClick={pick(n.id)}>
                  <span className="kn-mask"><span className="kn-text">{n.label}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  )
}
