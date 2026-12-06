// Switch to the chat tab whose title contains TAB=<text> (case-insensitive) and wait for its messages.
export default async ({ page, log }) => {
  const want = (process.env.TAB ?? '').toLowerCase()
  const tabs = page.locator('[data-slot="pane-tab"], [role="tab"]')
  for (let i = 0; i < (await tabs.count()); i++) {
    const t = tabs.nth(i)
    if ((await t.innerText()).toLowerCase().includes(want)) {
      await t.click()
      await page.waitForTimeout(1500)
      return log(`tab: ${(await t.innerText()).trim()} · user messages ${await page.locator('[data-slot="aui_user-message-root"]').count()}`)
    }
  }
  log(`no tab with "${want}": ${(await tabs.allInnerTexts()).join(' / ')}`)
}
