// Switch the sandbox app's theme (SKIN, default altitude) and, with MODE=dark|light, its colour mode, via its own
// appearance storage (the Settings picker writes the same keys). Altitude's Night is dark mode, Day light mode.
export default async ({ page, log }) => {
  const name = process.env.SKIN || 'altitude'
  const mode = process.env.MODE || ''
  log('before', await page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /theme|skin|mode/i.test(k)).map(([k, v]) => [k, v.slice(0, 80)]))))
  // Every profile the sandbox has (its profiles folder) plus default, so the open chat's profile follows too.
  const fs = await import('node:fs')
  // Only ever the sandbox's own Hermes home, beside this repo: never HERMES_HOME from the environment,
  // which can be the owner's real Hermes home (a background shell inherits it).
  const path = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  // DEMO=1: the demo sandbox (.altitude-demo, see altitude/sandbox.ts --root) instead of the design one.
  const root = process.env.DEMO ? '.altitude-demo' : '.altitude-sandbox'
  const home = path.resolve(path.dirname(fileURLToPath(import.meta.url)), `../../${root}/hermes-home`)
  const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
  if (!home.startsWith(repo + path.sep)) throw new Error(`refusing to write outside the clone: ${home}`)
  let profiles = ['default']
  try { profiles = profiles.concat(fs.readdirSync(`${home}/profiles`)) } catch {}
  await page.evaluate(([name, process_profiles, mode]) => {
    if (mode) {
      localStorage.setItem('hermes-desktop-mode-v1', mode)
      const modes = JSON.parse(localStorage.getItem('hermes-desktop-profile-modes-v1') || '{}')
      for (const p of new Set([...Object.keys(modes), ...(process_profiles || [])])) modes[p] = mode
      localStorage.setItem('hermes-desktop-profile-modes-v1', JSON.stringify(modes))
    }
    for (const k of Object.keys(localStorage)) {
      if (k === 'hermes-desktop-theme-v2') localStorage.setItem(k, name)
      if (/profile.*(skin|theme)|(skin|theme).*profile/i.test(k)) { try { const o = JSON.parse(localStorage.getItem(k)); for (const p of Object.keys(o)) o[p] = name; for (const p of (process_profiles || [])) o[p] = name; localStorage.setItem(k, JSON.stringify(o)) } catch {} }
    }
    if (!localStorage.getItem('hermes-desktop-theme-v2')) localStorage.setItem('hermes-desktop-theme-v2', name)
  }, [name, profiles, mode])
  // Appearance keys live in the sandbox's machine-level store (ui-preferences.json in its Hermes home),
  // which wins over localStorage when the app boots; write the same choice there too.
  const store = `${home}/ui-preferences.json`
  try {
    const doc = JSON.parse(fs.readFileSync(store, 'utf8'))
    doc.values ??= {}
    doc.values['hermes-desktop-theme-v2'] = name
    const map = JSON.parse(doc.values['hermes-desktop-profile-themes-v1'] || '{}')
    for (const p of profiles) map[p] = name
    doc.values['hermes-desktop-profile-themes-v1'] = JSON.stringify(map)
    if (mode) {
      doc.values['hermes-desktop-mode-v1'] = mode
      const modes = JSON.parse(doc.values['hermes-desktop-profile-modes-v1'] || '{}')
      for (const p of profiles) modes[p] = mode
      doc.values['hermes-desktop-profile-modes-v1'] = JSON.stringify(modes)
    }
    doc.revision = (doc.revision || 0) + 1
    fs.writeFileSync(store, JSON.stringify(doc, null, 2))
  } catch (error) { log('store not written:', error.message) }
  await page.reload()
  await page.waitForTimeout(8000)
  log('now', await page.evaluate(() => `${document.documentElement.dataset.hermesTheme} ${document.documentElement.className}`))
}
