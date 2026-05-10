import { promises as fs } from "node:fs"
import os from "node:os"
import path from "node:path"
import { xdgConfig, xdgData } from "xdg-basedir"

export type AccountEntry = {
  name: string
  refresh: string
  access: string
  expires: number
  accountId?: string
  enterpriseUrl?: string
  email?: string
  workspaceName?: string
  source?: "auth"
  providerId?: string
}

export async function readAuth(filePath?: string): Promise<Record<string, AccountEntry>> {
  const authFile = "auth.json"
  const dataFile = path.join(xdgData ?? path.join(os.homedir(), ".local", "share"), "opencode", authFile)
  const configFile = path.join(xdgConfig ?? path.join(os.homedir(), ".config"), "opencode", authFile)
  const files = filePath ? [filePath] : [dataFile, configFile]
  let raw = ""
  for (const file of files) {
    raw = await fs.readFile(file, "utf-8").catch(() => "")
    if (raw) break
  }
  if (!raw) return {}
  const parsed = JSON.parse(raw) as Record<string, unknown>
  return Object.entries(parsed).reduce((acc, [key, value]) => {
    if (!value || typeof value !== "object") return acc
    const info = value as { type?: string; refresh?: string; access?: string; expires?: number; accountId?: string; enterpriseUrl?: string; email?: string; workspaceName?: string }
    if (info.type !== "oauth" || !(info.refresh || info.access)) return acc
    const refresh = info.refresh ?? info.access
    const access = info.access ?? info.refresh
    if (!refresh || !access) return acc
    acc[key] = {
      name: `auth:${key}`,
      refresh,
      access,
      expires: info.expires ?? 0,
      accountId: info.accountId,
      enterpriseUrl: info.enterpriseUrl,
      email: info.email,
      workspaceName: info.workspaceName,
      source: "auth",
      providerId: key,
    }
    return acc
  }, {} as Record<string, AccountEntry>)
}
