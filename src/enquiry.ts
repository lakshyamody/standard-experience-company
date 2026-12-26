/* Enquiry fields and rules, shared by the form and the server. */
export type Field = { name: string; label: string; type: string; max: number; auto?: string; need?: string; optional?: boolean; hint?: string }
export type Values = Record<string, string>

export const FIELDS: Field[] = [
  { name: "name", label: "Name", type: "text", max: 100, auto: "name", need: "Tell us your name." },
  { name: "company", label: "Company / Organisation", type: "text", max: 120, auto: "organization", optional: true },
  { name: "email", label: "Email", type: "email", max: 200, auto: "email", need: "We need an email to reply to." },
  { name: "phone", label: "Phone number", type: "tel", max: 40, auto: "tel", need: "Add a number we can reach you on." },
  { name: "type", label: "Event type", type: "select", max: 80, need: "Choose the closest match." },
  { name: "date", label: "Event date", type: "date", max: 10, optional: true },
  { name: "location", label: "Event location", type: "text", max: 200, hint: "City or venue", need: "Where is it happening?" },
  { name: "guests", label: "Expected number of guests", type: "text", max: 40, optional: true },
  { name: "details", label: "Additional details", type: "textarea", max: 3000, optional: true },
]

/** `minDate` is YYYY-MM-DD. The server allows a day of slack for time zones. */
export function checkField(f: Field, value: string, minDate: string) {
  const v = value.trim()
  if (!v) return f.optional ? "" : f.need || "Required."
  if (v.length > f.max) return `Keep this under ${f.max} characters.`
  if (f.name === "email" && !/^[^\s@,;<>"()]+@[^\s@,;<>"()]+\.[^\s@,;<>"().]{2,}$/.test(v)) return "That email doesn't look right."
  if (f.name === "phone") {
    const digits = v.replace(/\D/g, "").length
    if (digits < 7) return "That number looks too short."
    if (digits > 20) return "That number looks too long."
  }
  if (f.name === "date") {
    if (!/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v))) return "Pick a valid date."
    if (v < minDate) return "Pick a date in the future."
  }
  return ""
}

export function checkAll(v: Values, minDate: string) {
  const out: Values = {}
  for (const f of FIELDS) {
    const m = checkField(f, v[f.name] || "", minDate)
    if (m) out[f.name] = m
  }
  return out
}

export const rows = (v: Values) => FIELDS.map((f) => [f.label, (v[f.name] || "").trim()]).filter((x) => x[1])
