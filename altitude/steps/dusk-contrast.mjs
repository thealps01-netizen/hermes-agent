// Select an agent card, then capture the contrast sample at the red pass's peak (40% of 1600 ms).
import contrast from './contrast.mjs'
export default async ctx => {
  const name = process.env.AGENT || 'emh'
  await ctx.page.locator(`[data-slot="agent-group"][aria-label^="${name}"] .portal-agent-chat`).click()
  await ctx.page.waitForTimeout(Number(process.env.AT || 640))
  await contrast(ctx)
}
