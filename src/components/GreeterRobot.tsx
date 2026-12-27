import * as React from "react"
import { Concept } from "@/components/ui"

const CompanionRobot = React.lazy(() => import("@/components/ui/companion-robot"))

/** The 3D robot. three.js is large, so it is only fetched once the page has loaded and the robot is near the screen. */
export function GreeterRobot({ hero }: { hero?: boolean }) {
  const root = React.useRef<HTMLDivElement>(null)
  const [near, setNear] = React.useState(false)

  React.useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setNear(true)
      io.disconnect()
    }, { rootMargin: "900px 0px" })
    const start = () => io.observe(root.current!)
    if (document.readyState === "complete") start()
    else window.addEventListener("load", start, { once: true })
    return () => {
      window.removeEventListener("load", start)
      io.disconnect()
    }
  }, [])

  return (
    <div className={hero ? "greeter greeter-hero" : "greeter"} ref={root}>
      {near && (
        <Quiet>
          <React.Suspense fallback={null}>
            <CompanionRobot
              label="Waving 3D robot. Press to lift its visor"
              ledColor="#e2e5ea"
              screenTitle="Hello"
              screenTagline="WELCOME"
              titleFont={{ fontFamily: '"Funnel Display Variable"', fontWeight: 500 }}
              taglineFont={{ fontFamily: '"Funnel Sans Variable"' }}
            />
          </React.Suspense>
        </Quiet>
      )}
      {!hero && <Concept />}
    </div>
  )
}

/** The robot is decoration: if its code fails to download, the page carries on without it. */
class Quiet extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  render() {
    return this.state.failed ? null : this.props.children
  }
}
