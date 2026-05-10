import type { buildPluginHooks as buildPluginHooksFn } from "../plugin-hooks.js"

export type ProviderCapability = "auth" | "chat-headers" | "network-retry" | "slash-commands"

export type ProviderDescriptor = {
  key: string
  providerIDs: string[]
  storeNamespace: string
  commands: string[]
  menuEntries: string[]
  capabilities: ProviderCapability[]
}

type BuildPluginHooks = typeof buildPluginHooksFn

export type AssembledProviderDescriptor = {
  key: string
  auth: {
    provider: string
  }
  buildPluginHooks: BuildPluginHooks
  enabledByDefault: boolean
}

export const CODEX_PROVIDER_DESCRIPTOR: ProviderDescriptor = {
  key: "codex",
  providerIDs: ["openai"],
  storeNamespace: "codex",
  commands: ["codex-status"],
  menuEntries: ["switch-account", "add-account", "refresh-snapshot"],
  capabilities: ["auth", "chat-headers", "network-retry", "slash-commands"],
}

export function createCodexProviderDescriptor(input: { buildPluginHooks: BuildPluginHooks }): AssembledProviderDescriptor {
  return {
    key: "codex",
    auth: { provider: "openai" },
    buildPluginHooks: input.buildPluginHooks,
    enabledByDefault: true,
  }
}
