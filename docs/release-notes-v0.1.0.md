OpenAI / Codex 账号切换现在可以脱离 Copilot 插件独立安装、验证和升级。

## 适合谁升级
- 如果你在 OpenCode 中使用 `openai` provider，并需要切换多个 Codex 账号。
- 如果你只需要 Codex 账号管理，不想安装 Copilot 账号切换插件。

## 你会看到的变化
- 新增独立插件 `opencode-openai-account-switcher@0.1.0`，public entry 导出 `OpenAICodexAccountSwitcher`。
- 插件保留 Codex 账号导入、切换、删除、状态查询、network retry 与 upstream snapshot 同步能力。
- 插件不包含 GitHub Copilot routing、header rewrite、模型账号映射、WeChat actions、Loop Safety、wait 或 notify 能力。

## 升级方式
- `opencode plugin opencode-openai-account-switcher@0.1.0 --force -g`
