import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium, defineConfig, type PlaywrightTestConfig } from '@playwright/test';

const astroDistIndex = resolve(process.cwd(), 'examples/astro-example/dist/index.html');
const hasAstroBuild = existsSync(astroDistIndex);

function resolveChromiumExecutable(): string | undefined {
  const envExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?.trim();
  if (envExecutable) {
    return envExecutable;
  }

  try {
    const defaultExecutable = chromium.executablePath();
    if (defaultExecutable && existsSync(defaultExecutable)) {
      return defaultExecutable;
    }
  } catch {
    // Fall back to scanning the local Playwright cache below.
  }

  const cacheDir = join(homedir(), '.cache', 'ms-playwright');
  if (!existsSync(cacheDir)) {
    return undefined;
  }

  const chromiumDirs = readdirSync(cacheDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^chromium-\d+$/.test(entry.name))
    .map((entry) => ({
      name: entry.name,
      revision: Number.parseInt(entry.name.slice('chromium-'.length), 10),
    }))
    .sort((a, b) => b.revision - a.revision);

  for (const dir of chromiumDirs) {
    const candidate = join(cacheDir, dir.name, 'chrome-linux64', 'chrome');
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
}

const executablePath = resolveChromiumExecutable();
const serverEnv: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined) {
    serverEnv[key] = value;
  }
}
serverEnv.PATH = `/usr/bin:${process.env.PATH ?? ''}`;

const webServer: NonNullable<PlaywrightTestConfig['webServer']> = [
  {
    command: 'pnpm --filter @wasmflow-rs/gallery exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: serverEnv,
  },
  {
    command: 'pnpm --filter @wasmflow-rs/svelte-gallery exec vite preview --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: serverEnv,
  },
  {
    command: 'pnpm --filter @wasmflow-rs/vue-gallery exec vite preview --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: serverEnv,
  },
];

if (hasAstroBuild) {
  webServer.push({
    command: 'pnpm --filter wasmflow-astro-example exec astro preview --host 127.0.0.1 --port 4176',
    url: 'http://127.0.0.1:4176',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: {
      ...serverEnv,
      ASTRO_TELEMETRY_DISABLED: '1',
    },
  });
}

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list']],
  webServer,
  use: {
    viewport: { width: 1280, height: 800 },
    actionTimeout: 10_000,
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    {
      name: 'react',
      testMatch: ['browser-layout.spec.ts', 'react-gallery.spec.ts'],
      use: {
        baseURL: 'http://127.0.0.1:4173',
      },
    },
    {
      name: 'svelte',
      testMatch: ['svelte-gallery.spec.ts'],
      use: {
        baseURL: 'http://127.0.0.1:4174',
      },
    },
    {
      name: 'vue',
      testMatch: ['vue-gallery.spec.ts'],
      use: {
        baseURL: 'http://127.0.0.1:4175',
      },
    },
    {
      name: 'astro',
      testMatch: ['astro-preview.spec.ts'],
      use: {
        baseURL: 'http://127.0.0.1:4176',
      },
    },
  ],
});
