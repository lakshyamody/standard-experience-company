import { handleEnquiry } from "../server/enquiry.js"

declare const process: { env: Record<string, string | undefined> }

// Vercel function: POST /api/enquiry
export function POST(req: Request) {
  const ip = req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"
  return handleEnquiry(req, { env: process.env, ip })
}
