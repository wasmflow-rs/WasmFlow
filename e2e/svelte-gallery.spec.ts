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

test('overview demo measures real node bounds and renders SVG edges', async ({ page }) => {
  await page.goto('/#overview');

  const nodes = page.locator('.wasm-flow__node');
  // Overview defines 9 nodes with id="hideunhide" initially hidden.
  await expect(nodes).toHaveCount(8);

  await expect
    .poll(async () => {
      const count = await nodes.count();
      if (count !== 8) {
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
  await expect(edgePaths).toHaveCount(3);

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
      return metrics.length === 3 && metrics.every(Boolean);
    })
    .toBe(true);
});

test('overview node drag moves DOM transform and mouse wheel zooms viewport', async ({ page }) => {
  await page.goto('/#overview');

  const node1 = page.locator('.wasm-flow__node[data-id="1"]');
  const pane = page.locator('.wasm-flow__pane');
  const viewport = page.locator('.wasm-flow__viewport');

  await expect(node1).toBeVisible();
  await expect(pane).toBeVisible();

  const beforeBox = await node1.boundingBox();
  expect(beforeBox).not.toBeNull();
  const beforeTransform = await readTransform(node1);

  const startX = beforeBox!.x + beforeBox!.width / 2;
  const startY = beforeBox!.y + beforeBox!.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 80, startY + 50, { steps: 10 });
  await page.mouse.up();

  await expect
    .poll(async () => {
      const current = await readTransform(node1);
      return (
        Math.abs(current.tx - beforeTransform.tx) > 10 &&
        Math.abs(current.ty - beforeTransform.ty) > 10
      );
    })
    .toBe(true);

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

test('dagre layout demo renders graph and switches between TB and LR directions', async ({ page }) => {
  await page.goto('/#dagre');

  const nodes = page.locator('.wasm-flow__node');
  const edgePaths = page.locator('path.wasm-flow__edge-path');
  await expect(nodes).toHaveCount(11);
  await expect(edgePaths).toHaveCount(9);

  const node1 = page.locator('.wasm-flow__node[data-id="1"]');
  const node2d = page.locator('.wasm-flow__node[data-id="2d"]');
  await expect(node1).toBeVisible();
  await expect(node2d).toBeVisible();

  const before1 = await readTransform(node1);
  const before2d = await readTransform(node2d);

  await page.getByRole('button', { name: 'Horizontal (LR)' }).click();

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

test('subflows demo renders nested parent-child nodes and edges', async ({ page }) => {
  await page.goto('/#subflows');

  const parent4 = page.locator('.wasm-flow__node[data-id="4"]');
  const child4a = page.locator('.wasm-flow__node[data-id="4a"]');
  const parent5 = page.locator('.wasm-flow__node[data-id="5"]');
  const child5a = page.locator('.wasm-flow__node[data-id="5a"]');
  const edgePaths = page.locator('path.wasm-flow__edge-path');

  await expect(parent4).toBeVisible();
  await expect(child4a).toBeVisible();
  await expect(parent5).toBeVisible();
  await expect(child5a).toBeVisible();
  await expect(edgePaths).toHaveCount(7);

  const parent4Box = await parent4.boundingBox();
  const child4aBox = await child4a.boundingBox();
  const parent5Box = await parent5.boundingBox();
  const child5aBox = await child5a.boundingBox();
  expect(parent4Box).not.toBeNull();
  expect(child4aBox).not.toBeNull();
  expect(parent5Box).not.toBeNull();
  expect(child5aBox).not.toBeNull();

  expect(parent4Box!.width).toBeGreaterThan(0);
  expect(parent4Box!.height).toBeGreaterThan(0);
  expect(child4aBox!.width).toBeGreaterThan(0);
  expect(child4aBox!.height).toBeGreaterThan(0);
  // Node 4a has extent [[0, 0], [100, 100]] and default width 150px, so clampPosition clamps its left edge to x = -50 relative to parent 4.
  expect(child4aBox!.x).toBeLessThanOrEqual(parent4Box!.x + 2);
  expect(child4aBox!.y).toBeGreaterThanOrEqual(parent4Box!.y - 2);
  // Node 5a uses extent: 'parent', so it stays strictly inside parent 5.
  expect(child5aBox!.x).toBeGreaterThanOrEqual(parent5Box!.x - 2);
  expect(child5aBox!.y).toBeGreaterThanOrEqual(parent5Box!.y - 2);
  expect(child5aBox!.x + child5aBox!.width).toBeLessThanOrEqual(parent5Box!.x + parent5Box!.width + 2);
  expect(child5aBox!.y + child5aBox!.height).toBeLessThanOrEqual(parent5Box!.y + parent5Box!.height + 2);

  const edgeDValues = await edgePaths.evaluateAll((elements) =>
    elements.map((el) => (el.getAttribute('d') ?? '').trim().length),
  );
  for (const len of edgeDValues) {
    expect(len).toBeGreaterThan(0);
  }
});

test('shadow-dom demo mounts SvelteFlow inside open shadowRoot and handles node click', async ({ page }) => {
  await page.goto('/#shadow-dom');

  const nodeA = page.locator('.wasm-flow__node[data-id="a"]');
  await expect(nodeA).toBeVisible();

  const shadowCheck = await page.evaluate(() => {
    const host = document.querySelector('.shadow-host');
    const sr = host?.shadowRoot;
    if (!sr) {
      return null;
    }
    const a = sr.querySelector('.wasm-flow__node[data-id="a"]');
    const b = sr.querySelector('.wasm-flow__node[data-id="b"]');
    const edge = sr.querySelector('path.wasm-flow__edge-path');
    const rectA = a?.getBoundingClientRect();
    return {
      hasShadowRoot: true,
      hasNodeA: Boolean(a),
      hasNodeB: Boolean(b),
      edgeDLength: (edge?.getAttribute('d') ?? '').trim().length,
      widthA: rectA?.width ?? 0,
      heightA: rectA?.height ?? 0,
    };
  });

  expect(shadowCheck).not.toBeNull();
  expect(shadowCheck?.hasShadowRoot).toBe(true);
  expect(shadowCheck?.hasNodeA).toBe(true);
  expect(shadowCheck?.hasNodeB).toBe(true);
  expect(shadowCheck?.edgeDLength).toBeGreaterThan(0);
  expect(shadowCheck?.widthA).toBeGreaterThan(0);
  expect(shadowCheck?.heightA).toBeGreaterThan(0);

  await nodeA.click();
  await expect(page.locator('[data-testid="last-click"]')).toHaveText('Last click: Node a');
});
