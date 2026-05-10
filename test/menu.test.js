import test from "node:test"
import assert from "node:assert/strict"

import { buildMenuItems, getMenuCopy } from "../dist/ui/menu.js"

test("codex menu copy and items omit WeChat actions", () => {
  const enCopy = getMenuCopy("en", "codex")
  const zhCopy = getMenuCopy("zh", "codex")
  const items = buildMenuItems({
    provider: "codex",
    accounts: [],
    refresh: { enabled: false, minutes: 15 },
    experimentalSlashCommandsEnabled: true,
    networkRetryEnabled: false,
    language: "en",
  })
  const visibleText = [
    ...Object.values(enCopy),
    ...Object.values(zhCopy),
    ...items.map((item) => item.label),
    ...items.map((item) => item.value.type),
  ].join("\n")

  assert.doesNotMatch(visibleText, /wechat|WeChat|微信/i)
  assert.equal(items.some((item) => item.value.type.startsWith("wechat")), false)
})