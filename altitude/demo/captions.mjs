// Print the ffmpeg filter graph that frames one demo clip (altitude/demo/record.sh): the clip's frames
// at 30 fps, cut to the window's rounded shape, set on the backdrop, with the clip's captions
// (captions.json, written by steps/lib/record.mjs) drawn below the window, fading in and out.
// Usage: node altitude/demo/captions.mjs <clip folder> <frame folder> > filter.txt
// Inputs the graph expects: 0 the clip's frames (concat), 1 mask.png, 2 backdrop.png (looped).
import fs from 'node:fs'
import path from 'node:path'

export const WINDOW = { height: 900, left: 160, top: 40, width: 1600 }

const [clipDir] = process.argv.slice(2)

/** A font that exists on this machine: Windows' Segoe UI, else Arial, else DejaVu. */
function font(bold) {
  const windows = process.env.WINDIR ? path.join(process.env.WINDIR, 'Fonts') : ''
  const candidates = [
    windows && path.join(windows, bold ? 'segoeuib.ttf' : 'segoeui.ttf'),
    windows && path.join(windows, bold ? 'arialbd.ttf' : 'arial.ttf'),
    bold ? '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' : '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
  ].filter(Boolean)
  const found = candidates.find(file => fs.existsSync(file))

  if (!found) {
    throw new Error(`captions: no font found (tried ${candidates.join(', ')})`)
  }

  // Filter option values escape the drive colon; forward slashes keep the path one token.
  return found.replaceAll('\\', '/').replace(/^([A-Za-z]):/, '$1\\:')
}

/** The caption's text file, relative to the repo root (no drive colon to escape). */
function textFile(name, text) {
  const file = path.join(clipDir, name)
  fs.writeFileSync(file, text)

  return path.relative(process.cwd(), file).replaceAll('\\', '/')
}

const shown = JSON.parse(fs.readFileSync(path.join(clipDir, 'captions.json'), 'utf8'))
const fade = 0.3
const draws = []

shown.forEach((entry, index) => {
  const start = entry.start.toFixed(3)
  const end = entry.end.toFixed(3)
  const alpha = `'if(lt(t,${start}+${fade}),(t-${start})/${fade},if(gt(t,${end}-${fade}),(${end}-t)/${fade},1))'`
  const when = `enable='between(t,${start},${end})'`
  const below = WINDOW.top + WINDOW.height

  draws.push(`drawtext=fontfile='${font(true)}':textfile='${textFile(`caption-${index}-title.txt`, entry.title)}':fontsize=30:fontcolor=white:x=(w-text_w)/2:y=${below + 22}:alpha=${alpha}:${when}`)

  if (entry.line) {
    draws.push(`drawtext=fontfile='${font(false)}':textfile='${textFile(`caption-${index}-line.txt`, entry.line)}':fontsize=21:fontcolor=0xb9bfe6:x=(w-text_w)/2:y=${below + 64}:alpha=${alpha}:${when}`)
  }
})

const graph = [
  `[0:v]fps=30,scale=${WINDOW.width}:${WINDOW.height},format=rgba[win]`,
  '[1:v]format=gray[shape]',
  '[win][shape]alphamerge[cut]',
  `[2:v][cut]overlay=${WINDOW.left}:${WINDOW.top}:shortest=1${draws.length ? `,${draws.join(',')}` : ''},format=yuv420p[out]`
]

process.stdout.write(`${graph.join(';\n')}\n`)
