import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test, type ConsoleMessage } from '@playwright/test';

const astroDistIndex = resolve(process.cwd(), 'examples/astro-example/dist/index.html');

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (err: Error) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
});

test.afterEach(() => {
  expect(errors, `Unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
});

test('Astro preview hydrates React and Svelte 5 client:load islands with WASM', async ({ page }) => {
  test.skip(!existsSync(astroDistIndex), 'examples/astro-example not built yet');

  await page.goto('http://127.0.0.1:4176/');

  const hydratedIslands = page.locator('astro-island[client="load"]');
  await expect(hydratedIslands).toHaveCount(4);

  const islandGroups = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    return headings.map((heading) => {
      const islands: number[] = [];
      const allIslands = Array.from(document.querySelectorAll('astro-island[client="load"]'));
      let cursor = heading.nextElementSibling;
      while (cursor && cursor.tagName !== 'H2') {
        if (cursor.matches('astro-island[client="load"]')) {
          islands.push(allIslands.indexOf(cursor));
        }
        cursor = cursor.nextElementSibling;
      }
      return {
        label: heading.textContent?.trim() ?? '',
        islandIndexes: islands,
      };
    });
  });

  const reactGroup = islandGroups.find((group) => group.label === 'WasmFlow React');
  const svelteGroup = islandGroups.find((group) => group.label === 'WasmFlow Svelte');
  expect(reactGroup?.islandIndexes.length).toBeGreaterThanOrEqual(2);
  expect(svelteGroup?.islandIndexes.length).toBeGreaterThanOrEqual(2);

  for (const index of [...(reactGroup?.islandIndexes ?? []), ...(svelteGroup?.islandIndexes ?? [])]) {
    const island = hydratedIslands.nth(index);
    const nodes = island.locator('.wasm-flow__node');
    const edgePaths = island.locator('path.wasm-flow__edge-path');

    await expect
      .poll(async () => nodes.count())
      .toBeGreaterThan(0);

    await expect
      .poll(async () => {
        const count = await nodes.count();
        for (let i = 0; i < count; i += 1) {
          const box = await nodes.nth(i).boundingBox();
          if (!box || box.width <= 0 || box.height <= 0) {
            return false;
          }
        }
        return count > 0;
      })
      .toBe(true);

    await expect
      .poll(async () => {
        const metrics = await edgePaths.evaluateAll((elements) =>
          elements.map((el) => {
            const path = el as SVGPathElement;
            const d = (path.getAttribute('d') ?? '').trim();
            const bbox = path.getBBox();
            return d.length > 0 && (bbox.width > 0 || bbox.height > 0);
          }),
        );
        return metrics.length > 0 && metrics.every(Boolean);
      })
      .toBe(true);
  }
});
