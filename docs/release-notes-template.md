一句话说明这版最直接的升级价值。

## 适合谁升级
- 如果你需要在 OpenCode 中管理多个 OpenAI / Codex 账号。
- 如果你希望 Codex 账号切换从 Copilot 插件中独立安装和升级。

## 你会看到的变化
- OpenAI / Codex 账号切换由独立插件 `opencode-openai-account-switcher` 提供。
- 插件继续导出 `OpenAICodexAccountSwitcher`，并只管理 OpenCode 的 `openai` provider。
- Codex 账号存储、状态查询、retry、upstream snapshot 和同步脚本都随独立包发布。

## 升级方式
- `opencode plugin opencode-openai-account-switcher@0.1.0 --force -g`

说明：
- `## 适合谁升级` 必写，控制在 1-2 条。
- `## 你会看到的变化` 必写，控制在 2-5 条。
- `## 升级方式` 必写，且必须给出带明确版本号的命令，不能只写 `latest` 或裸包名。
- 默认升级命令应写成带 `-g/--global` 的全局安装/升级路径；如果某次正文故意只针对当前项目 `.opencode`，必须额外把“不带 `-g` 只影响项目局部配置”的语义写清楚。
- 只有确有实验性能力时才保留 `## 实验性功能`。
- 只有确实影响升级判断时才保留 `## 注意事项`。
