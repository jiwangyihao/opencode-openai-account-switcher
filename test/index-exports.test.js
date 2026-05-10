import test from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

test("codex package source exports only OpenAICodexAccountSwitcher", async () => {
  const source = await readFile(new URL("../src/index.ts", import.meta.url), "utf8")
  assert.match(source, /OpenAICodexAccountSwitcher/)
  assert.doesNotMatch(source, /CopilotAccountSwitcher/)
})

test("codex package dist exports OpenAICodexAccountSwitcher", async () => {
  const indexExports = await import("../dist/index.js")
  const pluginExports = await import("../dist/plugin.js")
  const dts = await readFile(new URL("../dist/index.d.ts", import.meta.url), "utf8")
  assert.equal(typeof indexExports.OpenAICodexAccountSwitcher, "function")
  assert.equal(indexExports.OpenAICodexAccountSwitcher, pluginExports.OpenAICodexAccountSwitcher)
  assert.equal("CopilotAccountSwitcher" in indexExports, false)
  assert.match(dts, /OpenAICodexAccountSwitcher/)
  assert.doesNotMatch(dts, /CopilotAccountSwitcher/)
})