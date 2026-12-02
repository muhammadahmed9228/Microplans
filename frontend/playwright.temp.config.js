import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'temporary-editor.spec.js',
  workers: 1,
  use: { channel: 'chrome', headless: true },
});
