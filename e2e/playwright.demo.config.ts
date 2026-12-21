import config from './playwright.config'

// Records the demo video: `npm run demo`. Needs `npx playwright install ffmpeg` once.
const size = { width: 1280, height: 720 }

export default {
  ...config,
  testDir: './demo',
  timeout: 300_000,
  outputDir: './test-results/demo',
  use: { ...config.use, viewport: size, trace: 'off' as const, video: { mode: 'on' as const, size } },
}
