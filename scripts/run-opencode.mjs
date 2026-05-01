import { spawn } from "node:child_process"
import process from "node:process"

const args = process.argv.slice(2)
const command = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : "opencode"
const commandArgs =
  process.platform === "win32"
    ? ["/d", "/s", "/c", ["opencode.cmd", ...args].map(quoteWindowsArg).join(" ")]
    : args

const child = spawn(command, commandArgs, {
  stdio: "inherit",
  env: {
    ...process.env,
    XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME ?? `${process.cwd()}/.config`,
  },
})

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 0)
})

function quoteWindowsArg(value) {
  if (!/[\s"]/u.test(value)) return value
  return `"${value.replace(/"/g, '\\"')}"`
}
