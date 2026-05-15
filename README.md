# opencode-openai-account-switcher

[![npm version](https://img.shields.io/npm/v/opencode-openai-account-switcher.svg)](https://www.npmjs.com/package/opencode-openai-account-switcher)
[![npm downloads](https://img.shields.io/npm/dw/opencode-openai-account-switcher.svg)](https://www.npmjs.com/package/opencode-openai-account-switcher)
[![License: MPL-2.0](https://img.shields.io/badge/License-MPL--2.0-brightgreen.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/jiwangyihao/opencode-openai-account-switcher?style=social)](https://github.com/jiwangyihao/opencode-openai-account-switcher/stargazers)

套件导航 / Suite: [OpenCode J Super Suite](https://github.com/jiwangyihao/opencode-j-super-suite)

> **Initial in v0.1.0 | v0.1.0 初始版本**
>
> - Adds a standalone OpenAI / Codex account switcher for OpenCode | 新增独立 OpenAI / Codex 账号切换插件
> - Manages only the `openai` provider and Codex account storage | 只管理 `openai` provider 与 Codex 账号存储
> - Includes Codex status, retry, slash command, and upstream snapshot support | 包含 Codex 状态、重试、Slash 命令与 upstream snapshot 支持

[中文](#中文) | [English](#english)

---

<a name="中文"></a>

## 中文

`opencode-openai-account-switcher` 是面向 **OpenCode** 的 OpenAI / Codex 账号切换插件。它只接管 `openai` provider，把 Codex 账号导入、切换、状态查询和请求增强从 Copilot 插件中拆出来独立维护。

它适合只使用 OpenAI / Codex provider，或希望把 Copilot、OpenAI / Codex、Loop Safety、远程值守能力拆成独立插件按需组合的用户。

## 功能一览

- **Codex 多账号管理** — 添加、切换、删除和清空多个 OpenAI / Codex 账号。
- **Auth 导入** — 从 OpenCode `auth.json` 导入 `openai` OAuth 信息。
- **Codex 状态查询** — 刷新 Codex quota / plan snapshot，并提供 `/codex-status` 实验性状态入口。
- **Codex Network Retry** — 复用 OpenAI / Codex 请求链路中的可重试失败归一化能力。
- **实验性 Slash 命令** — 可通过菜单控制 Codex 相关实验命令是否注入。
- **Upstream snapshot** — 提供 Codex upstream snapshot 同步和校验脚本，便于发现官方实现漂移。

---

## 安装

<details open>
<summary><b>面向人类用户</b></summary>

**选项 A：让 LLM 帮你安装**

把下面这段话丢给任意 LLM（OpenCode / Claude Code / Cursor 等）：

```text
请先查看 opencode-openai-account-switcher 最新 GitHub Release 正文里的“升级方式”，然后严格执行其中带明确版本号的安装/升级命令。默认应使用带 `-g/--global` 的全局命令来更新你平时实际在用的 OpenCode 实例；只有你明确想改当前项目目录下的 `.opencode` 时，才省略 `-g`。不要手动编辑 OpenCode 配置，也不要使用裸包名或 latest。参考说明：https://github.com/jiwangyihao/opencode-openai-account-switcher/releases/latest
```

**选项 B：手动安装**

1. **先查看最新 GitHub Release** 的 `## 升级方式` 小节。

2. **执行其中带明确版本号的全局命令**。例如当前版本是：

   ```bash
   opencode plugin opencode-openai-account-switcher@0.1.0 --force -g
   ```

3. **如果你是刻意只想改当前项目目录下的 `.opencode`**，才使用不带 `-g` 的局部命令；否则默认不要省略 `-g`。

4. **如果升级后看起来仍然没有变化**，先清理 OpenCode 插件缓存，再重新执行同一条带版本号命令。

   ```bash
   rm -rf ~/.cache/opencode/packages/opencode-openai-account-switcher@*
   ```

5. **如果 OpenCode 已在运行，重启后再验证**。

</details>

<details>
<summary><b>面向 LLM 智能体</b></summary>

### 步骤指引

1. 读取本仓库最新 GitHub Release 正文，提取 `## 升级方式` 中带明确版本号的命令。

2. 直接执行该命令。默认使用带 `-g/--global` 的全局命令；只有用户明确要改当前项目目录下的 `.opencode` 时，才省略 `-g`。例如当前版本：

   ```bash
   opencode plugin opencode-openai-account-switcher@0.1.0 --force -g
   ```

3. 不要手动编辑 OpenCode 配置，也不要使用裸包名或 `latest`。

4. 如果执行后版本看起来仍然没更新，先清理 OpenCode 插件缓存，再重新执行同一条带版本号命令：

   ```bash
   rm -rf ~/.cache/opencode/packages/opencode-openai-account-switcher@*
   ```

5. 如果 OpenCode 已在运行，重启后再验证。

### 验证

运行 OpenAI provider 认证入口，应看到账号管理菜单：

```bash
opencode auth login --provider openai
```

</details>

---

## 使用方式

默认入口导出 OpenCode 插件函数：

```typescript
import { OpenAICodexAccountSwitcher } from "opencode-openai-account-switcher"

export default OpenAICodexAccountSwitcher
```

在 OpenAI / Codex 认证流程中运行：

```bash
opencode auth login --provider openai
```

会出现交互式菜单（方向键 + 回车），用于添加账号、从 `auth.json` 导入、刷新状态、切换账号、删除账号和配置 Codex 相关实验开关。

## 存储与命令

账号信息保存于：

```text
~/.config/opencode/account-switcher/codex-accounts.json
```

历史兼容读取路径：

```text
~/.config/opencode/codex-store.json
```

Codex 状态入口：

```text
/codex-status
```

## Upstream Sync

仓库中提交了一份 upstream 快照 `src/upstream/codex-plugin.snapshot.ts`，并提供同步/校验脚本 `scripts/sync-codex-upstream.mjs`。

常用命令：

```bash
npm run sync:codex-snapshot -- --source <file-or-url> --upstream-commit <sha> --sync-date <YYYY-MM-DD>
npm run check:codex-sync -- --source <file-or-url> --upstream-commit <sha> --sync-date <YYYY-MM-DD>
```

## 适合谁使用

- 只使用 OpenAI / Codex provider，并希望在多个 Codex 账号之间切换的用户。
- 需要单独查看 Codex quota / plan snapshot，而不想安装 Copilot 账号插件的用户。
- 正在按 OpenCode J Super Suite 拆分插件能力，希望让 OpenAI / Codex 能力独立升级的用户。

## 本地开发

```bash
npm install
npm test
npm run build
```

发布资料见 `docs/publishing.md`、`docs/release-notes-template.md` 和 `docs/release-notes-v0.1.0.md`。

---

<a name="english"></a>

## English

`opencode-openai-account-switcher` is an OpenAI / Codex account switcher plugin for **OpenCode**. It only manages the `openai` provider and keeps Codex account import, switching, status checks, and request enhancements separate from the Copilot plugin.

Use it when you only need OpenAI / Codex provider management, or when you want Copilot, OpenAI / Codex, Loop Safety, and remote on-call features to stay independently installable.

## What You Get

- **Codex multi-account support** — add, switch, delete, and clear OpenAI / Codex accounts.
- **Auth import** — import `openai` OAuth information from OpenCode `auth.json`.
- **Codex status checks** — refresh Codex quota / plan snapshots and expose the experimental `/codex-status` entry.
- **Codex Network Retry** — normalize retryable OpenAI / Codex request failures into the OpenCode retry path.
- **Experimental slash commands** — control Codex experimental command injection from the menu.
- **Upstream snapshot** — sync and check the committed Codex upstream snapshot to catch official implementation drift.

---

## Installation

<details open>
<summary><b>For Humans</b></summary>

**Option A: Let an LLM do it**

Paste this into any LLM agent (OpenCode, Claude Code, Cursor, etc.):

```text
First read the latest GitHub Release for opencode-openai-account-switcher and execute the exact versioned install/upgrade command from its "Upgrade / 升级方式" section. By default, use the global command with `-g/--global` so you update the OpenCode instances you actually run; omit `-g` only if you intentionally want to change the current project's `.opencode`. Do not manually edit the OpenCode config, and do not use a bare package name or latest. Reference: https://github.com/jiwangyihao/opencode-openai-account-switcher/releases/latest
```

**Option B: Manual setup**

1. **Read the latest GitHub Release** and look for the `## Upgrade / 升级方式` section.

2. **Run the exact versioned global command** from that section. For the current version:

   ```bash
   opencode plugin opencode-openai-account-switcher@0.1.0 --force -g
   ```

3. **Only omit `-g` if you intentionally want to update the current project's `.opencode` instead of the global OpenCode config.**

4. **If an upgrade still looks stale**, clear the OpenCode plugin cache and rerun the same versioned command:

   ```bash
   rm -rf ~/.cache/opencode/packages/opencode-openai-account-switcher@*
   ```

5. **If OpenCode is already running, restart it before verification**.

</details>

<details>
<summary><b>For LLM Agents</b></summary>

### Step-by-Step Instructions

1. Read the latest GitHub Release body for this repository and extract the exact versioned command from `## Upgrade / 升级方式`.

2. Execute that command directly. By default, use the global command with `-g/--global`; only omit `-g` if you intentionally want to update the current project's `.opencode`. For the current version:

   ```bash
   opencode plugin opencode-openai-account-switcher@0.1.0 --force -g
   ```

3. Do not install or upgrade this plugin by hand-editing OpenCode config, and do not use a bare package name or `latest`.

4. If the installed version still does not change, clear the OpenCode plugin cache and rerun the same versioned command:

   ```bash
   rm -rf ~/.cache/opencode/packages/opencode-openai-account-switcher@*
   ```

5. If OpenCode is already running, restart before feature verification.

### Verification

Run the OpenAI provider auth flow and confirm the account management menu appears:

```bash
opencode auth login --provider openai
```

</details>

---

## Usage

The named export is the OpenCode plugin function:

```typescript
import { OpenAICodexAccountSwitcher } from "opencode-openai-account-switcher"

export default OpenAICodexAccountSwitcher
```

Run the OpenAI / Codex auth flow:

```bash
opencode auth login --provider openai
```

The interactive menu lets you add accounts, import from `auth.json`, refresh status, switch accounts, delete accounts, and configure Codex experimental switches.

## Storage and Commands

Accounts are stored in:

```text
~/.config/opencode/account-switcher/codex-accounts.json
```

Legacy read-compatible path:

```text
~/.config/opencode/codex-store.json
```

Codex status entry:

```text
/codex-status
```

## Upstream Sync

The repository includes a committed upstream snapshot at `src/upstream/codex-plugin.snapshot.ts` plus a sync/check script at `scripts/sync-codex-upstream.mjs`.

Useful commands:

```bash
npm run sync:codex-snapshot -- --source <file-or-url> --upstream-commit <sha> --sync-date <YYYY-MM-DD>
npm run check:codex-sync -- --source <file-or-url> --upstream-commit <sha> --sync-date <YYYY-MM-DD>
```

## Who Should Use This

- Users who only use the OpenAI / Codex provider and need to switch between multiple Codex accounts.
- Users who need Codex quota / plan snapshots without installing the Copilot account plugin.
- Users splitting OpenCode J Super Suite capabilities into independently upgradeable plugins.

## Local Development

```bash
npm install
npm test
npm run build
```

Release material lives in `docs/publishing.md`, `docs/release-notes-template.md`, and `docs/release-notes-v0.1.0.md`.

---

## License

MPL-2.0 License. See [LICENSE](LICENSE) for details.
