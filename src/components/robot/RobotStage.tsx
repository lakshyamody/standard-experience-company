import * as React from "react"
import { BRAND, ROBOT } from "@/content"
import { ACTIVITIES } from "./activities"
import type { ActivityId } from "./activities"
import { createStage } from "./stage"

type Stage = ReturnType<typeof createStage>

/** Runs the 3D scene inside `host`. An error is handed to React so the page's error boundary can hide the robot when WebGL is unavailable. */
function useStage(host: React.RefObject<HTMLElement>, options: () => Parameters<typeof createStage>[1]) {
  const stage = React.useRef<Stage>()
  const [error, setError] = React.useState<unknown>()
  if (error) throw error
  React.useEffect(() => {
    try {
      stage.current = createStage(host.current!, options())
    } catch (e) {
      setError(e)
    }
    return () => stage.current?.dispose()
    // The options only hold refs and state setters, which never change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return stage
}

/** The robot on its own. Pressing it moves on to its next activity. */
function Solo() {
  const host = React.useRef<HTMLButtonElement>(null)
  const stage = useStage(host, () => ({ solo: true }))
  return <button type="button" ref={host} className="humanoid" aria-label={`${ROBOT}, the 3D humanoid robot. Press to see another activity`} onClick={() => stage.current?.next()} />
}

/** The robot with guests, and a button for each activity. It works through them all until one is chosen. */
function WithGuests() {
  const host = React.useRef<HTMLDivElement>(null)
  const print = React.useRef<HTMLCanvasElement>(null)
  const [current, setCurrent] = React.useState<ActivityId>(ACTIVITIES[0].id)
  const [printed, setPrinted] = React.useState(false)
  const stage = useStage(host, () => ({ print: print.current, onActivity: setCurrent, onPrint: setPrinted }))
  return (
    <>
      <div className="moves-stage">
        <div className="humanoid" ref={host} role="img" aria-label={`3D scene of ${ROBOT}, the humanoid robot: ${ACTIVITIES.find(a => a.id === current)!.line}`} />
        <div className="snap" data-on={printed || undefined} aria-hidden="true">
          <canvas ref={print} width={480} height={360} />
          <span>{BRAND}</span>
        </div>
      </div>
      <p className="moves-line">{ACTIVITIES.find(a => a.id === current)!.line}</p>
      <div className="moves-pick" role="group" aria-label={`Choose what ${ROBOT} does`}>
        {ACTIVITIES.map(a => (
          <button key={a.id} type="button" aria-pressed={a.id === current} onClick={() => stage.current?.play(a.id)}>{a.label}</button>
        ))}
      </div>
    </>
  )
}

export default function RobotStage({ solo }: { solo?: boolean }) {
  return solo ? <Solo /> : <WithGuests />
}
