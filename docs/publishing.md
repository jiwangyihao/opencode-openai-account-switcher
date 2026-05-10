# 发布流程

`opencode-openai-account-switcher` 的发布必须把 fresh 验证、npm 首发、Trusted Publisher、GitHub Release 和远端状态确认视为同一条链路。

## Fresh 验证

```powershell
npm run build
npm run typecheck
npm test
npm pack --dry-run --json
```

发布前不得复用旧测试输出。`npm pack --dry-run --json` 必须确认包内包含 Codex runtime、upstream snapshot 与 `scripts/sync-codex-upstream.mjs`，且不包含 Copilot、WeChat、Loop Safety、wait 或 notify 产物。

## npm 首发

```powershell
npm whoami
npm view opencode-openai-account-switcher@0.1.0 version --json
npm publish --access public
npm view opencode-openai-account-switcher@0.1.0 version --json
```

首发前 `npm view` 应返回 404；首发后应返回 `"0.1.0"`。如果版本已经存在，停止并重新确认版本策略。

## npm Trusted Publisher 设置与验证

```powershell
npm exec --package npm@11 -- npm trust github opencode-openai-account-switcher --file release.yml --repo jiwangyihao/opencode-openai-account-switcher --yes
npm exec --package npm@11 -- npm trust list opencode-openai-account-switcher --json
```

预期 Trusted Publisher 指向 `jiwangyihao/opencode-openai-account-switcher` 和 `.github/workflows/release.yml`。如果 CLI 要求 2FA，用交互式终端完成同一条命令，不要跳过。

## GitHub Release 创建与验证

```powershell
gh release create v0.1.0 --repo jiwangyihao/opencode-openai-account-switcher --target master --title "v0.1.0" --notes-file docs/release-notes-v0.1.0.md
gh release view v0.1.0 --repo jiwangyihao/opencode-openai-account-switcher --json tagName,publishedAt,isDraft,isPrerelease,body
```

Release 正文必须来自 `docs/release-notes-template.md`，并包含一句价值导语、`## 适合谁升级`、`## 你会看到的变化`、`## 升级方式`。升级命令必须是 `opencode plugin opencode-openai-account-switcher@0.1.0 --force -g`。

## 部分失败恢复

- 如果 `npm publish` 成功但 GitHub Release 失败，保留 npm 远端状态，修复 `gh release create` 后补齐 Release。
- 如果 GitHub Release 已创建但 workflow 失败，先查看失败 run，修复后重新发布后续版本或按 GitHub Actions 支持方式 rerun；不得把 release 视为完成。
- 如果 Trusted Publisher 配置失败，记录 CLI 输出并在 npmjs.com 或 CLI 重新确认；不得假设后续版本已经具备 OIDC 发布能力。
