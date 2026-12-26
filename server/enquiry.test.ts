import { expect, test } from "bun:test"
import { handleEnquiry } from "./enquiry"

const good = { id: "a", name: "Test <b>Person</b>", email: "t@example.com", phone: "+91 98765 43210", type: "Wedding", location: "Jaipur", guests: "300", details: "Two evenings.\r\nOutdoor <lawn>." }
const env = { RESEND_API_KEY: "k", ENQUIRY_TO: "one@example.com, two@example.com", ENQUIRY_FROM: "Site <s@example.com>" }
let n = 0
const post = (body: unknown, o: { env?: object; ip?: string; replies?: number[]; save?: () => Promise<void> } = {}) => {
  const calls: { key: string; body: any }[] = []
  const replies = [...(o.replies || [200])]
  const fake = (async (_: string, i: any) => {
    calls.push({ key: i.headers["Idempotency-Key"], body: JSON.parse(i.body) })
    const s = replies.shift() ?? 200
    if (!s) throw new Error("network down")
    return new Response("{}", { status: s })
  }) as any
  const req = new Request("http://x/api/enquiry", { method: "POST", headers: { "content-type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) })
  return handleEnquiry(req, { env: (o.env || env) as any, ip: o.ip || "ip" + n++, fetch: fake, save: o.save }).then(async (r) => ({ status: r.status, json: await r.json(), calls }))
}

test("emails the team, replies go to the guest, HTML is escaped", async () => {
  const r = await post(good)
  expect(r.status).toBe(200)
  const m = r.calls[0].body
  expect(m.to).toEqual(["one@example.com", "two@example.com"])
  expect(m.reply_to).toBe("t@example.com")
  expect(m.html).not.toContain("<b>")
  expect(m.text).toContain("Expected number of guests: 300")
  expect(m.text).toContain("Two evenings.\nOutdoor <lawn>.")
  expect(m.html).toContain("Two evenings.<br>Outdoor &#60;lawn&#62;.")
})
test("line breaks cannot reach the subject", async () => {
  expect((await post({ ...good, name: "A\r\nBcc: x@example.com" })).calls[0].body.subject).not.toMatch(/[\r\n]/)
})
test("temporary failures retry with the same key", async () => {
  for (const first of [500, 429, 0]) {
    const r = await post(good, { replies: [first, 200] })
    expect([r.status, r.calls.length]).toEqual([200, 2])
    expect(r.calls[0].key).toBe(r.calls[1].key)
  }
})
test("never claims success when email fails, even if a copy was saved", async () => {
  expect((await post(good, { replies: [403], save: async () => {} })).status).toBe(502)
  expect((await post(good, { replies: [500, 500] })).status).toBe(502)
  expect((await post(good, { env: {} })).status).toBe(503)
  expect((await post(good, { env: {}, save: async () => { throw new Error("disk") } })).status).toBe(503)
})
test("edited details get a new key", async () => {
  expect((await post(good)).calls[0].key).not.toBe((await post({ ...good, location: "Goa" })).calls[0].key)
})
test("refuses bad input", async () => {
  const r = await post({ name: 5, email: "a@b", phone: "12", date: "2020-01-01" })
  expect(r.status).toBe(422)
  expect(Object.keys(r.json.errors).sort()).toEqual(["date", "email", "location", "name", "phone", "type"])
  expect((await post("nope")).status).toBe(400)
  expect((await post("[]")).status).toBe(400)
  expect((await post("x".repeat(30000))).status).toBe(413)
  expect((await post({ ...good, contact_ref: "x" })).status).toBe(400)
  expect((await post({ ...good, email: "a@b.com,c@d.com" })).status).toBe(422)
})
test("limits a flood from one address", async () => {
  const s = []
  for (let i = 0; i < 9; i++) s.push((await post(good, { ip: "flood" })).status)
  expect(s.slice(0, 8).every((x) => x === 200)).toBe(true)
  expect(s[8]).toBe(429)
})
