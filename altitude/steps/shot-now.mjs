export default async ({ page, shot }) => { await page.mouse.move(5, 5); await page.waitForTimeout(800); await shot(process.env.SHOT || 'now') }
