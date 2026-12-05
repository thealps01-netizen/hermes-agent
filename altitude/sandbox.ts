/**
 * Altitude sandbox launcher: runs this checkout's desktop app fully apart from the
 * owner's installed Hermes, for designing and testing the Altitude theme.
 *
 * What it isolates (each line mirrors apps/desktop/e2e/fixtures.ts buildAppEnv):
 *  - HERMES_HOME              → <repo>/.altitude-sandbox/hermes-home (own config, profiles, sessions)
 *  - HERMES_DESKTOP_USER_DATA_DIR → <repo>/.altitude-sandbox/electron-user-data (own window state)
 *  - HERMES_DESKTOP_ISOLATED_BACKEND=1 + HOME → never attaches to the owner's running backend
 *  - HERMES_DESKTOP_IGNORE_EXISTING=1 + HERMES_DESKTOP_HERMES_ROOT → runs this checkout, not the install
 *  - HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION=1 → leaves the owner's hermes:// handler alone
 *  - API keys and inherited HERMES_* runtime variables are stripped; the model is the
 *    repository's mock inference server (canned replies, no network, no cost).
 *
 * The sandbox folder persists between runs (theme, seeded chats) and is git-excluded.
 * Run from the repo root:  node altitude/sandbox.ts [--cdp-port 9333]
 * Prerequisites: `node scripts/build/node-deps.mjs --source . --workspace apps/desktop`,
 * `uv sync --frozen`, and `pnpm run build` in apps/desktop.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import nodePath from 'node:path'
import { parseArgs } from 'node:util'

import { resolveElectronBinary } from '../apps/desktop/e2e/electron-binary.ts'
import { writeEnvFile, writeMockProviderConfig } from '../tests-js/scripts/mock-provider-config.ts'
import { startMockServer } from '../tests-js/scripts/mock-server.ts'

const CREDENTIAL_SUFFIXES = ['_API_KEY', '_TOKEN', '_SECRET', '_PASSWORD', '_CREDENTIALS', '_ACCESS_KEY', '_PRIVATE_KEY', '_OAUTH_TOKEN']
const CREDENTIAL_NAMES = new Set([
  'ANTHROPIC_BASE_URL', 'ANTHROPIC_TOKEN', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'AWS_SESSION_TOKEN',
  'CUSTOM_API_KEY', 'GEMINI_BASE_URL', 'OPENAI_BASE_URL', 'OPENROUTER_BASE_URL', 'OLLAMA_BASE_URL',
  'GROQ_BASE_URL', 'XAI_BASE_URL'
])

export function cleanEnv(env: NodeJS.ProcessEnv): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(env)) {
    if (!value) continue
    const upper = key.toUpperCase()
    if (CREDENTIAL_NAMES.has(upper) || CREDENTIAL_SUFFIXES.some(s => upper.endsWith(s))) continue
    if (upper.startsWith('HERMES_') && !upper.startsWith('HERMES_DESKTOP_')) continue
    out[key] = value
  }
  return out
}

const repoRoot = nodePath.resolve(import.meta.dirname, '..')
const desktopRoot = nodePath.join(repoRoot, 'apps', 'desktop')

async function main(): Promise<void> {
  const { values } = parseArgs({ options: { 'cdp-port': { type: 'string', default: '9333' } } })
  for (const file of ['electron-main.mjs', 'index.html']) {
    if (!fs.existsSync(nodePath.join(desktopRoot, 'dist', file))) {
      throw new Error(`apps/desktop/dist/${file} is missing: run 'pnpm run build' in apps/desktop first`)
    }
  }

  const root = nodePath.join(repoRoot, '.altitude-sandbox')
  const hermesHome = nodePath.join(root, 'hermes-home')
  const userDataDir = nodePath.join(root, 'electron-user-data')
  fs.mkdirSync(hermesHome, { recursive: true })
  fs.mkdirSync(userDataDir, { recursive: true })

  const mock = await startMockServer()
  // The e2e config turns command approvals off; the sandbox keeps them on, so a scripted dangerous
  // command (the mock's approval trigger) waits for a click instead of running on this machine.
  writeMockProviderConfig(hermesHome, mock.url, undefined, 'approvals:\n  mode: manual\n')
  writeEnvFile(hermesHome, 'e2e-mock-key', mock.url)

  const env = {
    ...cleanEnv(process.env),
    HOME: root,
    HERMES_HOME: hermesHome,
    HERMES_DESKTOP_USER_DATA_DIR: userDataDir,
    HERMES_DESKTOP_IGNORE_EXISTING: '1',
    HERMES_DESKTOP_ISOLATED_BACKEND: '1',
    HERMES_DESKTOP_HERMES_ROOT: repoRoot,
    HERMES_DESKTOP_APP_NAME: 'HermesAltitudeSandbox',
    HERMES_DESKTOP_SKIP_PROTOCOL_REGISTRATION: '1',
    HERMES_DESKTOP_SKIP_QUIT_CONFIRM: '1',
    HERMES_DESKTOP_CDP_PORT: values['cdp-port'] as string
  }
  console.log(`altitude-sandbox: mock ${mock.url}, HERMES_HOME ${hermesHome}, CDP ${env.HERMES_DESKTOP_CDP_PORT}`)

  // dev-cdp.ts keeps the port closed for a dist run; the Chromium flag opens it (as scripts/perf/lib/launch.mjs does).
  const child = spawn(resolveElectronBinary([desktopRoot, repoRoot]), [desktopRoot, `--remote-debugging-port=${env.HERMES_DESKTOP_CDP_PORT}`], { env, cwd: desktopRoot, stdio: 'inherit' })
  const stop = () => child.kill()
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
  child.on('exit', code => {
    void mock.close()
    process.exit(code ?? 0)
  })
}

if (process.argv[1] && nodePath.resolve(process.argv[1]) === nodePath.resolve(import.meta.filename)) {
  // Self-check: credentials and inherited runtime state never reach the sandbox.
  const probe = cleanEnv({ OPENAI_API_KEY: 'x', HERMES_HOME: 'y', HERMES_DESKTOP_FOO: 'z', PATH: 'p', xai_base_url: 'u' })
  if (JSON.stringify(probe) !== JSON.stringify({ HERMES_DESKTOP_FOO: 'z', PATH: 'p' })) throw new Error(`cleanEnv self-check failed: ${JSON.stringify(probe)}`)
  main().catch(error => {
    console.error(error)
    process.exit(1)
  })
}
