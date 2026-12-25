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

test('node drag on #Basic updates node transform and recalculates connected SVG edge path', async ({ page }) => {
  await page.goto('/#Basic');

  const node2 = page.locator('.wasm-flow__node[data-id="2"]');
  const edgePath = page.locator('[data-testid="wf__edge-e1-2"] path.wasm-flow__edge-path');

  await expect(node2).toBeVisible();
  await expect(edgePath).toBeAttached();

  await expect
    .poll(async () => ((await edgePath.getAttribute('d')) ?? '').trim().length)
    .toBeGreaterThan(0);

  const beforeBox = await node2.boundingBox();
  expect(beforeBox).not.toBeNull();
  const beforeTransform = await readTransform(node2);
  const beforeD = ((await edgePath.getAttribute('d')) ?? '').trim();

  const startX = beforeBox!.x + beforeBox!.width / 2;
  const startY = beforeBox!.y + beforeBox!.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 90, startY + 60, { steps: 10 });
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

  await expect
    .poll(async () => ((await edgePath.getAttribute('d')) ?? '').trim())
    .not.toBe(beforeD);
});

test('pane drag pans and mouse wheel zooms .wasm-flow__viewport', async ({ page }) => {
  await page.goto('/#Basic');

  const pane = page.locator('.wasm-flow__pane');
  const viewport = page.locator('.wasm-flow__viewport');

  await expect(page.locator('.wasm-flow__node[data-id="1"]')).toBeVisible();
  await expect(pane).toBeVisible();

  const paneBox = await pane.boundingBox();
  expect(paneBox).not.toBeNull();

  const initial = await readTransform(viewport);

  // Use the top-left padding area left open by #Basic fitViewOptions.
  const startX = paneBox!.x + paneBox!.width * 0.25;
  const startY = paneBox!.y + 35;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 100, startY + 70, { steps: 10 });
  await page.mouse.up();

  let afterPan = initial;
  await expect
    .poll(async () => {
      afterPan = await readTransform(viewport);
      return afterPan.tx - initial.tx > 20 && afterPan.ty - initial.ty > 20;
    })
    .toBe(true);

  await page.mouse.move(startX + 100, startY + 70);
  await page.mouse.wheel(0, -300);

  await expect
    .poll(async () => {
      const zoomed = await readTransform(viewport);
      return zoomed.scale > afterPan.scale;
    })
    .toBe(true);
});

test('Controls buttons zoom in, zoom out, and fit view', async ({ page }) => {
  await page.goto('/#Basic');

  const viewport = page.locator('.wasm-flow__viewport');
  const controls = page.locator('[data-testid="wf__controls"]');

  await expect(page.locator('.wasm-flow__node[data-id="1"]')).toBeVisible();
  await expect(controls).toBeVisible();

  // Let initial fitView settle before capturing the baseline viewport matrix.
  let previous = await readTransform(viewport);
  await expect
    .poll(async () => {
      const current = await readTransform(viewport);
      const stable =
        Math.abs(current.scale - previous.scale) < 0.001 &&
        Math.abs(current.tx - previous.tx) < 0.5 &&
        Math.abs(current.ty - previous.ty) < 0.5;
      previous = current;
      return stable;
    })
    .toBe(true);
  const initial = previous;

  await controls.getByRole('button', { name: 'Zoom In' }).click();
  let zoomedIn = initial;
  await expect
    .poll(async () => {
      zoomedIn = await readTransform(viewport);
      return zoomedIn.scale > initial.scale + 0.05;
    })
    .toBe(true);

  await controls.getByRole('button', { name: 'Zoom Out' }).click();
  await controls.getByRole('button', { name: 'Zoom Out' }).click();
  await expect
    .poll(async () => {
      const zoomedOut = await readTransform(viewport);
      return zoomedOut.scale < zoomedIn.scale - 0.05;
    })
    .toBe(true);

  await controls.getByRole('button', { name: 'Fit View' }).click();
  await expect
    .poll(async () => {
      const fitted = await readTransform(viewport);
      return Math.abs(fitted.scale - initial.scale) < 0.08;
    })
    .toBe(true);
});

test('MiniMap renders SVG rect nodes and non-empty mask path', async ({ page }) => {
  await page.goto('/#Overview');

  const minimapSvg = page.locator('[data-testid="wf__minimap"] svg.wasm-flow__minimap-svg');
  await expect(minimapSvg).toBeVisible();

  const minimapNodes = minimapSvg.locator('rect.wasm-flow__minimap-node');
  await expect
    .poll(async () => minimapNodes.count())
    .toBeGreaterThanOrEqual(7);

  const rectSizes = await minimapNodes.evaluateAll((elements) =>
    elements.map((el) => ({
      width: Number.parseFloat(el.getAttribute('width') ?? '0'),
      height: Number.parseFloat(el.getAttribute('height') ?? '0'),
    })),
  );
  for (const rect of rectSizes) {
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBeGreaterThan(0);
  }

  const maskPath = minimapSvg.locator('path.wasm-flow__minimap-mask');
  await expect(maskPath).toBeAttached();
  await expect
    .poll(async () => ((await maskPath.getAttribute('d')) ?? '').trim().length)
    .toBeGreaterThan(0);
});

test('NodeResizer demo handle drag resizes node box', async ({ page }) => {
  await page.goto('/#NodeResizer');

  // Node 6 uses an always-visible horizontal bottom-right handle with minWidth=100, maxWidth=500.
  const node = page.locator('.wasm-flow__node[data-id="6"]');
  const handle = node.locator('.wasm-flow__resize-control.handle.bottom.right');

  await expect(node).toBeVisible();
  await expect(handle).toBeVisible();

  const beforeNodeBox = await node.boundingBox();
  const handleBox = await handle.boundingBox();
  expect(beforeNodeBox).not.toBeNull();
  expect(handleBox).not.toBeNull();

  const startX = handleBox!.x + handleBox!.width / 2;
  const startY = handleBox!.y + handleBox!.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 90, startY, { steps: 10 });
  await page.mouse.up();

  await expect
    .poll(async () => {
      const afterBox = await node.boundingBox();
      return (afterBox?.width ?? 0) - beforeNodeBox!.width;
    })
    .toBeGreaterThan(20);
});

test('Shadow DOM demo renders inside real shadowRoot and handles clicks', async ({ page }) => {
  await page.goto('/#ShadowDom');

  const nodeA = page.locator('.wasm-flow__node[data-id="a"]');
  await expect(nodeA).toBeVisible();

  const shadowCheck = await page.evaluate(() => {
    const candidates = Array.from(document.querySelectorAll('*'));
    for (const el of candidates) {
      const sr = el.shadowRoot;
      if (!sr) {
        continue;
      }
      const node = sr.querySelector('.wasm-flow__node[data-id="a"]');
      if (node) {
        const rect = node.getBoundingClientRect();
        return {
          foundShadowRoot: true,
          hasStyleTag: Boolean(sr.querySelector('style[data-wf-shadow-styles="true"]')),
          width: rect.width,
          height: rect.height,
        };
      }
    }
    return null;
  });

  expect(shadowCheck).not.toBeNull();
  expect(shadowCheck?.foundShadowRoot).toBe(true);
  expect(shadowCheck?.hasStyleTag).toBe(true);
  expect(shadowCheck?.width).toBeGreaterThan(0);
  expect(shadowCheck?.height).toBeGreaterThan(0);

  await nodeA.click();
  await expect(page.locator('[data-testid="last-click"]')).toHaveText('Last click: Node a');
});
