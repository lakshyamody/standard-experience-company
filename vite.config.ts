import { fileURLToPath, URL } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"
import { localEnquiries } from "./server/local"

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localEnquiries(loadEnv(mode, ".", ["RESEND_", "ENQUIRY_"]))],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Vite's own defaults, plus the saved enquiries: never serve these over HTTP.
  server: { fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "*.jsonl"] } },
}))
