import { expect, test } from '@playwright/test'
import { extname, resolve, sep } from 'node:path'

test.beforeEach(async ({ page }) => {
  if (process.env.SUPPORTSENSE_E2E_URL) return
  const dist = resolve('dist')
  await page.route('http://supportsense.test/**', async route => {
    const path = new URL(route.request().url()).pathname
    const asset = resolve(dist, path.startsWith('/assets/') ? `.${path}` : 'index.html')
    if (!asset.startsWith(dist + sep)) return route.abort()
    const contentType = extname(asset) === '.js' ? 'application/javascript' : extname(asset) === '.css' ? 'text/css' : 'text/html'
    await route.fulfill({ path: asset, contentType })
  })
})

for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test(`overview is usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Welcome to SupportSense AI' })).toBeVisible()
    expect(await page.locator('html').evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test('command palette and offline playground', async ({ page }) => {
  await page.route('**/health', route => route.abort())
  await page.goto('/')
  await expect(page.getByText('API disconnected', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Search workspace, Control or Command K' }).focus()
  await page.keyboard.press('Control+k')
  await expect(page.getByRole('textbox', { name: 'Find a workspace page' })).toBeFocused()
  await page.getByRole('textbox', { name: 'Find a workspace page' }).fill('playground')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/playground$/)
  await expect(page.getByRole('dialog', { name: 'Search workspace' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Why was my card payment declined?' }).click()
  await expect(page.getByRole('textbox', { name: 'Customer query' })).toHaveValue('Why was my card payment declined?')
  await expect(page.getByRole('button', { name: 'Analyze Intent' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Retry connection' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear input' }).click()
  await expect(page.getByRole('textbox', { name: 'Customer query' })).toBeEmpty()
})

test('lazy workspace routes render their headings', async ({ page }) => {
  const routes = [
    ['/home', /Understand Every Customer Query/], ['/history', 'Prediction History'],
    ['/analytics', 'Intent Analytics'], ['/architecture', 'Model Architecture'], ['/comparison', 'Model Comparison'],
    ['/dataset', 'Dataset Explorer'], ['/api', 'API Documentation'], ['/settings', 'Settings'], ['/about', 'About SupportSense'],
  ] as const
  for (const [path, name] of routes) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
  }
})

test('live inference and history', async ({ page }) => {
  test.skip(process.env.SUPPORTSENSE_E2E_LIVE !== '1' || !process.env.SUPPORTSENSE_E2E_URL, 'Requires running Vite and FastAPI services')
  await page.goto('/playground')
  await page.getByRole('button', { name: 'Why was my card payment declined?' }).click()
  await expect(page.getByRole('button', { name: 'Analyze Intent' })).toBeEnabled()
  await page.getByRole('button', { name: 'Analyze Intent' }).click()
  await expect(page.getByText('payment_issue', { exact: true })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByRole('textbox', { name: 'Find a workspace page' }).fill('prediction history')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('cell', { name: 'Payment Issue' })).toBeVisible()
  await page.goto('/') // A full navigation intentionally resets memory-only history.
  await expect(page.getByText('No predictions yet', { exact: true })).toBeVisible()
})
