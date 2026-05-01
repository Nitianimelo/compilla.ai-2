import React from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"

function App() {
  return (
    <main className="shell">
      <section className="panel">
        <p className="eyebrow">Compilla.ai</p>
        <h1>Vibecoding workspace</h1>
        <p>
          Frontend scaffold for a custom coding agent experience powered by the
          OpenCode server and SDK.
        </p>
      </section>

      <section className="grid">
        <article>
          <h2>Chat</h2>
          <p>Custom UI for sessions, prompts, model selection, and approvals.</p>
        </article>
        <article>
          <h2>Files</h2>
          <p>Workspace tree, diffs, status, and editor integration through the API.</p>
        </article>
        <article>
          <h2>Preview</h2>
          <p>Reserved area for app previews, logs, and deployment checks.</p>
        </article>
      </section>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
