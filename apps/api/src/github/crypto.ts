import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto"

const ALGORITHM = "aes-256-gcm"
const IV_LENGTH = 12
const TAG_LENGTH = 16

function getKey(): Buffer {
  const secret = process.env.COMPILLA_SECRET?.trim()
  if (!secret) {
    throw new Error(
      "COMPILLA_SECRET env var is not set. Generate one with: " +
        `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`,
    )
  }
  return createHash("sha256").update(secret).digest()
}

/** Encrypts plaintext with AES-256-GCM and returns base64(iv || tag || ciphertext). */
export function encrypt(plaintext: string): string {
  if (!plaintext) return ""
  const key = getKey()
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, ciphertext]).toString("base64")
}

/** Decrypts a value produced by encrypt(). */
export function decrypt(payload: string): string {
  if (!payload) return ""
  const key = getKey()
  const buffer = Buffer.from(payload, "base64")
  const iv = buffer.subarray(0, IV_LENGTH)
  const tag = buffer.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH)
  const ciphertext = buffer.subarray(IV_LENGTH + TAG_LENGTH)
  const decipher = createDecipheriv(ALGORITHM, key, iv)
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8")
}
