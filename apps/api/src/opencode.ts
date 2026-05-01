import { createOpencodeClient } from "@opencode-ai/sdk/v2"

const baseUrl = process.env.OPENCODE_BASE_URL ?? "http://127.0.0.1:4096"

export const opencode = createOpencodeClient({
  baseUrl,
  throwOnError: true,
})

export { baseUrl as opencodeBaseUrl }
