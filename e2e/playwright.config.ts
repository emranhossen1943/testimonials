import { defineConfig, devices } from '@playwright/test'

// `npm test` builds the client first; the suite runs against that production build.

// The suite runs its own API, client and database (Testimonials_E2E) on separate ports,
// so it never touches development data and can run while the app is in use.
// E2E_OFFSET lets several worktrees run the suite at the same time.
const offset = Number(process.env.E2E_OFFSET ?? 0)
export const ports = { api: 5104 + offset, client: 5273 + offset, clientWithoutApi: 5373 + offset, stripe: 5473 + offset, host: 5573 + offset }
export const databaseName = `Testimonials_E2E${offset || ''}`

const api = `http://localhost:${ports.api}`
const client = `http://localhost:${ports.client}`

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 4,
  timeout: 40_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: { ...devices['Desktop Chrome'], channel: 'chrome', baseURL: client, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'dotnet run --project ../src/Testimonials.Api --artifacts-path ../artifacts/e2e --no-launch-profile',
      url: `${api}/api/health`,
      timeout: 120_000,
      env: {
        ASPNETCORE_ENVIRONMENT: 'Development',
        ASPNETCORE_URLS: api,
        ConnectionStrings__Default:
          `Server=(localdb)\\MSSQLLocalDB;Database=${databaseName};Trusted_Connection=True;MultipleActiveResultSets=true`,
        App__BaseUrl: client,
        Uploads__Path: '../../artifacts/e2e-uploads',
        RateLimits__EmailsPerMinute: '1000',
        RateLimits__SubmissionsPerMinute: '1000',
      },
    },
    {
      command: `npm --prefix ../client run preview -- --strictPort --port ${ports.client}`,
      url: client,
      env: { API_URL: api },
    },
  ],
})
