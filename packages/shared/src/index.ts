export type WorkspacePreview = {
  id: string
  name: string
  url: string
  status: "starting" | "running" | "failed" | "stopped"
}
