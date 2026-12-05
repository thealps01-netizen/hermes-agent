// Send one message whose body holds a fenced code block (Shift+Enter between lines) and shoot it.
export default async ({ page, shot, log }) => {
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'New chat with this agent: Hermes' }).first().click({ force: true })
  await page.waitForTimeout(1200)
  await page.locator('[contenteditable="true"], textarea').first().click()
  const lines = ['Şu fonksiyona bak:', '```python', 'def hermes(x: int) -> int:', '    """Double a number."""', '    return x * 2', '```']
  for (const [i, line] of lines.entries()) {
    await page.keyboard.type(line, { delay: 3 })
    if (i < lines.length - 1) await page.keyboard.press('Shift+Enter')
  }
  await page.keyboard.press('Enter')
  await page.waitForTimeout(3500)
  await page.mouse.move(5, 5)
  log(await page.evaluate(() => [...document.querySelectorAll('pre')].map(e => { const cs = getComputedStyle(e); const b = e.getBoundingClientRect(); return `pre ${Math.round(b.width)}x${Math.round(b.height)} bg=${cs.backgroundColor} r=${cs.borderRadius} ink=${cs.color} slot=${e.closest('[data-slot]')?.dataset.slot}` }).join('\n') || 'no pre'))
  await shot(process.env.SHOT || 'code-block')
}
