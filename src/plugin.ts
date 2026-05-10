import type { AuthOAuthResult, Plugin } from "@opencode-ai/plugin"
import {
  runProviderMenu,
  type MenuAction as RuntimeMenuAction,
} from "./menu-runtime.js"
import { buildPluginHooks } from "./plugin-hooks.js"
import { readCommonSettingsStore, readCommonSettingsStoreSync, writeCommonSettingsStore, type CommonSettingsStore } from "./common-settings-store.js"
import { createCodexMenuAdapter } from "./providers/codex-menu-adapter.js"
import { createProviderRegistry } from "./providers/registry.js"
import { loadOfficialCodexAuthMethods } from "./upstream/codex-loader-adapter.js"
import { isTTY } from "./ui/ansi.js"
import { showMenu, type AccountInfo, type MenuAction as UiMenuAction } from "./ui/menu.js"

function now() {
  return Date.now()
}

type OpenAIAuthSetInput = {
  path: { id: string }
  body: {
    type: "oauth"
    refresh?: string
    access?: string
    expires?: number
    accountId?: string
  }
}

type OpenAIAuthClient = {
  auth: {
    set: (input: OpenAIAuthSetInput) => Promise<unknown>
  }
}

function toSharedRuntimeAction(action: UiMenuAction): RuntimeMenuAction | undefined {
  if (action.type === "cancel") return { type: "cancel" }
  if (action.type === "add") return { type: "add" }
  if (action.type === "remove-all") return { type: "remove-all" }
  if (action.type === "switch") return { type: "switch", account: action.account }
  if (action.type === "remove") return { type: "remove", account: action.account }
  if (action.type === "toggle-experimental-slash-commands") return { type: "provider", name: "toggle-experimental-slash-commands" }
  if (action.type === "toggle-network-retry") return { type: "provider", name: "toggle-network-retry" }
  return undefined
}

export const OpenAICodexAccountSwitcher: Plugin = async (input) => {
  const client = input.client
  const directory = input.directory
  const codexClient: OpenAIAuthClient = {
    auth: {
      set: async (options) => client.auth.set({
        path: { id: "openai" },
        body: {
          type: "oauth",
          refresh: options.body.refresh ?? options.body.access ?? "",
          access: options.body.access ?? options.body.refresh ?? "",
          expires: options.body.expires ?? 0,
          ...(options.body.accountId ? { accountId: options.body.accountId } : {}),
        },
      } as Parameters<typeof client.auth.set>[0]),
    },
  }

  async function runCodexMenu() {
    if (!isTTY()) {
      console.log("Interactive menu requires a TTY terminal")
      return
    }

    const adapter = createCodexMenuAdapter({
      client: codexClient,
      loadOfficialCodexAuthMethods: () => loadOfficialCodexAuthMethods({
        client: {
          auth: {
            set: async (value) => client.auth.set(value as Parameters<typeof client.auth.set>[0]),
          },
        },
      }),
      readCommonSettings: readCommonSettingsStore,
      writeCommonSettings: async (settings) => {
        await writeCommonSettingsStore(settings)
      },
    })

    const toRuntimeAction = async (accounts: AccountInfo[], store: Awaited<ReturnType<typeof adapter.loadStore>>): Promise<RuntimeMenuAction> => {
      const common: CommonSettingsStore | undefined = await readCommonSettingsStore().catch(() => undefined)
      const action = await showMenu(accounts, {
        provider: "codex",
        refresh: { enabled: store.autoRefresh === true, minutes: store.refreshMinutes ?? 15 },
        experimentalSlashCommandsEnabled: common?.experimentalSlashCommandsEnabled,
        networkRetryEnabled: common?.networkRetryEnabled === true,
      })

      const shared = toSharedRuntimeAction(action)
      if (shared) return shared
      if (action.type === "quota") return { type: "provider", name: "refresh-snapshot" }
      if (action.type === "toggle-refresh") return { type: "provider", name: "toggle-refresh" }
      if (action.type === "set-interval") return { type: "provider", name: "set-interval" }
      return { type: "cancel" }
    }

    return runProviderMenu({
      adapter,
      showMenu: toRuntimeAction,
      now,
    })
  }

  const methods = [
    {
      type: "oauth" as const,
      label: "Manage OpenAI Codex accounts",
      async authorize(): Promise<AuthOAuthResult> {
        const entry = await runCodexMenu()
        return {
          url: "",
          instructions: "",
          method: "auto" as const,
          async callback() {
            if (!entry) return { type: "failed" as const }
            return {
              type: "success" as const,
              provider: "openai",
              refresh: entry.refresh ?? "",
              access: entry.access ?? entry.refresh ?? "",
              expires: entry.expires ?? 0,
              ...(entry.accountId ? { accountId: entry.accountId } : {}),
            }
          },
        }
      },
    },
  ]

  const registry = createProviderRegistry({ buildPluginHooks })

  return registry.codex.descriptor.buildPluginHooks({
    auth: {
      provider: "openai",
      methods,
    },
    client,
    directory,
    loadCommonSettings: readCommonSettingsStore,
    loadCommonSettingsSync: readCommonSettingsStoreSync,
  })
}
