import type { Hooks } from "@opencode-ai/plugin"
import { createCodexRetryingFetch, type FetchLike } from "./codex-network-retry.js"
import { handleCodexStatusCommand } from "./codex-status-command.js"
import {
  readCommonSettingsStore,
  readCommonSettingsStoreSync,
  type CommonSettingsStore,
} from "./common-settings-store.js"
import {
  loadOfficialCodexChatHeaders,
  loadOfficialCodexConfig,
  type CodexAuthState,
  type CodexProviderConfig,
  type OfficialCodexChatHeadersHook,
  type OfficialCodexConfig,
} from "./upstream/codex-loader-adapter.js"

type PluginHooks = Hooks

type AuthHook = NonNullable<PluginHooks["auth"]>
type AuthLoader = NonNullable<AuthHook["loader"]>
type CommandConfig = NonNullable<Parameters<NonNullable<PluginHooks["config"]>>[0]["command"]>
type ChatHeadersHook = NonNullable<PluginHooks["chat.headers"]>
type CommandBeforeHook = NonNullable<PluginHooks["command.execute.before"]>
type CodexStatusCommandHandler = typeof handleCodexStatusCommand

type CodexClient = {
  auth?: {
    set?: (value: unknown) => Promise<unknown>
  }
}

type LoadOfficialConfig = (input: {
  getAuth: () => Promise<CodexAuthState | undefined>
  provider?: CodexProviderConfig
  baseFetch?: typeof fetch
  version?: string
  client?: CodexClient
}) => Promise<OfficialCodexConfig | undefined>

type LoadOfficialChatHeaders = (input: {
  client?: object
  directory?: string
  baseFetch?: typeof fetch
  version?: string
}) => Promise<OfficialCodexChatHeadersHook>

type CreateRetryFetch = (fetch: FetchLike) => FetchLike

type HookStore = CommonSettingsStore & {
  accounts?: Record<string, unknown>
}

export type BuildPluginHooksInput = {
  auth: AuthHook
  loadStore?: () => Promise<HookStore | undefined>
  loadStoreSync?: () => HookStore | undefined
  loadCommonSettings?: () => Promise<CommonSettingsStore | undefined>
  loadCommonSettingsSync?: () => CommonSettingsStore | undefined
  loadOfficialConfig?: LoadOfficialConfig
  loadOfficialChatHeaders?: LoadOfficialChatHeaders
  createRetryFetch?: CreateRetryFetch
  client?: object
  directory?: string
  baseFetch?: typeof fetch
  version?: string
  handleCodexStatusCommandImpl?: CodexStatusCommandHandler
  authLoaderMode?: "codex" | "none"
  enableModelRouting?: boolean
}

function areExperimentalSlashCommandsEnabled(store: HookStore | CommonSettingsStore | undefined) {
  if (store?.experimentalSlashCommandsEnabled === false) return false
  if (store?.experimentalStatusSlashCommandEnabled === false) return false
  return true
}

function isNetworkRetryEnabled(store: HookStore | CommonSettingsStore | undefined) {
  return store?.networkRetryEnabled === true
}

function mergeStoreWithCommonSettings(
  store: HookStore | undefined,
  common: CommonSettingsStore | undefined,
): HookStore | undefined {
  if (!store && !common) return undefined
  return {
    ...(store ?? {}),
    ...(common?.networkRetryEnabled === true || common?.networkRetryEnabled === false
      ? { networkRetryEnabled: common.networkRetryEnabled }
      : {}),
    ...(common?.experimentalSlashCommandsEnabled === true || common?.experimentalSlashCommandsEnabled === false
      ? { experimentalSlashCommandsEnabled: common.experimentalSlashCommandsEnabled }
      : {}),
    ...(common?.experimentalStatusSlashCommandEnabled === true || common?.experimentalStatusSlashCommandEnabled === false
      ? { experimentalStatusSlashCommandEnabled: common.experimentalStatusSlashCommandEnabled }
      : {}),
  }
}

function ensureCommandConfig(config: Parameters<NonNullable<PluginHooks["config"]>>[0]): CommandConfig {
  if (!config.command) config.command = {}
  return config.command
}

export function buildPluginHooks(input: BuildPluginHooksInput): PluginHooks {
  const authProvider = input.auth.provider ?? "openai"
  const authLoaderMode = input.authLoaderMode ?? "codex"
  const loadStore = input.loadStore
  const loadStoreSync = input.loadStoreSync
  const loadCommonSettings = input.loadCommonSettings ?? (loadStore ? undefined : readCommonSettingsStore)
  const loadCommonSettingsSync = input.loadCommonSettingsSync ?? (loadStoreSync ? undefined : readCommonSettingsStoreSync)
  const loadOfficialConfig = input.loadOfficialConfig ?? loadOfficialCodexConfig
  const loadOfficialChatHeaders = input.loadOfficialChatHeaders ?? loadOfficialCodexChatHeaders
  const createRetryFetch = input.createRetryFetch ?? createCodexRetryingFetch
  const handleCodexStatusCommandImpl = input.handleCodexStatusCommandImpl ?? handleCodexStatusCommand
  const client = input.client as CodexClient | undefined

  const loadMergedStore = async () => {
    const [store, common] = await Promise.all([
      loadStore?.().catch(() => undefined) ?? Promise.resolve(undefined),
      loadCommonSettings?.().catch(() => undefined) ?? Promise.resolve(undefined),
    ])
    return mergeStoreWithCommonSettings(store, common)
  }

  const loadMergedStoreSync = () => {
    const store = loadStoreSync?.()
    const common = loadCommonSettingsSync?.()
    return mergeStoreWithCommonSettings(store, common)
  }

  const authLoader: AuthLoader | undefined = authLoaderMode === "codex"
    ? async (getAuth, provider) => {
        const config = await loadOfficialConfig({
          getAuth: getAuth as () => Promise<CodexAuthState | undefined>,
          provider: provider as CodexProviderConfig,
          baseFetch: input.baseFetch,
          version: input.version,
          client,
        }).catch(() => undefined)
        if (!config || typeof config.fetch !== "function") return {}

        const store = await loadMergedStore()
        if (isNetworkRetryEnabled(store)) {
          return {
            ...config,
            fetch: createRetryFetch(config.fetch),
          }
        }

        return config as Record<string, unknown>
      }
    : undefined

  const officialChatHeaders = authLoaderMode === "codex"
    ? loadOfficialChatHeaders({
        client: input.client,
        directory: input.directory,
        baseFetch: input.baseFetch,
        version: input.version,
      })
    : Promise.resolve<OfficialCodexChatHeadersHook>(async () => {})

  const chatHeaders: ChatHeadersHook = async (hookInput, output) => {
    if (hookInput.model.providerID !== authProvider) return
    await (await officialChatHeaders)(hookInput, output)
  }

  const configHook: NonNullable<PluginHooks["config"]> = async (config) => {
    const commands = ensureCommandConfig(config)
    const store = loadMergedStoreSync()
    if (!areExperimentalSlashCommandsEnabled(store)) return

    commands["codex-status"] = {
      template: "Show the current Codex status and usage snapshot via the experimental status path.",
      description: "Experimental Codex status command",
    }
  }

  const commandBefore: CommandBeforeHook = async (hookInput) => {
    if (hookInput.command !== "codex-status") return
    const store = await loadMergedStore()
    if (!areExperimentalSlashCommandsEnabled(store)) return
    await handleCodexStatusCommandImpl({ client })
  }

  return {
    auth: {
      ...input.auth,
      provider: authProvider,
      methods: input.auth.methods,
      loader: authLoader,
    },
    config: configHook,
    "command.execute.before": commandBefore,
    "chat.headers": chatHeaders,
  }
}


