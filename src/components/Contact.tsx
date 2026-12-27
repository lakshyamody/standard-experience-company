import * as React from "react"
import { checkAll, checkField, FIELDS, rows, type Values } from "@/enquiry"
import { ROBOT, EVENT_TYPES, FORM_ENDPOINT, WHATSAPP_NUMBER } from "@/content"
import { Arrow, Split } from "./ui"

const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

const check = (name: string, value: string) => checkField(FIELDS.find((f) => f.name === name)!, value, today())

// crypto.randomUUID is missing on plain-http pages, such as a phone on the local network
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2)

const DRAFT = "booth-enquiry"
const readDraft = (): Values => {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT) || "{}")
  } catch {
    return {}
  }
}

type Status = "edit" | "sending" | "sent" | "failed" | "busy"

/** `preset` is the event type of the occasion they clicked. A new object each click, so the same one can be picked twice. */
export function Contact({ preset }: { preset: { type: string } | null }) {
  const [v, setV] = React.useState<Values>(() => readDraft())
  const [err, setErr] = React.useState<Record<string, string>>({})
  const [status, setStatus] = React.useState<Status>("edit")
  const [copied, setCopied] = React.useState(false)
  const id = React.useRef(newId())
  const sending = React.useRef(false)
  const trap = React.useRef<HTMLInputElement>(null)
  const form = React.useRef<HTMLFormElement>(null)
  const done = React.useRef<HTMLHeadingElement>(null)

  const summary = () => {
    const r = rows(v)
    return "Hello, I'm planning an event and I'm interested in the robot photo booth." + (r.length ? "\n\n" + r.map((x) => x.join(": ")).join("\n") : "")
  }
  const wa = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(summary())}`

  const set = (name: string, value: string) => {
    setV((s) => ({ ...s, [name]: value }))
    if (err[name]) setErr((s) => ({ ...s, [name]: check(name, value) }))
  }

  const showErrors = (next: Values) => {
    setErr(next)
    const first = FIELDS.find((f) => next[f.name])
    if (first) (form.current?.elements.namedItem(first.name) as HTMLElement | null)?.focus()
    return !!first
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sending.current || showErrors(checkAll(v, today()))) return
    sending.current = true
    setStatus("sending")
    try {
      const r = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...v, id: id.current, contact_ref: trap.current?.value }),
        signal: AbortSignal.timeout(20000),
      })
      const out = await r.json().catch(() => null)
      if (r.ok && out?.ok === true) {
        id.current = newId()
        setStatus("sent")
      } else if (r.status === 422 && out?.errors) {
        setStatus("edit")
        showErrors(out.errors)
      } else setStatus(r.status === 429 ? "busy" : "failed")
    } catch {
      setStatus("failed")
    } finally {
      sending.current = false
    }
  }

  const again = () => {
    setV({})
    setErr({})
    setStatus("edit")
  }

  React.useEffect(() => {
    if (status === "sent") done.current?.focus()
  }, [status])

  // Keep what they typed if the page reloads. It stays in this tab only and goes once sent.
  React.useEffect(() => {
    try {
      if (status === "sent") sessionStorage.removeItem(DRAFT)
      else sessionStorage.setItem(DRAFT, JSON.stringify(v))
    } catch { /* storage blocked: the form still works */ }
  }, [v, status])

  React.useEffect(() => {
    if (!preset || sending.current) return
    setStatus((s) => (s === "sent" ? "edit" : s))
    setV((s) => ({ ...s, type: preset.type }))
    setErr((e) => ({ ...e, type: "" }))
  }, [preset])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary())
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="sec contact wrap" id="contact" aria-labelledby="contact-h">
      <div className="contact-side">
        <Split text="Tell Us About Your Event." id="contact-h" />
        <p className="lede">Share what you know so far. We'll reply to talk through {ROBOT}, the photo booth and your venue.</p>
        {WHATSAPP_NUMBER && (
        <a className="btn btn-line" href={wa} target="_blank" rel="noreferrer">
          <svg className="wa" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
            <path d="M3.5 20.5 5 16a8.7 8.7 0 1 1 3.3 3.1z" />
            <path d="M9 8.3c-.6 2.8 3 6.7 6 6.6.9-.1 1.5-.9 1.5-1.6l-2-1-1 1c-1.2-.4-2.2-1.4-2.7-2.6l.9-1-.9-1.9c-.7-.2-1.6 0-1.8.5z" />
          </svg>
          Message us on WhatsApp
        </a>
        )}
      </div>

      {status === "sent" ? (
        <div className="done">
          <h3 tabIndex={-1} ref={done}>Thank you. We have your enquiry.</h3>
          <p>We'll reply to {v.email.trim()}.</p>
          <pre>{rows(v).map((x) => x.join(": ")).join("\n")}</pre>
          <div className="row">
            <button className="btn btn-line" onClick={copy}>{copied ? "Copied" : "Copy details"}</button>
            <button className="btn btn-text" onClick={again}>Send another enquiry</button>
          </div>
        </div>
      ) : (
        <form ref={form} className="form" onSubmit={submit} noValidate>
          {FIELDS.map((f) => {
            const shared = {
              id: "f-" + f.name,
              name: f.name,
              value: v[f.name] || "",
              required: !f.optional,
              "aria-invalid": !!err[f.name],
              "aria-describedby": err[f.name] ? "e-" + f.name : undefined,
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(f.name, e.target.value),
              onBlur: () => v[f.name] && setErr((s) => ({ ...s, [f.name]: check(f.name, v[f.name]) })),
            }
            return (
              <div className={f.type === "textarea" ? "field wide" : "field"} key={f.name}>
                <label htmlFor={"f-" + f.name}>{f.label}{f.optional && <span> (optional)</span>}</label>
                {f.type === "select" ? (
                  <select {...shared}>
                    <option value="" disabled>Select</option>
                    {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea {...shared} rows={4} maxLength={f.max} />
                ) : (
                  <input {...shared} type={f.type} maxLength={f.type === "date" ? undefined : f.max} autoComplete={f.auto || "off"} placeholder={f.hint} min={f.type === "date" ? today() : undefined} />
                )}
                {err[f.name] && <p className="err" id={"e-" + f.name}>{err[f.name]}</p>}
              </div>
            )
          })}
          <input ref={trap} className="trap" name="contact_ref" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="wide form-end">
            <button className="btn btn-light btn-xl" disabled={status === "sending"}>{status === "sending" ? "Sending" : "Let's Plan Your Event"} <Arrow /></button>
{(status === "failed" || status === "busy") && (
              <div className="err" role="alert">
                <p>
                  {status === "busy" ? "That's a lot of tries in a row. Wait ten minutes and send it again." : "That didn't go through. Your details are still here, so please try again."}
                  {WHATSAPP_NUMBER && <> Or <a href={wa} target="_blank" rel="noreferrer">send them on WhatsApp</a>.</>}
                </p>
                <button type="button" className="btn btn-text" onClick={copy}>{copied ? "Copied" : "Copy details"}</button>
              </div>
            )}
          </div>
        </form>
      )}
    </section>
  )
}
