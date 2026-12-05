// Close every app window except the main one (watch windows opened while testing).
export default async ({ page, log }) => {
  const extra = page.context().pages().filter(p => p !== page)
  for (const p of extra) await p.close()
  log(`closed ${extra.length}`)
}
