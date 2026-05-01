import { spawn } from "node:child_process"
import process from "node:process"

const [prefix, ...args] = process.argv.slice(2)

if (!prefix || args.length === 0) {
  console.error("Usage: node scripts/npm-prefix.mjs <prefix> <npm args...>")
  process.exit(1)
}

const command = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : "npm"
const commandArgs =
  process.platform === "win32"
    ? ["/d", "/s", "/c", ["npm.cmd", "--prefix", prefix, ...args].map(quoteWindowsArg).join(" ")]
    : ["--prefix", prefix, ...args]

const child = spawn(command, commandArgs, {
  stdio: "inherit",
})

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 0)
})

function quoteWindowsArg(value) {
  if (!/[\s"]/u.test(value)) return value
  return `"${value.replace(/"/g, '\\"')}"`
}
