import * as React from "react"
import { Photo, Split } from "./ui"

const KINDS = {
  wedding: { tab: "Wedding", label: "Names on the frame", empty: "Your names", image: "wedding", pos: "30% 30%" },
  corporate: { tab: "Corporate", label: "Event or company name", empty: "Your event", image: "corporate", pos: "20% 30%" },
} as const
const FINISHES = ["Ivory", "Black", "Silver"] as const

/** Try a branded photo frame: pick the occasion and finish, type a name, see the print. */
export function FrameStudio() {
  const [kind, setKind] = React.useState<keyof typeof KINDS>("wedding")
  const [finish, setFinish] = React.useState<(typeof FINISHES)[number]>("Ivory")
  const [name, setName] = React.useState("")
  const k = KINDS[kind]
  return (
    <div className="wrap frames">
      <div className="print" data-kind={kind} data-finish={finish}>
        <div className="print-art">
          {(["wedding", "corporate"] as const).map((x) => (
            <div key={x} data-on={kind === x || undefined}><Photo name={KINDS[x].image} pos={KINDS[x].pos} alt={kind === x ? "Sample framed photograph of guests with the robot" : ""} sizes="(max-width: 819px) 90vw, 40vw" /></div>
          ))}
        </div>
        <p aria-live="polite">{name.trim() || k.empty}</p>
      </div>
      <div className="frames-side">
        <Split as="h3" text="Put your name on every frame." className="h3" />
        <p className="lede">Photo frames can be customised for weddings and corporate events. Try one.</p>
        <fieldset>
          <legend>Occasion</legend>
          <div className="seg">
            {(Object.keys(KINDS) as (keyof typeof KINDS)[]).map((x) => (
              <label key={x}><input type="radio" name="frame-kind" checked={kind === x} onChange={() => setKind(x)} /><span>{KINDS[x].tab}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Finish</legend>
          <div className="seg">
            {FINISHES.map((x) => (
              <label key={x}><input type="radio" name="frame-finish" checked={finish === x} onChange={() => setFinish(x)} /><span>{x}</span></label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="frame-name">{k.label}</label>
          <input id="frame-name" value={name} maxLength={28} placeholder={k.empty} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </div>
      </div>
    </div>
  )
}
