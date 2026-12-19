import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: process.env.SUPPORTSENSE_E2E_URL ?? 'http://supportsense.test',
    reducedMotion: 'reduce',
    browserName: 'chromium',
    launchOptions: { executablePath: process.env.SUPPORTSENSE_CHROMIUM_PATH },
  },
})
