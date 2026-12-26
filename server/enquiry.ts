import { checkAll, FIELDS, rows, type Values } from "../src/enquiry.js"

/* Receives an enquiry and emails it through Resend.
   It answers { ok: true } only once the enquiry is really delivered (or, on a
   local machine without email set up, saved to disk). */

export type Saved = { key: string; at: string; values: Values }
type Deps = {
  env: Record<string, string | undefined>
  ip: string
  save?: (e: Saved) => Promise<void>
  fetch?: typeof fetch
}

const MAX_BODY = 20_000
const WINDOW = 10 * 60_000
const LIMIT = 8
const hits = new Map<string, number[]>()

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } })
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim()
// Keeps the line breaks people type in "Additional details".
const manyLines = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()

// Per server instance, so it slows a flood down. It is not a hard limit.
function limited(ip: string) {
  const now = Date.now()
  if (hits.size > 5000) hits.clear()
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW)
  if (recent.length >= LIMIT) return true
  hits.set(ip, [...recent, now])
  return false
}

async function digest(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("")
}

async function sendEmail(e: Saved, deps: Deps) {
  const { env } = deps
  const v = e.values
  const list = rows(v)
  const body = JSON.stringify({
    from: env.ENQUIRY_FROM,
    to: env.ENQUIRY_TO!.split(",").map((s) => s.trim()).filter(Boolean),
    reply_to: v.email,
    subject: `New enquiry: ${v.type}, ${v.location} (${v.name})`,
    text: list.map((r) => r.join(": ")).join("\n") + "\n\nReply to this email to answer them directly.",
    html: `<table cellpadding="8" style="font:16px/1.5 sans-serif;border-collapse:collapse">${list
      .map(([k, x]) => `<tr><td style="color:#666;vertical-align:top">${esc(k)}</td><td>${esc(x).replace(/\n/g, "<br>")}</td></tr>`)
      .join("")}</table><p style="font:14px sans-serif;color:#666">Reply to this email to answer them directly.</p>`,
  })
  // Safe to retry: Resend sends only one email per Idempotency-Key.
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 500))
    try {
      const r = await (deps.fetch || fetch)("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": e.key },
        body,
        signal: AbortSignal.timeout(6000),
      })
      if (r.ok) return true
      console.error("[enquiry] Resend refused the email:", r.status, (await r.text()).slice(0, 300))
      if (r.status < 500 && r.status !== 429 && r.status !== 409) return false
    } catch (err) {
      console.error("[enquiry] Could not reach Resend:", err instanceof Error ? err.message : err)
    }
  }
  return false
}

export async function handleEnquiry(req: Request, deps: Deps) {
  if (req.method !== "POST") return json(405, { ok: false })
  if (!req.headers.get("content-type")?.startsWith("application/json")) return json(415, { ok: false })

  let data: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > MAX_BODY) return json(413, { ok: false })
    data = JSON.parse(raw)
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error()
  } catch {
    return json(400, { ok: false })
  }

  // Hidden field that only bots fill in. Refuse openly, so a person is never told it worked.
  if (data.contact_ref) return json(400, { ok: false })

  const values: Values = {}
  for (const f of FIELDS) values[f.name] = typeof data[f.name] === "string" ? (f.type === "textarea" ? manyLines : oneLine)(data[f.name] as string) : ""

  const errors = checkAll(values, new Date(Date.now() - 86_400_000).toISOString().slice(0, 10))
  if (Object.keys(errors).length) return json(422, { ok: false, errors })
  if (limited(deps.ip)) return json(429, { ok: false })

  // Same submission retried → same key. Edited details → new key.
  const key = await digest(JSON.stringify([String(data.id || "").slice(0, 64), values]))
  const entry: Saved = { key, at: new Date().toISOString(), values }

  let saved = false
  if (deps.save) {
    try {
      await deps.save(entry)
      saved = true
    } catch (err) {
      console.error("[enquiry] Could not save to disk:", err)
    }
  }
  const { RESEND_API_KEY, ENQUIRY_TO, ENQUIRY_FROM } = deps.env
  if (RESEND_API_KEY && ENQUIRY_TO && ENQUIRY_FROM) return (await sendEmail(entry, deps)) ? json(200, { ok: true }) : json(502, { ok: false })
  if (saved) return json(200, { ok: true })
  console.error("[enquiry] Email is not set up. Add RESEND_API_KEY, ENQUIRY_TO and ENQUIRY_FROM.")
  return json(503, { ok: false })
}
