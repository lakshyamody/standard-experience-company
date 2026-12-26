import * as React from "react"
import { IMAGES, type ImageName } from "@/images"

export function Photo({ name, alt, sizes, pos, eager, className }: { name: ImageName; alt: string; sizes: string; pos?: string; eager?: boolean; className?: string }) {
  const m = IMAGES[name]
  return (
    <img
      className={className}
      src={`/images/${name}-${m.s[1]}.webp`}
      srcSet={m.s.map((w) => `/images/${name}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={m.w}
      height={m.h}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={pos ? { objectPosition: pos } : undefined}
    />
  )
}

/** Marks artwork that shows the idea, not a past event. */
export const Concept = () => <span className="concept">Concept visual</span>

export const Arrow = () => (
  <svg className="arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** Heading whose words rise out of a mask when it scrolls into view. */
export function Split({ text, as: As = "h2", className = "h2", id }: { text: string; as?: "h2" | "h3" | "p"; className?: string; id?: string }) {
  return (
    <As className={className} data-split id={id}>
      {text.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          <span className="w"><span data-w>{w}</span></span>{" "}
        </React.Fragment>
      ))}
    </As>
  )
}

/** Native modal dialog: focus trap, Escape and backdrop click included. */
export function Modal({ open, onClose, label, children, className = "" }: { open: boolean; onClose: () => void; label: string; children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLDialogElement>(null)
  React.useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
    document.documentElement.toggleAttribute("data-modal", open)
    return () => document.documentElement.removeAttribute("data-modal")
  }, [open])
  return (
    <dialog ref={ref} className={"modal " + className} aria-labelledby={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      {open && (
        <div className="modal-in">
          <button className="modal-x" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </button>
          {children}
        </div>
      )}
    </dialog>
  )
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" })
}
