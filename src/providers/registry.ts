import { createCodexRetryingFetch } from "../codex-network-retry.js"
import type { buildPluginHooks as buildPluginHooksFn } from "../plugin-hooks.js"
import {
  loadOfficialCodexChatHeaders,
  loadOfficialCodexConfig,
  type CodexAuthState,
  type CodexProviderConfig,
} from "../upstream/codex-loader-adapter.js"
import {
  CODEX_PROVIDER_DESCRIPTOR,
  createCodexProviderDescriptor,
  type ProviderDescriptor,
} from "./descriptor.js"

const PROVIDER_DESCRIPTORS: ProviderDescriptor[] = [CODEX_PROVIDER_DESCRIPTOR]

type BuildPluginHooks = typeof buildPluginHooksFn
type BuildPluginHooksInput = Parameters<BuildPluginHooks>[0]

type CodexClient = {
  auth?: {
    set?: (value: unknown) => Promise<unknown>
  }
}

function hasCapability(descriptor: ProviderDescriptor, capability: ProviderDescriptor["capabilities"][number]) {
  return descriptor.capabilities.includes(capability)
}

export function listProviderDescriptors(): ProviderDescriptor[] {
  return [...PROVIDER_DESCRIPTORS]
}

export function getProviderDescriptorByKey(key: string): ProviderDescriptor | undefined {
  return PROVIDER_DESCRIPTORS.find((descriptor) => descriptor.key === key)
}

export function getProviderDescriptorByProviderID(providerID: string): ProviderDescriptor | undefined {
  return PROVIDER_DESCRIPTORS.find((descriptor) => descriptor.providerIDs.includes(providerID))
}

export function isProviderIDSupportedByAnyDescriptor(providerID: string): boolean {
  return getProviderDescriptorByProviderID(providerID) !== undefined
}

export function createProviderRegistry(input: {
  buildPluginHooks: BuildPluginHooks
}) {
  const buildCodexPluginHooks: BuildPluginHooks = (hookInput) => {
    const loadOfficialConfig: BuildPluginHooksInput["loadOfficialConfig"] | undefined = hasCapability(CODEX_PROVIDER_DESCRIPTOR, "auth")
      ? (args) => loadOfficialCodexConfig({
          getAuth: args.getAuth as () => Promise<CodexAuthState | undefined>,
          provider: args.provider as CodexProviderConfig | undefined,
          baseFetch: args.baseFetch,
          version: args.version,
          client: hookInput.client as CodexClient | undefined,
        })
      : undefined

    return input.buildPluginHooks({
      ...hookInput,
      authLoaderMode: hasCapability(CODEX_PROVIDER_DESCRIPTOR, "auth") ? "codex" : "none",
      enableModelRouting: false,
      loadOfficialConfig,
      loadOfficialChatHeaders: hasCapability(CODEX_PROVIDER_DESCRIPTOR, "chat-headers")
        ? loadOfficialCodexChatHeaders
        : undefined,
      createRetryFetch: hasCapability(CODEX_PROVIDER_DESCRIPTOR, "network-retry")
        ? createCodexRetryingFetch
        : undefined,
    })
  }

  return {
    codex: {
      descriptor: createCodexProviderDescriptor({ buildPluginHooks: buildCodexPluginHooks }),
    },
  }
}
