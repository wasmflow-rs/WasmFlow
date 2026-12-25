import { expect, test, type ConsoleMessage, type Locator } from '@playwright/test';

interface TransformMatrix {
  tx: number;
  ty: number;
  scale: number;
}

function parseMatrix(transform: string): TransformMatrix {
  const match = transform.match(/^matrix\(([^)]+)\)$/);
  if (!match) {
    throw new Error(`Expected 2D CSS matrix transform, got: "${transform}"`);
  }
  const values = match[1].split(',').map((part) => Number.parseFloat(part.trim()));
  if (values.length !== 6 || values.some((v) => Number.isNaN(v))) {
    throw new Error(`Invalid CSS matrix values in: "${transform}"`);
  }
  return {
    scale: values[0],
    tx: values[4],
    ty: values[5],
  };
}

async function readTransform(locator: Locator): Promise<TransformMatrix> {
  const raw = await locator.evaluate((el) => getComputedStyle(el).transform);
  return parseMatrix(raw);
}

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

test('Basic demo measures real node bounds and renders SVG edges', async ({ page }) => {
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
          return d.length > 0 && (bbox.width > 0 || bbox.height > 0);
        }),
      );
      return metrics.length === 2 && metrics.every(Boolean);
    })
    .toBe(true);
});

test('Basic demo node drag updates node transform', async ({ page }) => {
  await page.goto('/#Basic');

  const node2 = page.locator('.wasm-flow__node[data-id="2"]');
  await expect(node2).toBeVisible();

  const beforeBox = await node2.boundingBox();
  expect(beforeBox).not.toBeNull();
  const beforeTransform = await readTransform(node2);

  const startX = beforeBox!.x + beforeBox!.width / 2;
  const startY = beforeBox!.y + beforeBox!.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 80, startY + 50, { steps: 10 });
  await page.mouse.up();

  await expect
    .poll(async () => {
      const current = await readTransform(node2);
      return (
        Math.abs(current.tx - beforeTransform.tx) > 10 &&
        Math.abs(current.ty - beforeTransform.ty) > 10
      );
    })
    .toBe(true);
});

test('Basic demo mouse wheel zooms viewport', async ({ page }) => {
  await page.goto('/#Basic');

  const pane = page.locator('.wasm-flow__pane');
  const viewport = page.locator('.wasm-flow__viewport');

  await expect(page.locator('.wasm-flow__node[data-id="1"]')).toBeVisible();
  await expect(pane).toBeVisible();

  const paneBox = await pane.boundingBox();
  expect(paneBox).not.toBeNull();
  const beforeZoom = await readTransform(viewport);

  await page.mouse.move(paneBox!.x + 80, paneBox!.y + 80);
  await page.mouse.wheel(0, -300);

  await expect
    .poll(async () => {
      const zoomed = await readTransform(viewport);
      return zoomed.scale > beforeZoom.scale;
    })
    .toBe(true);
});

test('CustomNode color picker updates label and flow background color', async ({ page }) => {
  await page.goto('/#CustomNode');

  const node2 = page.locator('.wasm-flow__node[data-id="2"]');
  const colorInput = node2.locator('input[type="color"]');
  const flow = page.locator('.wasm-flow');

  await expect(colorInput).toBeVisible();
  await colorInput.fill('#ff5500');

  await expect(node2).toContainText('#ff5500');
  await expect
    .poll(async () => flow.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(255, 85, 0)');
});

test('RGBFlow slider updates channel value and mixed output swatch', async ({ page }) => {
  await page.goto('/#RGBFlow');

  const redNode = page.locator('.wasm-flow__node[data-id="1"]');
  const redSlider = redNode.locator('input[type="range"]');
  const outputSwatch = page.locator('.wasm-flow__node[data-id="4"] .rgb-output');

  await expect(redSlider).toBeVisible();
  await expect(outputSwatch).toContainText('rgb(100, 150, 200)');

  await redSlider.fill('220');

  await expect(redNode).toContainText('220');
  await expect(outputSwatch).toContainText('rgb(220, 150, 200)');
  await expect
    .poll(async () => outputSwatch.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(220, 150, 200)');
});

test('Layouting demo renders graph and switches between LR and TB layouts', async ({ page }) => {
  await page.goto('/#Layouting');

  const nodes = page.locator('.wasm-flow__node');
  const edgePaths = page.locator('path.wasm-flow__edge-path');
  await expect(nodes).toHaveCount(11);
  await expect(edgePaths).toHaveCount(10);

  const node1 = page.locator('.wasm-flow__node[data-id="1"]');
  const node2d = page.locator('.wasm-flow__node[data-id="2d"]');
  await expect(node1).toBeVisible();
  await expect(node2d).toBeVisible();

  const before1 = await readTransform(node1);
  const before2d = await readTransform(node2d);

  await page.getByRole('button', { name: 'Vertical (TB)' }).click();

  await expect
    .poll(async () => {
      const after1 = await readTransform(node1);
      const after2d = await readTransform(node2d);
      const moved1 = Math.hypot(after1.tx - before1.tx, after1.ty - before1.ty);
      const moved2d = Math.hypot(after2d.tx - before2d.tx, after2d.ty - before2d.ty);
      return moved1 > 10 || moved2d > 10;
    })
    .toBe(true);

  const edgeDValues = await edgePaths.evaluateAll((elements) =>
    elements.map((el) => (el.getAttribute('d') ?? '').trim().length),
  );
  for (const len of edgeDValues) {
    expect(len).toBeGreaterThan(0);
  }
});
