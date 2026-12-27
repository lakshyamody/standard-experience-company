import * as React from "react"
import { Concept } from "@/components/ui"

const RobotStage = React.lazy(() => import("@/components/robot/RobotStage"))

/** The 3D robot: alone in the hero, with guests elsewhere. three.js is large, so it is only fetched once the page has loaded and the robot is near the screen. */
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
    <div className={hero ? "greeter-hero" : "moves-robot"} ref={root}>
      {near && (
        <Quiet>
          <React.Suspense fallback={null}>
            <RobotStage solo={hero} />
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
