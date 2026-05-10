import path from "node:path"
import { promises as fs } from "node:fs"
import { readFileSync } from "node:fs"

import { commonSettingsPath as defaultCommonSettingsPath } from "./store-paths.js"

export type CommonSettingsStore = {
  networkRetryEnabled?: boolean
  experimentalSlashCommandsEnabled?: boolean
  experimentalStatusSlashCommandEnabled?: boolean
}

export function normalizeCommonSettingsStore(input: CommonSettingsStore | undefined): CommonSettingsStore {
  const source = input ?? {}
  const legacySlashCommandsEnabled = source.experimentalStatusSlashCommandEnabled
  return {
    networkRetryEnabled: source.networkRetryEnabled === true,
    experimentalSlashCommandsEnabled:
      source.experimentalSlashCommandsEnabled === true || source.experimentalSlashCommandsEnabled === false
        ? source.experimentalSlashCommandsEnabled
        : legacySlashCommandsEnabled !== false,
    ...(source.experimentalStatusSlashCommandEnabled === true || source.experimentalStatusSlashCommandEnabled === false
      ? { experimentalStatusSlashCommandEnabled: source.experimentalStatusSlashCommandEnabled }
      : {}),
  }
}

function parsePartialCommonSettingsStore(raw: string): CommonSettingsStore {
  const parsed = raw ? (JSON.parse(raw) as CommonSettingsStore) : {}
  const partial: CommonSettingsStore = {}

  if (parsed.networkRetryEnabled === true || parsed.networkRetryEnabled === false) {
    partial.networkRetryEnabled = parsed.networkRetryEnabled
  }
  if (parsed.experimentalSlashCommandsEnabled === true || parsed.experimentalSlashCommandsEnabled === false) {
    partial.experimentalSlashCommandsEnabled = parsed.experimentalSlashCommandsEnabled
  }
  if (parsed.experimentalStatusSlashCommandEnabled === true || parsed.experimentalStatusSlashCommandEnabled === false) {
    partial.experimentalStatusSlashCommandEnabled = parsed.experimentalStatusSlashCommandEnabled
  }

  return partial
}

export function parseCommonSettingsStore(raw: string): CommonSettingsStore {
  return normalizeCommonSettingsStore(parsePartialCommonSettingsStore(raw))
}

export function commonSettingsPath() {
  return defaultCommonSettingsPath()
}

export async function readCommonSettingsStore(options?: {
  filePath?: string
}): Promise<CommonSettingsStore> {
  const file = options?.filePath ?? commonSettingsPath()
  const raw = await fs.readFile(file, "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return ""
    throw error
  })
  return normalizeCommonSettingsStore(parsePartialCommonSettingsStore(raw))
}

export function readCommonSettingsStoreSync(options?: {
  filePath?: string
}): CommonSettingsStore | undefined {
  const file = options?.filePath ?? commonSettingsPath()
  let raw = ""
  try {
    raw = readFileSync(file, "utf8")
  } catch (error) {
    const issue = error as NodeJS.ErrnoException
    if (issue.code !== "ENOENT") return undefined
  }

  return normalizeCommonSettingsStore(parsePartialCommonSettingsStore(raw))
}

export async function writeCommonSettingsStore(
  store: CommonSettingsStore,
  options?: {
    filePath?: string
  },
) {
  const file = options?.filePath ?? commonSettingsPath()
  const normalized = normalizeCommonSettingsStore(store)
  const persisted: CommonSettingsStore = {
    networkRetryEnabled: normalized.networkRetryEnabled,
    experimentalSlashCommandsEnabled: normalized.experimentalSlashCommandsEnabled,
    ...(normalized.experimentalStatusSlashCommandEnabled === true || normalized.experimentalStatusSlashCommandEnabled === false
      ? { experimentalStatusSlashCommandEnabled: normalized.experimentalStatusSlashCommandEnabled }
      : {}),
  }

  await fs.mkdir(path.dirname(file), { recursive: true })
  await fs.writeFile(file, JSON.stringify(persisted, null, 2), { mode: 0o600 })
}
