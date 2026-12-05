// Builds the Altitude skins from their readable sources and (optionally) installs them.
//   node altitude/theme/build.mjs                 → writes altitude/theme/dist/<name>.yaml
//   node altitude/theme/build.mjs --install <dir> → also copies them into <dir> (a HERMES_HOME/skins folder)
// Each skin = colors (palette seeds, see apps/desktop/src/themes/skin.ts) + customCSS (shared.css + <name>.css).
// Hermes clips customCSS at 32 768 characters (electron/local-skin.ts MAX_CUSTOM_CSS_CHARS), so the
// build fails above that instead of shipping a silently truncated theme.
import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'

const MAX_CUSTOM_CSS_CHARS = 32_768
const here = import.meta.dirname
const SKINS = {
  altitude: {
    description: 'Altitude · Night — Stratosphere violet window, Andromeda navy panels, Cruising blue accent',
    colors: {
      background: '#061538', ui_text: '#EEF2FF', banner_text: '#EEF2FF', ui_accent: '#64C5FC', banner_accent: '#64C5FC',
      ui_border: '#1F2D55', banner_border: '#1F2D55', banner_dim: '#97A3CF', session_border: '#1F2D55',
      ui_error: '#F28B95', completion_menu_bg: '#0F1E4A', status_bar_bg: '#061538', status_bar_text: '#EEF2FF'
    }
  },
  'altitude-day': {
    description: 'Altitude · Day — calm grey-blue surfaces, ink accent, depth from light and shadow',
    colors: {
      background: '#E9EEF3', ui_text: '#1B2433', banner_text: '#1B2433', ui_accent: '#141C2E', banner_accent: '#141C2E',
      ui_border: '#D3DBE3', banner_border: '#D3DBE3', banner_dim: '#5E6A7B', session_border: '#D3DBE3',
      ui_error: '#B4233F', completion_menu_bg: '#F4F7FA', status_bar_bg: '#E6ECF1', status_bar_text: '#1B2433'
    }
  }
}

/** Minify only whitespace, comments and the quotes round plain attribute values ([a='b'] is [a=b]):
 *  the source stays the readable copy. */
export function squeeze(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    // Never strip the space before ':' — `a :is(b)` (descendant) is not `a:is(b)` (same element).
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}')
    // A value that is a CSS identifier needs no quotes; anything else (spaces, a leading digit) keeps them.
    .replace(/\[([\w-]+)([~|^$*]?=)'([A-Za-z_][\w-]*)'\]/g, '[$1$2$3]')
    .trim()
}

/** The theme's scope, which starts nearly every selector. */
export const SCOPE = ":root[data-shell=portal][data-custom-skin]"

/** Split squeezed CSS into its top-level rules ("sel{…}", "@media …{…}"), respecting quotes. */
function topLevelRules(css) {
  const out = []
  let depth = 0, start = 0, quote = null
  for (let i = 0; i < css.length; i++) {
    const c = css[i]
    if (quote) { if (c === quote && css[i - 1] !== '\\') quote = null; continue }
    if (c === '"' || c === "'") quote = c
    else if (c === '{') depth++
    else if (c === '}' && --depth === 0) { out.push(css.slice(start, i + 1)); start = i + 1 }
  }
  if (css.slice(start).trim()) throw new Error(`nest: unbalanced CSS near "${css.slice(start, start + 60)}"`)
  return out
}

/** Split a selector list on its top-level commas (not those inside :is(…) and the like). */
function selectorList(sel) {
  const out = []
  let depth = 0, start = 0
  for (let i = 0; i < sel.length; i++) {
    if (sel[i] === '(') depth++
    else if (sel[i] === ')') depth--
    else if (sel[i] === ',' && depth === 0) { out.push(sel.slice(start, i)); start = i + 1 }
  }
  return [...out, sel.slice(start)]
}

/**
 * Write each run of consecutive top-level rules whose every selector starts with SCOPE as one CSS
 * nesting block, SCOPE{&…{…}&…{…}}. `&` stands for SCOPE with SCOPE's specificity, and order is kept,
 * so the cascade is unchanged; only the 43-character prefix stops repeating. At-rules (@media,
 * @keyframes) and rules with any other selector stay as they are.
 */
export function nestScope(css) {
  const parts = []
  let run = []
  const flush = () => { if (run.length) parts.push(`${SCOPE}{${run.join('')}}`); run = [] }
  for (const rule of topLevelRules(css)) {
    const brace = rule.indexOf('{')
    const sel = rule.slice(0, brace)
    const list = sel.startsWith('@') ? null : selectorList(sel)
    const scoped = list?.every(s => s.startsWith(SCOPE) && !/^[\w-]/.test(s.slice(SCOPE.length)))
    if (!scoped) { flush(); parts.push(rule); continue }
    run.push(list.map(s => `&${s.slice(SCOPE.length)}`).join(',') + rule.slice(brace))
  }
  flush()
  return parts.join('')
}

function build(name) {
  const read = f => (fs.existsSync(path.join(here, f)) ? fs.readFileSync(path.join(here, f), 'utf8') : '')
  const flat = squeeze(read('shared.css') + '\n' + read(`${name}.css`))
  const css = process.env.ALTITUDE_FLAT ? flat : nestScope(flat)
  if (css.length > MAX_CUSTOM_CSS_CHARS) throw new Error(`${name}: customCSS is ${css.length} chars, Hermes keeps ${MAX_CUSTOM_CSS_CHARS}`)
  const skin = SKINS[name]
  const colors = Object.entries(skin.colors).map(([k, v]) => `  ${k}: "${v}"`).join('\n')
  // A YAML literal block keeps the CSS byte-exact (no escaping).
  const yaml = `# Generated by altitude/theme/build.mjs from shared.css + ${name}.css. Edit those, not this file.\nname: ${name}\ndescription: "${skin.description}"\ncolors:\n${colors}\ncustomCSS: |\n  ${css}\n`
  return { yaml, size: css.length }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  // Self-check: comments and whitespace go, selectors and values survive.
  const probe = squeeze("/* x */ a > b {\n color : red ;\n}\n:root[x] :is(c, d) { e: f }\n[s='on'][t^='a b'][u='1x'] { g: 'h' }")
  if (probe !== "a>b{color :red}:root[x] :is(c,d){e:f}[s=on][t^='a b'][u='1x']{g:'h'}") throw new Error(`squeeze self-check failed: ${probe}`)
  const nested = nestScope(`${SCOPE}{a:b}${SCOPE} .x,${SCOPE}:not(#alt) [y]{c:d}@media (m){${SCOPE} z{e:f}}${SCOPE}-x{g:h}p{q:r}${SCOPE} s{content:'}{'}`)
  const nestedWant = `${SCOPE}{&{a:b}& .x,&:not(#alt) [y]{c:d}}@media (m){${SCOPE} z{e:f}}${SCOPE}-x{g:h}p{q:r}${SCOPE}{& s{content:'}{'}}`
  if (nested !== nestedWant) throw new Error(`nestScope self-check failed: ${nested}`)
  const { values } = parseArgs({ options: { install: { type: 'string' } } })
  fs.mkdirSync(path.join(here, 'dist'), { recursive: true })
  for (const name of Object.keys(SKINS)) {
    const { yaml, size } = build(name)
    fs.writeFileSync(path.join(here, 'dist', `${name}.yaml`), yaml)
    if (values.install) {
      fs.mkdirSync(values.install, { recursive: true })
      fs.writeFileSync(path.join(values.install, `${name}.yaml`), yaml)
    }
    console.log(`${name}: customCSS ${size} / ${MAX_CUSTOM_CSS_CHARS} chars${values.install ? ` → ${values.install}` : ''}`)
  }
}
