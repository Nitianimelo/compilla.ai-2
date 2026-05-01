import express from "express"
import fs from "node:fs"
import path from "node:path"
import { router } from "./routes.js"
import { ensureStorage } from "./storage.js"
import { rootDir } from "./paths.js"

const app = express()
const port = Number(process.env.API_PORT ?? 8000)
const frontendDist = path.join(rootDir, "frontend", "dist")

app.use(express.json({ limit: "2mb" }))
app.use(router)

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist))
  app.get(/.*/u, (_request, response) => {
    response.sendFile(path.join(frontendDist, "index.html"))
  })
}

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Internal server error."
  response.status(500).json({ error: message })
})

await ensureStorage()

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
