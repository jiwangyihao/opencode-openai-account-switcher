import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { randomUUID } from "node:crypto"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { promisify } from "node:util"

const execFileAsync = promisify(execFile)
const commandMaxBuffer = 1024 * 1024 * 10
const forbiddenPackageTerms = [/copilot/i, /wechat/i, /loop-safety/i, /loopSafety/i, /notify/i, /wait/i]

async function runNpm(args, options = {}) {
  const command = process.platform === "win32" ? "cmd.exe" : "npm"
  const commandArgs = process.platform === "win32" ? ["/d", "/s", "/c", "npm", ...args] : args
  return await execFileAsync(command, commandArgs, {
    cwd: process.cwd(),
    maxBuffer: commandMaxBuffer,
    windowsHide: true,
    ...options,
  })
}

async function readPackFiles() {
  const { stdout } = await runNpm(["pack", "--dry-run", "--json"])
  const pack = JSON.parse(stdout)
  return pack[0].files.map((entry) => entry.path)
}

async function createPackTarball() {
  const { stdout } = await runNpm(["pack", "--json"])
  const pack = JSON.parse(stdout)
  return join(process.cwd(), pack[0].filename)
}

test("codex package pack list contains codex runtime and sync script", async () => {
  const files = await readPackFiles()
  assert.equal(files.some((filePath) => filePath === "dist/plugin.js"), true)
  assert.equal(files.some((filePath) => filePath.includes("dist/codex-status-command")), true)
  assert.equal(files.some((filePath) => filePath.includes("dist/upstream/codex-plugin.snapshot")), true)
  assert.equal(files.includes("scripts/sync-codex-upstream.mjs"), true)
})

test("codex package pack list excludes copilot, wechat, wait, and notify runtime", async () => {
  const files = await readPackFiles()
  assert.equal(files.some((filePath) => forbiddenPackageTerms.some((pattern) => pattern.test(filePath))), false)
})

test("codex package installs from tarball and exposes only codex export", async () => {
  let tarballPath
  let tempDir

  try {
    tarballPath = await createPackTarball()
    tempDir = await mkdtemp(join(tmpdir(), `codex-package-smoke-${randomUUID()}-`))
    await runNpm(["install", tarballPath], { cwd: tempDir })

    const smokePath = join(tempDir, "smoke.mjs")
    await writeFile(
      smokePath,
      `import * as pkg from "opencode-openai-account-switcher"
if (typeof pkg.OpenAICodexAccountSwitcher !== "function") throw new Error("missing codex export")
if ("CopilotAccountSwitcher" in pkg) throw new Error("unexpected copilot export")
`,
      "utf8",
    )
    await execFileAsync(process.execPath, [smokePath], { cwd: tempDir, maxBuffer: commandMaxBuffer, windowsHide: true })
  } finally {
    await Promise.all([
      tarballPath ? rm(tarballPath, { force: true }) : Promise.resolve(),
      tempDir ? rm(tempDir, { force: true, recursive: true }) : Promise.resolve(),
    ])
  }
})
