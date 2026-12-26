import { appendFile, mkdir, readFile } from "node:fs/promises"
import type { IncomingMessage, ServerResponse } from "node:http"
import type { Plugin } from "vite"
import { handleEnquiry, type Saved } from "./enquiry.js"

const FILE = "data/enquiries.jsonl"

async function save(e: Saved) {
  await mkdir("data", { recursive: true })
  const old = await readFile(FILE, "utf8").catch(() => "")
  if (!old.includes(e.key)) await appendFile(FILE, JSON.stringify(e) + "\n", { mode: 0o600 })
}

/** Runs /api/enquiry inside `vite dev` and `vite preview`, and keeps a copy in data/enquiries.jsonl. */
export function localEnquiries(env: Record<string, string>): Plugin {
  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const chunks: Buffer[] = []
      let size = 0
      for await (const c of req) if ((size += c.length) <= 100_000) chunks.push(c)
      const out = await handleEnquiry(
        new Request("http://localhost/api/enquiry", {
          method: req.method,
          headers: { "content-type": req.headers["content-type"] || "" },
          body: req.method === "POST" ? Buffer.concat(chunks).toString("utf8") : undefined,
        }),
        { env, ip: req.socket.remoteAddress || "local", save },
      )
      res.writeHead(out.status, Object.fromEntries(out.headers))
      res.end(await out.text())
    } catch (err) {
      console.error("[enquiry]", err)
      res.writeHead(500, { "Content-Type": "application/json" }).end('{"ok":false}')
    }
  }
  return {
    name: "local-enquiries",
    configureServer: (s) => void s.middlewares.use("/api/enquiry", handle),
    configurePreviewServer: (s) => void s.middlewares.use("/api/enquiry", handle),
  }
}
