/**
 * @file playwright.config.ts
 * @description Playwright E2E testing configuration. 
 * Configured to use local Chrome installation for accurate reproduction of user environment.
 */

import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  // Directory containing the spec files
  testDir: './tests',
  
  // Run tests in parallel to optimize execution time
  fullyParallel: true,
  
  // Fail build if 'test.only' is accidentally committed
  forbidOnly: !!process.env.CI,
  
  // Retry strategy for flakey tests in CI
  retries: process.env.CI ? 2 : 0,
  
  // Worker configuration
  workers: process.env.CI ? 1 : undefined,
  
  // Report format
  reporter: 'html',
  
  /**
   * Global shared settings for all projects.
   */
  use: {
    // Base URL for the frontend application
    baseURL: 'http://localhost:3000',
    
    // Collect traces only on failure for debugging
    trace: 'on-first-retry',
    
    // Browser Execution: Using local system Chrome instead of bundled binaries
    launchOptions: {
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    },
  },

  /**
   * Browser Project Definitions
   */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
