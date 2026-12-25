import { expect, test, type ConsoleMessage } from '@playwright/test';

let errors: string[] = [];

test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (err: Error) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() === 'error') {
      const url = msg.location().url;
      errors.push(`console.error: ${msg.text()}${url ? ` (${url})` : ''}`);
    }
  });
});

test.afterEach(() => {
  expect(errors, `Unexpected browser errors:\n${errors.join('\n')}`).toEqual([]);
});

test('ResizeObserver measures real node dimensions and SVG edges render non-zero geometry', async ({ page }) => {
  await page.goto('/#Basic');

  const nodes = page.locator('.wasm-flow__node');
  await expect(nodes).toHaveCount(4);

  await expect
    .poll(async () => {
      const count = await nodes.count();
      if (count !== 4) {
        return false;
      }
      for (let i = 0; i < count; i += 1) {
        const box = await nodes.nth(i).boundingBox();
        if (!box || box.width <= 0 || box.height <= 0) {
          return false;
        }
      }
      return true;
    })
    .toBe(true);

  const edgePaths = page.locator('path.wasm-flow__edge-path');
  await expect(edgePaths).toHaveCount(2);

  await expect
    .poll(async () => {
      const metrics = await edgePaths.evaluateAll((elements) =>
        elements.map((el) => {
          const path = el as SVGPathElement;
          const d = (path.getAttribute('d') ?? '').trim();
          const bbox = path.getBBox();
          return {
            hasD: d.length > 0,
            nonZeroBox: bbox.width > 0 || bbox.height > 0,
          };
        }),
      );
      return metrics.length === 2 && metrics.every((m) => m.hasD && m.nonZeroBox);
    })
    .toBe(true);
});

test('computed CSS from flat .wasm-flow stylesheets applies properly', async ({ page }) => {
  await page.goto('/#Basic');

  const node = page.locator('.wasm-flow__node[data-id="1"]');
  const viewport = page.locator('.wasm-flow__viewport');
  const pane = page.locator('.wasm-flow__pane');

  await expect(node).toBeVisible();
  await expect(viewport).toBeAttached();
  await expect(pane).toBeAttached();

  const styles = await page.evaluate(() => {
    const nodeEl = document.querySelector('.wasm-flow__node[data-id="1"]');
    const viewportEl = document.querySelector('.wasm-flow__viewport');
    const paneEl = document.querySelector('.wasm-flow__pane');
    const handleEl = document.querySelector('.wasm-flow__handle');

    if (!nodeEl || !viewportEl || !paneEl) {
      return null;
    }

    const nodeStyle = getComputedStyle(nodeEl);
    const viewportStyle = getComputedStyle(viewportEl);
    const paneStyle = getComputedStyle(paneEl);
    const handleStyle = handleEl ? getComputedStyle(handleEl) : null;

    return {
      nodePosition: nodeStyle.position,
      nodeBoxSizing: nodeStyle.boxSizing,
      viewportTransform: viewportStyle.transform,
      viewportTransformOrigin: viewportStyle.transformOrigin,
      panePosition: paneStyle.position,
      paneZIndex: paneStyle.zIndex,
      handlePosition: handleStyle?.position ?? null,
    };
  });

  expect(styles).not.toBeNull();
  expect(styles?.nodePosition).toBe('absolute');
  expect(styles?.nodeBoxSizing).toBe('border-box');
  expect(styles?.viewportTransform).toMatch(/^matrix(?:3d)?\(/);
  expect(styles?.viewportTransformOrigin).toBe('0px 0px');
  expect(styles?.panePosition).toBe('absolute');
  expect(Number(styles?.paneZIndex)).toBeGreaterThanOrEqual(1);
  expect(styles?.handlePosition).toBe('absolute');
});

test('dark mode toggle updates .wasm-flow theme class and color-scheme', async ({ page }) => {
  await page.goto('/#Basic');

  const app = page.locator('.app');
  const flow = page.locator('.wasm-flow');
  await expect(flow).toBeVisible();
  await expect(app).toHaveClass(/\blight\b/);
  await expect(flow).toHaveClass(/\blight\b/);

  const lightStyles = await flow.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      colorScheme: cs.colorScheme,
      backgroundColor: cs.backgroundColor,
    };
  });
  expect(lightStyles.colorScheme).toContain('light');

  await page.getByRole('button', { name: 'Dark Mode' }).click();

  await expect(page.getByRole('button', { name: 'Light Mode' })).toBeVisible();
  await expect(app).toHaveClass(/\bdark\b/);
  await expect(flow).toHaveClass(/\bdark\b/);

  await expect
    .poll(async () =>
      flow.evaluate((el) => {
        const cs = getComputedStyle(el);
        return cs.colorScheme;
      }),
    )
    .toContain('dark');

  const darkBg = await flow.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(darkBg).not.toBe(lightStyles.backgroundColor);
});
