// Altitude sandbox probe: attaches to the sandbox app over CDP and runs a step file.
// Usage: node altitude/probe.mjs <port> <script.mjs>   (the script exports default async ({page, shot, log}) => {})
// Screenshots land in $ALTITUDE_SHOTS (default: <repo>/.altitude-sandbox/shots).
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

const require = createRequire(path.resolve(import.meta.dirname, '../apps/desktop/package.json'))
const { chromium } = require('@playwright/test')

const [port = '9333', script] = process.argv.slice(2)
const shots = process.env.ALTITUDE_SHOTS || path.resolve(import.meta.dirname, '../.altitude-sandbox/shots')
fs.mkdirSync(shots, { recursive: true })

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`)
const pages = browser.contexts().flatMap(c => c.pages())
const page = pages.find(p => !p.url().startsWith('devtools')) ?? pages[0]
if (!page) throw new Error('no renderer page on this CDP port')
const shot = async (name, opts = {}) => {
  const file = path.join(shots, `${name}.png`)
  await page.screenshot({ path: file, ...opts })
  console.log(`shot ${file}`)
  return file
}
const log = (...a) => console.log(...a)
try {
  if (script) await (await import(pathToFileURL(path.resolve(script)).href)).default({ page, shot, log, browser })
  else log(page.url(), await page.title())
} finally {
  await browser.close().catch(() => {})
}
