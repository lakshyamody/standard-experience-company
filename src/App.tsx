import * as React from "react"
import { BOOTH, BRAND, GREETING, NAV, OCCASIONS, STEPS, WHATSAPP_NUMBER } from "@/content"
import { Arrow, Concept, Modal, Photo, scrollToId, Split } from "@/components/ui"
import { FrameStudio } from "@/components/FrameStudio"
import { Contact } from "@/components/Contact"
import { storyboard } from "@/motion"

const go = (id: string) => (e: React.MouseEvent) => {
  e.preventDefault()
  scrollToId(id)
}

function Nav() {
  const [active, setActive] = React.useState("")
  const [menu, setMenu] = React.useState(false)
  const [solid, setSolid] = React.useState(false)

  React.useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" })
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s))
    return () => {
      window.removeEventListener("scroll", onScroll)
      io.disconnect()
    }
  }, [])

  const pick = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setMenu(false)
    requestAnimationFrame(() => scrollToId(id))
  }

  return (
    <>
      <header className="nav" data-solid={solid || undefined}>
        <div className="nav-in">
          <a className="brand" href="#top" onClick={go("top")}>{BRAND}</a>
          <nav className="links" aria-label="Main">
            {NAV.map((n) => (
              <a key={n.id} href={"#" + n.id} aria-current={active === n.id || undefined} onClick={go(n.id)}>{n.label}</a>
            ))}
          </nav>
          <a className="btn btn-light nav-cta" href="#contact" onClick={go("contact")}>Enquire</a>
          <button className="burger" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenu(true)}><i /><i /></button>
        </div>
      </header>
      <Modal open={menu} onClose={() => setMenu(false)} label="menu-h" className="menu">
        <p className="brand" id="menu-h">{BRAND}</p>
        <nav aria-label="Menu">
          {NAV.map((n) => <a key={n.id} href={"#" + n.id} onClick={pick(n.id)}>{n.label}</a>)}
        </nav>
        <a className="btn btn-light btn-xl" href="#contact" onClick={pick("contact")}>Enquire for Your Event <Arrow /></a>
      </Modal>
    </>
  )
}

/** The pinned photo booth. Scrolling takes the next picture. */
function Booth() {
  const root = React.useRef<HTMLElement>(null)
  const [step, setStep] = React.useState(0)
  const last = BOOTH.length - 1

  React.useEffect(() => {
    const el = root.current!
    let frame = 0
    const read = () => {
      frame = 0
      const r = el.getBoundingClientRect()
      const p = -r.top / (r.height - window.innerHeight)
      setStep(Math.min(last, Math.max(0, Math.floor(p * BOOTH.length))))
    }
    const on = () => { frame ||= requestAnimationFrame(read) }
    read()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
    }
  }, [last])

  const jump = (i: number) => {
    const el = root.current!
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + ((i + 0.5) / BOOTH.length) * (el.offsetHeight - window.innerHeight), behavior: "smooth" })
  }

  return (
    <section className="booth" id="photo-booth" aria-labelledby="booth-h" ref={root}>
      <div className="booth-stage" data-step={step}>
        <div className="shots">
          {BOOTH.map((b, i) => (
            <div className="shot" key={i} data-on={step === i || undefined} aria-hidden={step !== i} style={{ "--p": b.pos, "--pp": b.phonePos } as React.CSSProperties}>
              <Photo name={b.image} alt={b.alt} sizes="(max-width: 819px) 110vh, 100vw" />
            </div>
          ))}
          <div className="finder" aria-hidden="true"><i /><i /><i /><i /></div>
          <div className="phone" aria-hidden={step !== last}>
            <div className="phone-in">
              <p>Your photographs</p>
              <div className="phone-grid">
                {(["pose", "wedding", "corporate", "meet"] as const).map((n, i) => <Photo key={n} name={n} alt="" sizes="320px" pos={i === 2 ? "20% 30%" : "50% 30%"} />)}
              </div>
            </div>
          </div>
          <Concept />
        </div>
        <div className="booth-shade" />
        {step > 0 && <div className="flash" key={step} aria-hidden="true" />}
        <div className="wrap booth-copy">
          <Split text="Not Your Usual Photo Booth." id="booth-h" className="h2" />
          <ol className="points">
            {BOOTH.map((b, i) => (
              <li key={b.text} data-on={step === i || undefined}><button onClick={() => jump(i)} aria-current={step === i ? "step" : undefined}>{b.text}</button></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const root = React.useRef<HTMLDivElement>(null)
  const [preset, setPreset] = React.useState<{ type: string } | null>(null)

  React.useLayoutEffect(() => (root.current ? storyboard(root.current) : undefined), [])
  React.useEffect(() => {
    if (location.hash === "#contact") setTimeout(() => scrollToId("contact"), 400)
  }, [])

  const plan = (type: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setPreset({ type })
    scrollToId("contact")
  }

  return (
    <div ref={root} className="site">
      <a className="skip" href="#experience" onClick={go("experience")}>Skip to content</a>
      <Nav />
      <main>
        <section className="hero" id="top">
          <div className="hero-art"><Photo name="hero" eager sizes="(max-width: 819px) 130vh, 100vw" alt="A white humanoid robot waves among laughing wedding guests under chandeliers" /></div>
          <div className="hero-shade" />
          <div className="wrap hero-copy">
            <h1 className="h1">Give Your Guests an Experience They'll Never Forget.</h1>
            <p>A humanoid robot photo booth and interactive greeting experience designed to make weddings, corporate events and brand activations unforgettable.</p>
            <div className="row">
              <a className="btn btn-light btn-xl" href="#contact" onClick={go("contact")}>Enquire for Your Event <Arrow /></a>
              <a className="btn btn-line btn-xl" href="#experience" onClick={go("experience")}>Explore the Experience</a>
            </div>
          </div>
          <a className="cue" href="#experience" onClick={go("experience")} aria-label="Scroll to the experience"><i /></a>
          <Concept />
        </section>

        <section className="sec" id="experience" aria-labelledby="exp-h">
          <div className="wrap head">
            <Split text="Meet Your Event's Most Unexpected Guest." id="exp-h" />
            <p className="lede" data-rv>Imagine walking into an event and being greeted by a real humanoid robot. Guests can interact with it, pose for photographs and take home a memory unlike any other.</p>
          </div>
          <div className="wide-art" data-zoom><Photo name="friends" alt="Three friends in black tie pose with the robot, all with folded arms" sizes="100vw" pos="70% 30%" /><Concept /></div>
          <div className="wrap blocks">
            <article data-rv>
              <div className="block-art"><Photo name="meet" alt="A guest laughs as the robot waves to her" sizes="(max-width: 819px) 100vw, 33vw" /></div>
              <h3>Meet the Robot</h3>
              <p>A humanoid robot welcomes guests and interacts with them.</p>
            </article>
            <article data-rv>
              <div className="block-art"><Photo name="pose" alt="A guest high-fives the robot for a photograph" sizes="(max-width: 819px) 100vw, 33vw" /></div>
              <h3>Strike a Pose</h3>
              <p>Guests take fun, professionally captured photographs with the robot.</p>
            </article>
            <article data-rv>
              <div className="block-art keep">
                <div className="mini mini-b"><Photo name="corporate" alt="" sizes="260px" pos="20% 30%" /></div>
                <div className="mini"><Photo name="wedding" alt="A framed print of guests with the robot" sizes="300px" pos="30% 30%" /></div>
              </div>
              <h3>Take the Memory Home</h3>
              <p>Photographs are delivered digitally, with optional branded photo frames and AI-generated portraits.</p>
            </article>
          </div>
        </section>

        <Booth />
        <FrameStudio />

        <section className="greet" id="greeting" aria-labelledby="greet-h">
          <div className="greet-art" data-zoom><Photo name="greeting" alt="The robot welcomes four elegantly dressed guests at the entrance of a luxury venue at night" sizes="(max-width: 819px) 130vw, 100vw" pos="50% 30%" /><Concept /></div>
          <div className="wrap greet-copy">
            <Split text="An Experience That Welcomes Everyone." id="greet-h" />
            <ul>{GREETING.map((g) => <li key={g} data-rv>{g}</li>)}</ul>
          </div>
        </section>

        <section className="sec" id="occasions" aria-labelledby="occ-h">
          <div className="wrap"><Split text="Made for Every Occasion." id="occ-h" /></div>
          <div className="occ">
            {OCCASIONS.map((o) => (
              <a key={o.title} href="#contact" onClick={plan(o.type)}>
                <Photo name={o.image} alt={o.alt} pos={o.pos} sizes="(max-width: 819px) 100vw, 45vw" />
                <div><h3>{o.title}</h3><p>{o.text}</p><span>Enquire <Arrow /></span></div>
              </a>
            ))}
          </div>
        </section>

        <section className="sec wrap how" id="how" aria-labelledby="how-h">
          <Split text="We Bring the Experience to You." id="how-h" />
          <ol>{STEPS.map((s, i) => <li key={s} data-rv><span aria-hidden="true">{i + 1}</span><p>{s}</p></li>)}</ol>
        </section>

        <section className="fin" aria-labelledby="fin-h">
          <div className="fin-stage">
            <div className="fin-window"><Photo name="group" alt="Guests gathered around the robot, laughing" pos="50% 20%" sizes="(max-width: 819px) 130vh, 100vw" /><Concept /></div>
            <div className="fin-copy wrap">
              <h2 className="h2 h2-xl" id="fin-h">Make Your Next Event Unforgettable.</h2>
              <p className="lede">Bring a humanoid robot photo booth and interactive guest experience to your next event.</p>
              <a className="btn btn-light btn-xl" href="#contact" onClick={go("contact")}>Plan Your Experience <Arrow /></a>
            </div>
          </div>
        </section>

        <Contact preset={preset} />
      </main>

      <footer className="foot">
        <div className="wrap foot-row">
          <p>A humanoid robot photo booth and guest greeting experience for events.</p>
          <nav aria-label="Footer">
            {NAV.map((n) => <a key={n.id} href={"#" + n.id} onClick={go(n.id)}>{n.label}</a>)}
          </nav>
          <nav aria-label="Contact links">
            <a href="#contact" onClick={go("contact")}>Enquire</a>
            {WHATSAPP_NUMBER && <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          </nav>
        </div>
        <p className="wordmark" aria-label={BRAND}>
          {BRAND.split(" ").map((w, i) => (
            <span key={i} className="word" aria-hidden="true">{w.split("").map((c, j) => <span key={j} className="ch">{c}</span>)}</span>
          ))}
        </p>
        <div className="wrap legal">
          <p>© {new Date().getFullYear()} {BRAND}</p>
          <p>The images on this site are concept visuals made to show the experience. They are not photographs of past events, and the robot at your event may look different.</p>
        </div>
      </footer>
    </div>
  )
}
