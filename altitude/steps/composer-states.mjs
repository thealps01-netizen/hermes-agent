// Type into the composer and print the card, field and tool row boxes empty, with one line and with
// three lines, so a jump between the composer's states shows as changed numbers. Clears the draft after.
export default async ({ page, log }) => {
  const input = page.locator('[data-slot="composer-rich-input"]').first()
  const boxes = async label => log(`${label}: ` + await page.evaluate(() => {
    const r = sel => { const e = document.querySelector(sel); if (!e) return '-'; const b = e.getBoundingClientRect(); return `${b.top | 0}/${b.height | 0}` }
    const body = document.querySelector('.portal-composer-body')
    return `surface ${r('[data-slot="composer-surface"]')} field ${r('.portal-composer-field')} add ${r('.portal-composer-add')} tools ${r('.portal-composer-tools')} expanded=${body?.hasAttribute('data-expanded')}`
  }))
  await boxes('empty')
  await input.click()
  await page.keyboard.type('Check the palettes')
  await page.waitForTimeout(300)
  await boxes('one line')
  await page.keyboard.press('Shift+Enter'); await page.keyboard.type('second line')
  await page.keyboard.press('Shift+Enter'); await page.keyboard.type('third line')
  await page.waitForTimeout(300)
  await boxes('three lines')
  await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace')
  await page.waitForTimeout(300)
  await boxes('cleared')
}
