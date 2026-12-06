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
 * Run from the repo root:  node altitude/sandbox.ts [--cdp-port 9333] [--root .altitude-demo]
 *   [--scenario altitude/demo/scenario.json]
 * --root picks another sandbox folder (a demo kept apart from the design sandbox). --scenario puts a
 * proxy in front of the mock: when a request's last user message holds one of the scenario's prompts,
 * the proxy appends that prompt's steps (E2E_STEPS) to the request, so the chat shows only the plain
 * prompt and the model still follows the script. The scenario's project folder becomes the agents'
 * working directory (terminal.cwd), so nothing from this machine's home shows.
 * Prerequisites: `node scripts/build/node-deps.mjs --source . --workspace apps/desktop`,
 * `uv sync --frozen`, and `pnpm run build` in apps/desktop.
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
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

type Steps = unknown[]

/** The text of a chat message's content: a string, or the text parts of a part list. */
function contentText(content: unknown): string {
  if (typeof content === 'string') {
    return content
  }

  return Array.isArray(content) ? content.map(part => (part && typeof part.text === 'string' ? part.text : '')).join('') : ''
}

/** The request body with the scenario's steps appended to its last user message, or null when the
 *  message names no scenario prompt or already carries a script. The prompt found earliest in the
 *  message wins, then the longer one: a notice Hermes writes itself ("Subagent Tasks Completed: <goal>;
 *  ...") answers to its own entry, not to the goals it lists. */
export function withScenario(body: string, prompts: Record<string, Steps>): null | string {
  let parsed: { messages?: { content?: unknown; role?: string }[] }

  try {
    parsed = JSON.parse(body)
  } catch {
    return null
  }

  const last = [...(parsed.messages ?? [])].reverse().find(message => message?.role === 'user')
  const text = last ? contentText(last.content) : ''

  if (!last || text.includes('E2E_')) {
    return null
  }

  const key = Object.keys(prompts)
    .filter(prompt => text.includes(prompt))
    .sort((a, b) => text.indexOf(a) - text.indexOf(b) || b.length - a.length)[0]

  if (!key) {
    return null
  }

  const script = ` E2E_STEPS${JSON.stringify(prompts[key])}`

  last.content = Array.isArray(last.content) ? [...last.content, { text: script, type: 'text' }] : `${text}${script}`

  return JSON.stringify(parsed)
}

/** A proxy in front of the mock that scripts the scenario's prompts (withScenario). */
function startScenarioProxy(target: string, prompts: Record<string, Steps>): Promise<{ close: () => void; url: string }> {
  const upstream = new URL(target)

  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = []

    req.on('data', chunk => chunks.push(chunk))
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString()
      const body = (req.method === 'POST' && withScenario(raw, prompts)) || raw
      const headers = { ...req.headers, 'content-length': String(Buffer.byteLength(body)), host: upstream.host }

      const out = http.request({ headers, hostname: upstream.hostname, method: req.method, path: req.url, port: upstream.port }, reply => {
        res.writeHead(reply.statusCode ?? 502, reply.headers)
        reply.pipe(res)
      })

      out.on('error', error => {
        console.error(`altitude-sandbox: proxy ${error.message}`)
        res.writeHead(502)
        res.end()
      })
      out.end(body)
    })
  })

  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0

      resolve({ close: () => server.close(), url: `http://127.0.0.1:${port}` })
    })
  })
}
const desktopRoot = nodePath.join(repoRoot, 'apps', 'desktop')

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      'cdp-port': { type: 'string', default: '9333' },
      root: { type: 'string', default: '.altitude-sandbox' },
      scenario: { type: 'string' }
    }
  })
  for (const file of ['electron-main.mjs', 'index.html']) {
    if (!fs.existsSync(nodePath.join(desktopRoot, 'dist', file))) {
      throw new Error(`apps/desktop/dist/${file} is missing: run 'pnpm run build' in apps/desktop first`)
    }
  }

  const root = nodePath.resolve(repoRoot, values.root as string)
  const hermesHome = nodePath.join(root, 'hermes-home')
  const userDataDir = nodePath.join(root, 'electron-user-data')
  fs.mkdirSync(hermesHome, { recursive: true })
  fs.mkdirSync(userDataDir, { recursive: true })

  // A scenario shows a model name fit for a demo; the mock answers to any name it is asked for.
  const demoModel = 'Hermes-4-405B'
  const mock = await startMockServer(values.scenario ? { extraModels: [demoModel] } : {})
  const scenario = values.scenario
    ? (JSON.parse(fs.readFileSync(nodePath.resolve(repoRoot, values.scenario as string), 'utf8')) as { prompts: Record<string, Steps> })
    : null
  const proxy = scenario ? await startScenarioProxy(mock.url, scenario.prompts) : null
  const modelUrl = proxy?.url ?? mock.url
  // A scenario's agents work in a project folder inside the sandbox, so no path from this machine shows.
  const project = nodePath.join(root, 'projects', 'palette-lab')

  if (scenario) {
    fs.mkdirSync(project, { recursive: true })
  }

  // The e2e config turns command approvals off; the sandbox keeps them on, so a scripted dangerous
  // command (the mock's approval trigger) waits for a click instead of running on this machine.
  const cwd = scenario ? `terminal:\n  cwd: ${JSON.stringify(project)}\n` : ''
  // A scenario's approval waits through the whole recording (Hermes denies an unanswered one after
  // approvals.timeout, 300 s by default).
  const extra = `approvals:\n  mode: manual\n${scenario ? '  timeout: 3600\n' : ''}${cwd}`
  // The model chosen by default: the scenario's demo name in place of the mock's own id, from a
  // provider named Local.
  const useDemoModel = (home: string) => {
    if (scenario) {
      const config = nodePath.join(home, 'config.yaml')
      // The provider is listed as "Local" (the model picker and its tooltip show the provider's name).
      const text = fs.readFileSync(config, 'utf8').replace(/^(\s*default:\s*)mock-model\s*$/m, `$1${demoModel}`)
      fs.writeFileSync(config, text.replace(/^(\s*-\s*name:\s*)Mock\s*$/m, '$1Local'))
    }
  }

  // The writer replaces only a provider named Mock; give a previous launch's "Local" its old name back
  // first, so a relaunch replaces it instead of adding a second one with a dead port.
  const forgetDemoProvider = (home: string) => {
    const config = nodePath.join(home, 'config.yaml')

    if (scenario && fs.existsSync(config)) {
      fs.writeFileSync(config, fs.readFileSync(config, 'utf8').replace(/^(\s*-\s*name:\s*)Local\s*$/gm, '$1Mock'))
    }
  }

  forgetDemoProvider(hermesHome)
  writeMockProviderConfig(hermesHome, modelUrl, undefined, extra)
  writeEnvFile(hermesHome, 'e2e-mock-key', modelUrl)
  useDemoModel(hermesHome)

  // Every agent (a profile) keeps its own model config, and the mock's port changes each launch:
  // point them all at this launch's model, or a chat with them opens the provider setup instead.
  const profiles = nodePath.join(hermesHome, 'profiles')

  for (const name of fs.existsSync(profiles) ? fs.readdirSync(profiles) : []) {
    const profileHome = nodePath.join(profiles, name)

    if (fs.statSync(profileHome).isDirectory()) {
      forgetDemoProvider(profileHome)
      writeMockProviderConfig(profileHome, modelUrl, undefined, extra)
      writeEnvFile(profileHome, 'e2e-mock-key', modelUrl)
      useDemoModel(profileHome)
    }
  }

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
  console.log(`altitude-sandbox: mock ${mock.url}${proxy ? ` via scenario proxy ${proxy.url}` : ''}, HERMES_HOME ${hermesHome}, CDP ${env.HERMES_DESKTOP_CDP_PORT}`)

  // dev-cdp.ts keeps the port closed for a dist run; the Chromium flag opens it (as scripts/perf/lib/launch.mjs does).
  const child = spawn(resolveElectronBinary([desktopRoot, repoRoot]), [desktopRoot, `--remote-debugging-port=${env.HERMES_DESKTOP_CDP_PORT}`], { env, cwd: desktopRoot, stdio: 'inherit' })
  const stop = () => child.kill()
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
  child.on('exit', code => {
    proxy?.close()
    void mock.close()
    process.exit(code ?? 0)
  })
}

if (process.argv[1] && nodePath.resolve(process.argv[1]) === nodePath.resolve(import.meta.filename)) {
  // Self-check: credentials and inherited runtime state never reach the sandbox.
  const probe = cleanEnv({ OPENAI_API_KEY: 'x', HERMES_HOME: 'y', HERMES_DESKTOP_FOO: 'z', PATH: 'p', xai_base_url: 'u' })
  if (JSON.stringify(probe) !== JSON.stringify({ HERMES_DESKTOP_FOO: 'z', PATH: 'p' })) throw new Error(`cleanEnv self-check failed: ${JSON.stringify(probe)}`)
  // Self-check: the scenario proxy scripts the longest matching prompt, and leaves a scripted or unknown one alone.
  const scripted = withScenario(JSON.stringify({ messages: [{ role: 'user', content: 'Please Draft the notes now' }] }), { 'Draft the notes': [1], Draft: [2] })
  if (!scripted?.includes('E2E_STEPS[1]')) throw new Error(`withScenario self-check failed: ${scripted}`)
  if (withScenario(JSON.stringify({ messages: [{ role: 'user', content: 'x E2E_STEPS[3]' }] }), { x: [1] }) !== null) throw new Error('withScenario rescripted a script')
  if (withScenario(JSON.stringify({ messages: [{ role: 'user', content: 'hello' }] }), { x: [1] }) !== null) throw new Error('withScenario scripted an unknown prompt')
  const notice = withScenario(JSON.stringify({ messages: [{ role: 'user', content: 'Subagent Tasks Completed: Measure the thing; Split it' }] }), { 'Measure the thing': [1], 'Subagent Tasks Completed': [2] })
  if (!notice?.includes('E2E_STEPS[2]')) throw new Error(`withScenario let a listed goal beat the notice: ${notice}`)
  main().catch(error => {
    console.error(error)
    process.exit(1)
  })
}
