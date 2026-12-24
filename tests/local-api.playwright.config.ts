import { defineConfig } from '@playwright/test';
/** The specs that need a database: run against the disposable loopback adapter in support/local-api.cjs. */
const baseURL = process.env.LOCAL_API_APP || 'http://127.0.0.1:3209';
const api = process.env.LOCAL_API_URL;
if (!api || !/^http:\/\/127\.0\.0\.1:\d+$/.test(api) || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL)) {
  throw new Error('Start the disposable loopback API/app and set LOCAL_API_URL before running this configuration.');
}
export default defineConfig({
  testDir: './e2e', testMatch: ['contact-brief.spec.ts', 'feedback.spec.ts'], workers: 1,
  use: { baseURL },
  projects: [{ name: 'desktop', use: { viewport: { width: 1280, height: 800 } } }, { name: 'phone', use: { viewport: { width: 390, height: 800 } } }],
});
