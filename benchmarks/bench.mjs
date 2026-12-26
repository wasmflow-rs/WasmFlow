import { existsSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { initSync as initPkgSync } from '../packages/system/pkg/wasmflow_wasm.js';

const ROOT_DIR = resolve(dirname(new URL(import.meta.url).pathname), '..');
const SYSTEM_DIST_DIR = resolve(ROOT_DIR, 'packages/system/dist');
const WASM_PATH = resolve(ROOT_DIR, 'packages/system/pkg/wasmflow_wasm_bg.wasm');

// packages/system is compiled with moduleResolution: "bundler" (extensionless relative imports).
// Resolve .js / /index.js inside packages/system/dist when running directly under Node ESM.
if (typeof registerHooks === 'function') {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        context.parentURL &&
        context.parentURL.startsWith('file://')
      ) {
        const parentDir = dirname(new URL(context.parentURL).pathname);
        if (parentDir.startsWith(SYSTEM_DIST_DIR)) {
          const base = resolve(parentDir, specifier);
          const isDir = existsSync(base) && statSync(base).isDirectory();
          if (isDir && existsSync(resolve(base, 'index.js'))) {
            return nextResolve(`${specifier}/index.js`, context);
          }
          if (!existsSync(base) && existsSync(`${base}.js`)) {
            return nextResolve(`${specifier}.js`, context);
          }
        }
      }
      return nextResolve(specifier, context);
    },
  });
}

const {
  WasmFlowEngine,
  getBezierPath,
  getBezierPathsBatch,
  getSmoothStepPath,
  getSmoothStepPathsBatch,
  initWasmSync,
  PositionCode,
} = await import('../packages/system/dist/index.js');

const NODE_SIZES = [1_000, 5_000, 10_000];
const FRAMES = 60;
const VIEWPORT_W = 1280;
const VIEWPORT_H = 720;
const MINIMAP_W = 200;
const MINIMAP_H = 150;
const MINIMAP_OFFSET_SCALE = 5;
const SPACING_X = 240;
const SPACING_Y = 140;
const NODE_W = 180;
const NODE_H = 72;
const PARENT_W = 220;
const PARENT_H = 120;
const CHILD_W = 160;
const CHILD_H = 56;
const SELECTED_NODE_Z = 1000;

const OUTPUT_JSON = process.argv.includes('--json');

// ---------------------------------------------------------------------------
// Graph & viewport fixture generators (matching crates/wasmflow-core/examples/bench.rs)
// ---------------------------------------------------------------------------

function defaultHandles(width, height) {
  return [
    { id: 't', x: width * 0.5, y: 0, position: 'top', type: 'target', width: 8, height: 8 },
    { id: 's', x: width * 0.5, y: height, position: 'bottom', type: 'source', width: 8, height: 8 },
  ];
}

function buildGraph(nodeCount) {
  const cols = Math.ceil(Math.sqrt(nodeCount));
  const rows = Math.ceil(nodeCount / cols);
  const nodes = new Array(nodeCount);
  let subflowChildren = 0;

  for (let i = 0; i < nodeCount; i += 1) {
    const isParent = i % 10 === 0 && i + 9 < nodeCount;
    const isChild = i % 10 === 9;
    let width;
    let height;
    let position;
    let parentId;

    if (isChild) {
      subflowChildren += 1;
      const parentIdx = Math.floor(i / 10) * 10;
      width = CHILD_W;
      height = CHILD_H;
      position = { x: 20, y: 32 };
      parentId = `node-${parentIdx}`;
    } else {
      const col = i % cols;
      const row = Math.floor(i / cols);
      width = isParent ? PARENT_W : NODE_W;
      height = isParent ? PARENT_H : NODE_H;
      position = { x: col * SPACING_X, y: row * SPACING_Y };
    }

    const node = {
      id: `node-${i}`,
      type: isParent ? 'group' : 'default',
      position,
      width,
      height,
      measured: { width, height },
      handles: defaultHandles(width, height),
      data: {},
    };
    if (parentId !== undefined) {
      node.parentId = parentId;
    }
    nodes[i] = node;
  }

  const targetEdges = Math.floor((nodeCount * 3) / 2);
  const edges = [];

  for (let i = 0; i < nodeCount && edges.length < targetEdges; i += 1) {
    const col = i % cols;
    if (col + 1 < cols && i + 1 < nodeCount) {
      const idx = edges.length;
      edges.push({
        id: `edge-${idx}`,
        type: idx % 2 === 0 ? 'default' : 'smoothstep',
        source: `node-${i}`,
        target: `node-${i + 1}`,
        sourceHandle: 's',
        targetHandle: 't',
      });
    }
  }

  for (let i = 0; i < nodeCount && edges.length < targetEdges; i += 1) {
    if (i + cols < nodeCount) {
      const idx = edges.length;
      edges.push({
        id: `edge-${idx}`,
        type: idx % 2 === 0 ? 'default' : 'smoothstep',
        source: `node-${i}`,
        target: `node-${i + cols}`,
        sourceHandle: 's',
        targetHandle: 't',
      });
    }
  }

  let k = 0;
  while (edges.length < targetEdges) {
    const src = k % nodeCount;
    let tgt = (k * 7 + 13) % nodeCount;
    if (src === tgt) {
      tgt = (tgt + 1) % nodeCount;
    }
    const idx = edges.length;
    edges.push({
      id: `edge-${idx}`,
      type: idx % 2 === 0 ? 'default' : 'smoothstep',
      source: `node-${src}`,
      target: `node-${tgt}`,
      sourceHandle: 's',
      targetHandle: 't',
    });
    k += 1;
  }

  return {
    nodes,
    edges,
    subflowChildren,
    totalW: cols * SPACING_X,
    totalH: rows * SPACING_Y,
  };
}

function buildPanViewports(totalW, totalH) {
  const viewports = new Array(FRAMES);
  for (let frame = 0; frame < FRAMES; frame += 1) {
    const t = frame / FRAMES;
    const angle = t * Math.PI * 2;
    const zoom = 1.0 + 0.25 * Math.sin(angle);
    const centerX = totalW * (0.5 + 0.35 * Math.sin(angle));
    const centerY = totalH * (0.5 + 0.35 * Math.sin(angle * 2));
    viewports[frame] = {
      x: VIEWPORT_W * 0.5 - centerX * zoom,
      y: VIEWPORT_H * 0.5 - centerY * zoom,
      zoom,
    };
  }
  return viewports;
}

function buildEdgeEndpoints(nodeLookup, edges) {
  const endpoints = [];
  for (const edge of edges) {
    const src = nodeLookup.get(edge.source);
    const tgt = nodeLookup.get(edge.target);
    if (!src || !tgt) {
      continue;
    }
    const srcW = src.measured.width ?? src.width ?? 0;
    const srcH = src.measured.height ?? src.height ?? 0;
    const tgtW = tgt.measured.width ?? tgt.width ?? 0;
    const tgtH = tgt.measured.height ?? tgt.height ?? 0;
    const srcPos = src.internals.positionAbsolute;
    const tgtPos = tgt.internals.positionAbsolute;
    const horizontal = Math.abs(tgtPos.x - srcPos.x) > Math.abs(tgtPos.y - srcPos.y);
    if (horizontal) {
      endpoints.push({
        sourceX: srcPos.x + srcW,
        sourceY: srcPos.y + srcH * 0.5,
        sourcePosition: 'right',
        targetX: tgtPos.x,
        targetY: tgtPos.y + tgtH * 0.5,
        targetPosition: 'left',
      });
    } else {
      endpoints.push({
        sourceX: srcPos.x + srcW * 0.5,
        sourceY: srcPos.y + srcH,
        sourcePosition: 'bottom',
        targetX: tgtPos.x + tgtW * 0.5,
        targetY: tgtPos.y,
        targetPosition: 'top',
      });
    }
  }
  return endpoints;
}

// ---------------------------------------------------------------------------
// Pure-JS O(N) baseline implementations (zero @xyflow/* imports)
// ---------------------------------------------------------------------------

function formatNum(v) {
  return v === 0 ? '0' : String(v);
}

function getNodeDims(node) {
  return {
    width: node.measured?.width ?? node.width ?? node.initialWidth ?? 0,
    height: node.measured?.height ?? node.height ?? node.initialHeight ?? 0,
  };
}

function getRectsOverlappingArea(ax, ay, aw, ah, bx, by, bw, bh) {
  const xOverlap = Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx));
  const yOverlap = Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));
  return Math.ceil(xOverlap * yOverlap);
}

function jsAdoptNodesAndEdges(nodes, edges) {
  const nodeLookup = new Map();
  const parentLookup = new Map();
  const byId = new Map();
  for (const node of nodes) {
    byId.set(node.id, node);
  }

  let nodesInitialized = nodes.length > 0;
  let hasSelectedNodes = false;

  const resolveNode = (userNode) => {
    const existing = nodeLookup.get(userNode.id);
    if (existing) {
      return existing;
    }

    const dims = getNodeDims(userNode);
    const origin = userNode.origin ?? [0, 0];
    let posX = userNode.position.x - dims.width * origin[0];
    let posY = userNode.position.y - dims.height * origin[1];
    let z = Number.isFinite(userNode.zIndex) ? userNode.zIndex : 0;

    if (userNode.selected) {
      z += SELECTED_NODE_Z;
      hasSelectedNodes = true;
    }

    if (userNode.parentId) {
      const parentUser = byId.get(userNode.parentId);
      if (parentUser) {
        const parentInternal = resolveNode(parentUser);
        const parentPos = parentInternal.internals.positionAbsolute;
        posX += parentPos.x;
        posY += parentPos.y;
        z = Math.max(z, parentInternal.internals.z + 1);

        let siblings = parentLookup.get(userNode.parentId);
        if (!siblings) {
          siblings = new Map();
          parentLookup.set(userNode.parentId, siblings);
        }
        parentInternal.internals.isParent = true;
        const internal = createInternal(userNode, posX, posY, z);
        nodeLookup.set(userNode.id, internal);
        siblings.set(userNode.id, internal);
        return internal;
      }
    }

    const internal = createInternal(userNode, posX, posY, z);
    nodeLookup.set(userNode.id, internal);
    return internal;
  };

  const createInternal = (userNode, posX, posY, z) => {
    if (!userNode.hidden && (!userNode.measured?.width || !userNode.measured?.height)) {
      nodesInitialized = false;
    }

    let handleBounds;
    if (userNode.handles) {
      const source = [];
      const target = [];
      for (const h of userNode.handles) {
        const bound = {
          id: h.id,
          nodeId: userNode.id,
          x: h.x,
          y: h.y,
          position: h.position,
          type: h.type,
          width: h.width ?? 1,
          height: h.height ?? 1,
        };
        if (h.type === 'source') {
          source.push(bound);
        } else {
          target.push(bound);
        }
      }
      handleBounds = { source, target };
    }

    return {
      ...userNode,
      measured: {
        width: userNode.measured?.width,
        height: userNode.measured?.height,
      },
      internals: {
        positionAbsolute: { x: posX, y: posY },
        z,
        handleBounds,
        isParent: false,
        userNode,
      },
    };
  };

  for (const node of nodes) {
    resolveNode(node);
  }

  const edgeLookup = new Map();
  const connectionLookup = new Map();
  const addConnection = (key, connection) => {
    let map = connectionLookup.get(key);
    if (!map) {
      map = new Map();
      connectionLookup.set(key, map);
    }
    map.set(`${connection.source}-${connection.sourceHandle ?? null}-${connection.target}-${connection.targetHandle ?? null}`, connection);
  };

  for (const edge of edges) {
    edgeLookup.set(edge.id, edge);
    const conn = {
      edgeId: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
    };
    addConnection(`${edge.source}-source`, conn);
    addConnection(`${edge.target}-target`, conn);
    if (edge.sourceHandle) {
      addConnection(`${edge.source}-source-${edge.sourceHandle}`, conn);
    }
    if (edge.targetHandle) {
      addConnection(`${edge.target}-target-${edge.targetHandle}`, conn);
    }
  }

  return { nodeLookup, parentLookup, edgeLookup, connectionLookup, nodesInitialized, hasSelectedNodes };
}

function jsGetNodesInside(nodeLookup, rect, transform, partially = true, excludeNonSelectable = false) {
  const paneX = (rect.x - transform[0]) / transform[2];
  const paneY = (rect.y - transform[1]) / transform[2];
  const paneW = rect.width / transform[2];
  const paneH = rect.height / transform[2];
  const visible = [];

  for (const node of nodeLookup.values()) {
    if (node.hidden || (excludeNonSelectable && node.selectable === false)) {
      continue;
    }
    const dims = getNodeDims(node);
    const pos = node.internals.positionAbsolute;
    const overlapping = getRectsOverlappingArea(paneX, paneY, paneW, paneH, pos.x, pos.y, dims.width, dims.height);
    const area = dims.width * dims.height;
    const forceInitialRender = node.internals.handleBounds === undefined;
    if (forceInitialRender || (partially && overlapping > 0) || overlapping >= area || node.dragging) {
      visible.push(node.id);
    }
  }

  return visible;
}

function jsGetVisibleEdgeIds(edges, nodeLookup, width, height, transform) {
  const viewX = -transform[0] / transform[2];
  const viewY = -transform[1] / transform[2];
  const viewW = width / transform[2];
  const viewH = height / transform[2];
  const visible = [];

  for (const edge of edges) {
    if (edge.hidden) {
      continue;
    }
    const src = nodeLookup.get(edge.source);
    const tgt = nodeLookup.get(edge.target);
    if (!src || !tgt || src.hidden || tgt.hidden) {
      continue;
    }
    const srcDims = getNodeDims(src);
    const tgtDims = getNodeDims(tgt);
    const srcPos = src.internals.positionAbsolute;
    const tgtPos = tgt.internals.positionAbsolute;
    const minX = Math.min(srcPos.x, tgtPos.x);
    const minY = Math.min(srcPos.y, tgtPos.y);
    let maxX = Math.max(srcPos.x + srcDims.width, tgtPos.x + tgtDims.width);
    let maxY = Math.max(srcPos.y + srcDims.height, tgtPos.y + tgtDims.height);
    if (minX === maxX) {
      maxX += 1;
    }
    if (minY === maxY) {
      maxY += 1;
    }
    if (getRectsOverlappingArea(viewX, viewY, viewW, viewH, minX, minY, maxX - minX, maxY - minY) > 0) {
      visible.push(edge.id);
    }
  }

  return visible;
}

function calculateControlOffset(distance, curvature) {
  return distance >= 0 ? 0.5 * distance : curvature * 25 * Math.sqrt(-distance);
}

function getControlWithCurvature(pos, x1, y1, x2, y2, curvature) {
  switch (pos) {
    case 'left':
      return [x1 - calculateControlOffset(x1 - x2, curvature), y1];
    case 'right':
      return [x1 + calculateControlOffset(x2 - x1, curvature), y1];
    case 'top':
      return [x1, y1 - calculateControlOffset(y1 - y2, curvature)];
    default:
      return [x1, y1 + calculateControlOffset(y2 - y1, curvature)];
  }
}

function jsGetBezierPath({
  sourceX,
  sourceY,
  sourcePosition = 'bottom',
  targetX,
  targetY,
  targetPosition = 'top',
  curvature = 0.25,
}) {
  const [scx, scy] = getControlWithCurvature(sourcePosition, sourceX, sourceY, targetX, targetY, curvature);
  const [tcx, tcy] = getControlWithCurvature(targetPosition, targetX, targetY, sourceX, sourceY, curvature);
  const labelX = sourceX * 0.125 + scx * 0.375 + tcx * 0.375 + targetX * 0.125;
  const labelY = sourceY * 0.125 + scy * 0.375 + tcy * 0.375 + targetY * 0.125;
  const offsetX = Math.abs(labelX - sourceX);
  const offsetY = Math.abs(labelY - sourceY);
  const path = `M${formatNum(sourceX)},${formatNum(sourceY)} C${formatNum(scx)},${formatNum(scy)} ${formatNum(tcx)},${formatNum(tcy)} ${formatNum(targetX)},${formatNum(targetY)}`;
  return [path, labelX, labelY, offsetX, offsetY];
}

function positionDirection(pos) {
  switch (pos) {
    case 'left':
      return [-1, 0];
    case 'right':
      return [1, 0];
    case 'top':
      return [0, -1];
    default:
      return [0, 1];
  }
}

function jsGetSmoothStepPath({
  sourceX,
  sourceY,
  sourcePosition = 'bottom',
  targetX,
  targetY,
  targetPosition = 'top',
  borderRadius = 5,
  offset = 20,
  stepPosition = 0.5,
}) {
  const sDir = positionDirection(sourcePosition);
  const tDir = positionDirection(targetPosition);
  const sgx = sourceX + sDir[0] * offset;
  const sgy = sourceY + sDir[1] * offset;
  const tgx = targetX + tDir[0] * offset;
  const tgy = targetY + tDir[1] * offset;

  const isSourceHorizontal = sourcePosition === 'left' || sourcePosition === 'right';
  const dirX = isSourceHorizontal ? (sgx < tgx ? 1 : -1) : 0;
  const dirY = isSourceHorizontal ? 0 : sgy < tgy ? 1 : -1;
  const isHorizontal = dirX !== 0;
  const currDir = isHorizontal ? dirX : dirY;
  const sAxis = isHorizontal ? sDir[0] : sDir[1];
  const tAxis = isHorizontal ? tDir[0] : tDir[1];

  const defaultOffsetX = Math.abs(targetX - sourceX) / 2;
  const defaultOffsetY = Math.abs(targetY - sourceY) / 2;
  let centerX;
  let centerY;
  let midPoints;

  if (sAxis * tAxis === -1) {
    if (isHorizontal) {
      centerX = sgx + (tgx - sgx) * stepPosition;
      centerY = (sgy + tgy) / 2;
    } else {
      centerX = (sgx + tgx) / 2;
      centerY = sgy + (tgy - sgy) * stepPosition;
    }
    const verticalSplit = [
      { x: centerX, y: sgy },
      { x: centerX, y: tgy },
    ];
    const horizontalSplit = [
      { x: sgx, y: centerY },
      { x: tgx, y: centerY },
    ];
    midPoints =
      sAxis === currDir
        ? isHorizontal
          ? verticalSplit
          : horizontalSplit
        : isHorizontal
          ? horizontalSplit
          : verticalSplit;
  } else {
    const sourceTarget = { x: sgx, y: tgy };
    const targetSource = { x: tgx, y: sgy };
    let mid = isHorizontal
      ? sDir[0] === currDir
        ? targetSource
        : sourceTarget
      : sDir[1] === currDir
        ? sourceTarget
        : targetSource;

    if (sourcePosition !== targetPosition) {
      const tOppo = isHorizontal ? tDir[1] : tDir[0];
      const sameDir = sAxis === tOppo;
      const srcOppo = isHorizontal ? sgy : sgx;
      const tgtOppo = isHorizontal ? tgy : tgx;
      const flip =
        (sAxis === 1 && ((!sameDir && srcOppo > tgtOppo) || (sameDir && srcOppo < tgtOppo))) ||
        (sAxis !== 1 && ((!sameDir && srcOppo < tgtOppo) || (sameDir && srcOppo > tgtOppo)));
      if (flip) {
        mid = isHorizontal ? sourceTarget : targetSource;
      }
    }

    const maxXD = Math.max(Math.abs(sgx - mid.x), Math.abs(tgx - mid.x));
    const maxYD = Math.max(Math.abs(sgy - mid.y), Math.abs(tgy - mid.y));
    if (maxXD >= maxYD) {
      centerX = (sgx + tgx) / 2;
      centerY = mid.y;
    } else {
      centerX = mid.x;
      centerY = (sgy + tgy) / 2;
    }
    midPoints = [mid];
  }

  const candidates = [
    { x: sourceX, y: sourceY },
    { x: sgx, y: sgy },
    ...midPoints,
    { x: tgx, y: tgy },
    { x: targetX, y: targetY },
  ];
  const points = [];
  for (const pt of candidates) {
    if (points.length >= 2) {
      const a = points[points.length - 2];
      const b = points[points.length - 1];
      const between =
        (a.x === b.x && b.x === pt.x && (b.y - a.y) * (pt.y - b.y) >= 0) ||
        (a.y === b.y && b.y === pt.y && (b.x - a.x) * (pt.x - b.x) >= 0);
      if (between) {
        points.pop();
      }
    }
    points.push(pt);
  }

  let path = `M${formatNum(points[0].x)} ${formatNum(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    const distAB = Math.hypot(b.x - a.x, b.y - a.y);
    const distBC = Math.hypot(c.x - b.x, c.y - b.y);
    const bendSize = Math.min(distAB / 2, distBC / 2, borderRadius);
    if (bendSize <= 0 || (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) {
      path += `L${formatNum(b.x)} ${formatNum(b.y)}`;
    } else if (a.y === b.y) {
      const xDir = a.x < c.x ? -1 : 1;
      const yDir = a.y < c.y ? 1 : -1;
      path += `L ${formatNum(b.x + bendSize * xDir)},${formatNum(b.y)}Q ${formatNum(b.x)},${formatNum(b.y)} ${formatNum(b.x)},${formatNum(b.y + bendSize * yDir)}`;
    } else {
      const xDir = a.x < c.x ? 1 : -1;
      const yDir = a.y < c.y ? -1 : 1;
      path += `L ${formatNum(b.x)},${formatNum(b.y + bendSize * yDir)}Q ${formatNum(b.x)},${formatNum(b.y)} ${formatNum(b.x + bendSize * xDir)},${formatNum(b.y)}`;
    }
  }
  const last = points[points.length - 1];
  path += `L${formatNum(last.x)} ${formatNum(last.y)}`;
  return [path, centerX, centerY, defaultOffsetX, defaultOffsetY];
}

function jsComputeMiniMapLayout(nodeLookup, transform, flowSize, minimapSize, offsetScale) {
  const viewBb = {
    x: -transform[0] / transform[2],
    y: -transform[1] / transform[2],
    width: flowSize.width / transform[2],
    height: flowSize.height / transform[2],
  };

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let hasVisible = false;
  const nodes = [];

  for (const n of nodeLookup.values()) {
    if (n.hidden) {
      continue;
    }
    hasVisible = true;
    const dims = getNodeDims(n);
    const pos = n.internals.positionAbsolute;
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    maxX = Math.max(maxX, pos.x + dims.width);
    maxY = Math.max(maxY, pos.y + dims.height);
    nodes.push({
      id: n.id,
      x: pos.x,
      y: pos.y,
      width: dims.width,
      height: dims.height,
      selected: Boolean(n.selected),
      nodeType: n.type,
    });
  }

  const bx = hasVisible ? Math.min(minX, viewBb.x) : viewBb.x;
  const by = hasVisible ? Math.min(minY, viewBb.y) : viewBb.y;
  const bx2 = hasVisible ? Math.max(maxX, viewBb.x + viewBb.width) : viewBb.x + viewBb.width;
  const by2 = hasVisible ? Math.max(maxY, viewBb.y + viewBb.height) : viewBb.y + viewBb.height;
  const bw = bx2 - bx;
  const bh = by2 - by;

  const elemW = Math.max(minimapSize.width, 1);
  const elemH = Math.max(minimapSize.height, 1);
  const viewScale = Math.max(bw / elemW, bh / elemH, 0.001);
  const viewW = viewScale * elemW;
  const viewH = viewScale * elemH;
  const offset = offsetScale * viewScale;

  const x = bx - (viewW - bw) / 2 - offset;
  const y = by - (viewH - bh) / 2 - offset;
  const width = viewW + offset * 2;
  const height = viewH + offset * 2;
  const maskPath =
    `M${formatNum(x - offset)},${formatNum(y - offset)}h${formatNum(width + offset * 2)}v${formatNum(height + offset * 2)}h${formatNum(-width - offset * 2)}z\n` +
    `M${formatNum(viewBb.x)},${formatNum(viewBb.y)}h${formatNum(viewBb.width)}v${formatNum(viewBb.height)}h${formatNum(-viewBb.width)}z`;

  return {
    viewBox: `${formatNum(x)} ${formatNum(y)} ${formatNum(width)} ${formatNum(height)}`,
    x,
    y,
    width,
    height,
    viewScale,
    viewBb,
    maskPath,
    nodes,
  };
}

// ---------------------------------------------------------------------------
// Stats & benchmark harness
// ---------------------------------------------------------------------------

function mean(values) {
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += values[i];
  }
  return values.length > 0 ? sum / values.length : 0;
}

function percentile(sorted, p) {
  if (sorted.length === 0) {
    return 0;
  }
  const idx = Math.round((sorted.length - 1) * p);
  return sorted[Math.min(idx, sorted.length - 1)];
}

function summarize(samples) {
  const sorted = samples.slice().sort((a, b) => a - b);
  return {
    avgMs: mean(samples),
    p50Ms: percentile(sorted, 0.5),
    p95Ms: percentile(sorted, 0.95),
  };
}

function maybeGc() {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc();
  }
}

function createEngine() {
  const engine = new WasmFlowEngine({ onlyRenderVisibleElements: true, minZoom: 0.5, maxZoom: 2.0 });
  engine.setViewportSize(VIEWPORT_W, VIEWPORT_H);
  return engine;
}

function benchmarkSize(nodeCount, wasmMemory) {
  const fixture = buildGraph(nodeCount);
  const viewports = buildPanViewports(fixture.totalW, fixture.totalH);
  const viewportRect = { x: 0, y: 0, width: VIEWPORT_W, height: VIEWPORT_H };
  const flowSize = { width: VIEWPORT_W, height: VIEWPORT_H };
  const minimapSize = { width: MINIMAP_W, height: MINIMAP_H };
  const adoptIters = nodeCount >= 10_000 ? 3 : 5;
  const pathIters = nodeCount >= 10_000 ? 2 : 4;

  // Snapshot WASM linear memory before warmup allocates for this graph size.
  const wasmBytesBefore = wasmMemory.buffer.byteLength;

  // Warmup
  const warmupEngine = createEngine();
  warmupEngine.setNodes(fixture.nodes);
  warmupEngine.setEdges(fixture.edges);
  const wasmBytesAfter = wasmMemory.buffer.byteLength;
  warmupEngine.free();
  let baseline = jsAdoptNodesAndEdges(fixture.nodes, fixture.edges);
  const endpoints = buildEdgeEndpoints(baseline.nodeLookup, fixture.edges);

  // 1. Graph adoption + JS heap snapshot
  maybeGc();
  const heapBeforeAdopt = process.memoryUsage().heapUsed;

  let wasmAdoptTotal = 0;
  let activeEngine = createEngine();
  for (let i = 0; i < adoptIters; i += 1) {
    activeEngine.free();
    const e = createEngine();
    const t0 = performance.now();
    e.setNodes(fixture.nodes);
    e.setEdges(fixture.edges);
    wasmAdoptTotal += performance.now() - t0;
    activeEngine = e;
  }
  const wasmAdoptMs = wasmAdoptTotal / adoptIters;
  const wasmHeapDeltaAfterAdopt = process.memoryUsage().heapUsed - heapBeforeAdopt;

  maybeGc();
  const jsHeapBefore = process.memoryUsage().heapUsed;
  let jsAdoptTotal = 0;
  for (let i = 0; i < adoptIters; i += 1) {
    const t0 = performance.now();
    baseline = jsAdoptNodesAndEdges(fixture.nodes, fixture.edges);
    jsAdoptTotal += performance.now() - t0;
  }
  const jsAdoptMs = jsAdoptTotal / adoptIters;
  const jsHeapDeltaBytes = process.memoryUsage().heapUsed - jsHeapBefore;

  // 2. Viewport culling over 60 pan/zoom frames
  for (let f = 0; f < 5; f += 1) {
    const vp = viewports[f];
    activeEngine.setViewport(vp);
    activeEngine.getVisibleNodeIds(true);
    jsGetNodesInside(baseline.nodeLookup, viewportRect, [vp.x, vp.y, vp.zoom], true, false);
  }

  const wasmCullSamples = new Array(FRAMES);
  const jsCullSamples = new Array(FRAMES);
  let wasmVisibleNodesSum = 0;
  let jsVisibleNodesSum = 0;

  for (let f = 0; f < FRAMES; f += 1) {
    const vp = viewports[f];
    activeEngine.setViewport(vp);
    const t0 = performance.now();
    const ids = activeEngine.getVisibleNodeIds(true);
    wasmCullSamples[f] = performance.now() - t0;
    wasmVisibleNodesSum += ids.length;
  }

  for (let f = 0; f < FRAMES; f += 1) {
    const vp = viewports[f];
    const t0 = performance.now();
    const ids = jsGetNodesInside(baseline.nodeLookup, viewportRect, [vp.x, vp.y, vp.zoom], true, false);
    jsCullSamples[f] = performance.now() - t0;
    jsVisibleNodesSum += ids.length;
  }

  const wasmCull = summarize(wasmCullSamples);
  const jsCull = summarize(jsCullSamples);

  // 3. Batch SVG edge path generation (all edges)
  for (let i = 0; i < Math.min(endpoints.length, 50); i += 1) {
    const ep = endpoints[i];
    getBezierPath(ep);
    jsGetBezierPath(ep);
    getSmoothStepPath(ep);
    jsGetSmoothStepPath(ep);
  }

  let sink = 0;
  const tBezWasm = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    for (let i = 0; i < endpoints.length; i += 1) {
      sink += getBezierPath(endpoints[i])[0].length;
    }
  }
  const wasmBezierMs = (performance.now() - tBezWasm) / pathIters;

  const tBezJs = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    for (let i = 0; i < endpoints.length; i += 1) {
      sink += jsGetBezierPath(endpoints[i])[0].length;
    }
  }
  const jsBezierMs = (performance.now() - tBezJs) / pathIters;

  const tStepWasm = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    for (let i = 0; i < endpoints.length; i += 1) {
      sink += getSmoothStepPath(endpoints[i])[0].length;
    }
  }
  const wasmSmoothStepMs = (performance.now() - tStepWasm) / pathIters;

  const tStepJs = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    for (let i = 0; i < endpoints.length; i += 1) {
      sink += jsGetSmoothStepPath(endpoints[i])[0].length;
    }
  }
  const jsSmoothStepMs = (performance.now() - tStepJs) / pathIters;

  // 3b. Packed 1-call batch SVG edge path generation (Float64Array + Uint8Array)
  const batchCoords = new Float64Array(endpoints.length * 4);
  const batchPositions = new Uint8Array(endpoints.length * 2);
  for (let i = 0; i < endpoints.length; i += 1) {
    const ep = endpoints[i];
    const c = i * 4;
    const p = i * 2;
    batchCoords[c] = ep.sourceX;
    batchCoords[c + 1] = ep.sourceY;
    batchCoords[c + 2] = ep.targetX;
    batchCoords[c + 3] = ep.targetY;
    batchPositions[p] = PositionCode[ep.sourcePosition];
    batchPositions[p + 1] = PositionCode[ep.targetPosition];
  }
  getBezierPathsBatch(batchCoords, batchPositions, 0.25);
  getSmoothStepPathsBatch(batchCoords, batchPositions, 5, 20, 0.5);

  const tBezBatch = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    const res = getBezierPathsBatch(batchCoords, batchPositions, 0.25);
    sink += res.paths.length + res.labels.length;
  }
  const wasmBezierBatchMs = (performance.now() - tBezBatch) / pathIters;

  const tStepBatch = performance.now();
  for (let iter = 0; iter < pathIters; iter += 1) {
    const res = getSmoothStepPathsBatch(batchCoords, batchPositions, 5, 20, 0.5);
    sink += res.paths.length + res.labels.length;
  }
  const wasmSmoothStepBatchMs = (performance.now() - tStepBatch) / pathIters;

  // 4. Full 60-frame interactive pan/zoom loop
  for (let f = 0; f < 3; f += 1) {
    const vp = viewports[f];
    activeEngine.updateViewportFrame(
      vp.x,
      vp.y,
      vp.zoom,
      MINIMAP_W,
      MINIMAP_H,
      MINIMAP_OFFSET_SCALE,
      true,
    );
    activeEngine.setViewportCoords(vp.x, vp.y, vp.zoom);
    activeEngine.getVisibleNodeIds(true);
    activeEngine.getVisibleEdgeIds(true);
    activeEngine.computeMiniMapViewport(MINIMAP_W, MINIMAP_H, MINIMAP_OFFSET_SCALE);
  }

  const wasmFrameSamples = new Array(FRAMES);
  const wasmSeparateFrameSamples = new Array(FRAMES);
  const jsFrameSamples = new Array(FRAMES);
  let visibleEdgesSum = 0;

  for (let f = 0; f < FRAMES; f += 1) {
    const vp = viewports[f];
    const t0 = performance.now();
    const frame = activeEngine.updateViewportFrame(
      vp.x,
      vp.y,
      vp.zoom,
      MINIMAP_W,
      MINIMAP_H,
      MINIMAP_OFFSET_SCALE,
      true,
    );
    wasmFrameSamples[f] = performance.now() - t0;
    visibleEdgesSum += frame.visibleEdgeIds.length;
    sink += frame.visibleNodeIds.length + frame.miniMapViewport.viewBox.length;
  }

  for (let f = 0; f < FRAMES; f += 1) {
    const vp = viewports[f];
    const t0 = performance.now();
    activeEngine.setViewportCoords(vp.x, vp.y, vp.zoom);
    const visNodes = activeEngine.getVisibleNodeIds(true);
    const visEdges = activeEngine.getVisibleEdgeIds(true);
    const mmVp = activeEngine.computeMiniMapViewport(MINIMAP_W, MINIMAP_H, MINIMAP_OFFSET_SCALE);
    wasmSeparateFrameSamples[f] = performance.now() - t0;
    sink += visNodes.length + visEdges.length + mmVp.viewBox.length;
  }

  for (let f = 0; f < FRAMES; f += 1) {
    const vp = viewports[f];
    const transform = [vp.x, vp.y, vp.zoom];
    const t0 = performance.now();
    const visNodes = jsGetNodesInside(baseline.nodeLookup, viewportRect, transform, true, false);
    const visEdges = jsGetVisibleEdgeIds(fixture.edges, baseline.nodeLookup, VIEWPORT_W, VIEWPORT_H, transform);
    const mm = jsComputeMiniMapLayout(baseline.nodeLookup, transform, flowSize, minimapSize, MINIMAP_OFFSET_SCALE);
    jsFrameSamples[f] = performance.now() - t0;
    sink += visNodes.length + visEdges.length + mm.nodes.length;
  }

  const wasmFrame = summarize(wasmFrameSamples);
  const wasmSeparateFrame = summarize(wasmSeparateFrameSamples);
  const jsFrame = summarize(jsFrameSamples);

  const wasmPeakMemoryBytes = wasmMemory.buffer.byteLength;
  activeEngine.free();

  // Prevent dead-code elimination warnings by referencing sink.
  if (sink < 0) {
    throw new Error('impossible sink value');
  }

  return {
    nodeCount,
    edgeCount: fixture.edges.length,
    subflowChildren: fixture.subflowChildren,
    adopt: {
      wasmMs: wasmAdoptMs,
      jsMs: jsAdoptMs,
      jsOverWasmRatio: jsAdoptMs / wasmAdoptMs,
    },
    culling: {
      frames: FRAMES,
      avgVisibleNodesWasm: wasmVisibleNodesSum / FRAMES,
      avgVisibleNodesJs: jsVisibleNodesSum / FRAMES,
      wasmAvgMs: wasmCull.avgMs,
      wasmP50Ms: wasmCull.p50Ms,
      wasmP95Ms: wasmCull.p95Ms,
      jsAvgMs: jsCull.avgMs,
      jsP50Ms: jsCull.p50Ms,
      jsP95Ms: jsCull.p95Ms,
      speedupRatio: jsCull.avgMs / wasmCull.avgMs,
    },
    edgePaths: {
      bezierWasmMs: wasmBezierMs,
      bezierBatchWasmMs: wasmBezierBatchMs,
      bezierJsMs: jsBezierMs,
      bezierJsOverWasmRatio: jsBezierMs / wasmBezierMs,
      bezierBatchSpeedupRatio: jsBezierMs / wasmBezierBatchMs,
      smoothStepWasmMs: wasmSmoothStepMs,
      smoothStepBatchWasmMs: wasmSmoothStepBatchMs,
      smoothStepJsMs: jsSmoothStepMs,
      smoothStepJsOverWasmRatio: jsSmoothStepMs / wasmSmoothStepMs,
      smoothStepBatchSpeedupRatio: jsSmoothStepMs / wasmSmoothStepBatchMs,
    },
    frameLoop: {
      frames: FRAMES,
      avgVisibleEdges: visibleEdgesSum / FRAMES,
      wasmAvgMs: wasmFrame.avgMs,
      wasmP95Ms: wasmFrame.p95Ms,
      wasmSimulatedFps: 1000 / wasmFrame.avgMs,
      wasmSeparateAvgMs: wasmSeparateFrame.avgMs,
      wasmSeparateP95Ms: wasmSeparateFrame.p95Ms,
      wasmSeparateSimulatedFps: 1000 / wasmSeparateFrame.avgMs,
      jsAvgMs: jsFrame.avgMs,
      jsP95Ms: jsFrame.p95Ms,
      jsSimulatedFps: 1000 / jsFrame.avgMs,
      speedupRatio: jsFrame.avgMs / wasmFrame.avgMs,
      separateSpeedupRatio: jsFrame.avgMs / wasmSeparateFrame.avgMs,
    },
    memory: {
      wasmLinearBeforeBytes: wasmBytesBefore,
      wasmLinearAfterAdoptBytes: wasmBytesAfter,
      wasmLinearDeltaBytes: wasmBytesAfter - wasmBytesBefore,
      wasmLinearPeakBytes: wasmPeakMemoryBytes,
      jsHeapDeltaAfterWasmAdoptBytes: wasmHeapDeltaAfterAdopt,
      jsHeapDeltaAfterJsAdoptBytes: jsHeapDeltaBytes,
    },
  };
}

function fmt(value, digits = 3) {
  return value.toFixed(digits);
}

function fmtMiB(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function fmtKiB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function printMarkdown(report) {
  const { meta, results } = report;
  console.log('# WasmFlow WASM vs Pure-JS Benchmark');
  console.log();
  console.log(
    `- **Node**: ${meta.nodeVersion} (${meta.platform}/${meta.arch})`,
  );
  console.log(
    `- **WASM binary**: \`packages/system/pkg/wasmflow_wasm_bg.wasm\` (${meta.wasmBinaryBytes.toLocaleString()} bytes / ${fmtKiB(meta.wasmBinaryBytes)})`,
  );
  console.log(
    `- **WASM initial linear memory**: ${meta.wasmInitialMemoryBytes.toLocaleString()} bytes (${fmtMiB(meta.wasmInitialMemoryBytes)})`,
  );
  console.log(
    `- **Workload**: grid nodes (1.5x edges, 10% subflow children), ${FRAMES} pan/zoom frames (${VIEWPORT_W}x${VIEWPORT_H}), minimap ${MINIMAP_W}x${MINIMAP_H}, \`--expose-gc\`: ${meta.exposeGc ? 'yes' : 'no'}`,
  );
  console.log();

  console.log('## 1. Graph Adoption (`setNodes` + `setEdges` vs JS linear adopt)');
  console.log();
  console.log('| Nodes | Edges | Subflow Children | WASM (ms) | Pure JS (ms) | Ratio (JS/WASM) |');
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.nodeCount} | ${r.edgeCount} | ${r.subflowChildren} | ${fmt(r.adopt.wasmMs)} | ${fmt(r.adopt.jsMs)} | ${fmt(r.adopt.jsOverWasmRatio, 2)}x |`,
    );
  }
  console.log();

  console.log('## 2. Viewport Culling (60 pan/zoom frames: `SpatialGrid` vs JS O(N) `getNodesInside`)');
  console.log();
  console.log('| Nodes | Avg Visible (WASM / JS) | WASM avg / p95 (ms) | Pure JS avg / p95 (ms) | Speedup (JS/WASM) |');
  console.log('| ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.nodeCount} | ${fmt(r.culling.avgVisibleNodesWasm, 1)} / ${fmt(r.culling.avgVisibleNodesJs, 1)} | ${fmt(r.culling.wasmAvgMs)} / ${fmt(r.culling.wasmP95Ms)} | ${fmt(r.culling.jsAvgMs)} / ${fmt(r.culling.jsP95Ms)} | ${fmt(r.culling.speedupRatio, 2)}x |`,
    );
  }
  console.log();

  console.log('## 3. Batch SVG Edge Path Generation (all edges, per-call API)');
  console.log();
  console.log('| Edges | Bezier WASM (ms) | Bezier JS (ms) | Ratio (JS/WASM) | SmoothStep WASM (ms) | SmoothStep JS (ms) | Ratio (JS/WASM) |');
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.edgeCount} | ${fmt(r.edgePaths.bezierWasmMs)} | ${fmt(r.edgePaths.bezierJsMs)} | ${fmt(r.edgePaths.bezierJsOverWasmRatio, 2)}x | ${fmt(r.edgePaths.smoothStepWasmMs)} | ${fmt(r.edgePaths.smoothStepJsMs)} | ${fmt(r.edgePaths.smoothStepJsOverWasmRatio, 2)}x |`,
    );
  }
  console.log();

  console.log('## 3b. Packed 1-Call Batch SVG Edge Path Generation (TypedArrays)');
  console.log();
  console.log('| Edges | Bezier Batch WASM (ms) | Bezier JS (ms) | Speedup (JS/WASM) | SmoothStep Batch WASM (ms) | SmoothStep JS (ms) | Speedup (JS/WASM) |');
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.edgeCount} | ${fmt(r.edgePaths.bezierBatchWasmMs)} | ${fmt(r.edgePaths.bezierJsMs)} | ${fmt(r.edgePaths.bezierBatchSpeedupRatio, 2)}x | ${fmt(r.edgePaths.smoothStepBatchWasmMs)} | ${fmt(r.edgePaths.smoothStepJsMs)} | ${fmt(r.edgePaths.smoothStepBatchSpeedupRatio, 2)}x |`,
    );
  }
  console.log();

  console.log('## 4. Full 60-Frame Interactive Pan/Zoom Loop (1-call `updateViewportFrame` & Separate Cached Calls vs Pure JS)');
  console.log();
  console.log('| Nodes | Avg Vis Edges | WASM 1-call avg / p95 (ms) | 1-call FPS | WASM separate avg / p95 (ms) | Pure JS avg / p95 (ms) | JS FPS | 1-call Speedup |');
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.nodeCount} | ${fmt(r.frameLoop.avgVisibleEdges, 1)} | ${fmt(r.frameLoop.wasmAvgMs)} / ${fmt(r.frameLoop.wasmP95Ms)} | ${fmt(r.frameLoop.wasmSimulatedFps, 1)} | ${fmt(r.frameLoop.wasmSeparateAvgMs)} / ${fmt(r.frameLoop.wasmSeparateP95Ms)} | ${fmt(r.frameLoop.jsAvgMs)} / ${fmt(r.frameLoop.jsP95Ms)} | ${fmt(r.frameLoop.jsSimulatedFps, 1)} | ${fmt(r.frameLoop.speedupRatio, 2)}x |`,
    );
  }
  console.log();

  console.log('## 5. Memory Footprint');
  console.log();
  console.log('| Nodes | WASM Linear Before | WASM Linear After Adopt | WASM Delta | WASM Peak | JS Heap Delta (WASM adopt) | JS Heap Delta (JS adopt) |');
  console.log('| ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const r of results) {
    console.log(
      `| ${r.nodeCount} | ${fmtMiB(r.memory.wasmLinearBeforeBytes)} | ${fmtMiB(r.memory.wasmLinearAfterAdoptBytes)} | ${fmtMiB(r.memory.wasmLinearDeltaBytes)} | ${fmtMiB(r.memory.wasmLinearPeakBytes)} | ${fmtMiB(r.memory.jsHeapDeltaAfterWasmAdoptBytes)} | ${fmtMiB(r.memory.jsHeapDeltaAfterJsAdoptBytes)} |`,
    );
  }
}

function main() {
  const wasmBytes = readFileSync(WASM_PATH);
  const wasmBinaryBytes = statSync(WASM_PATH).size;

  // Initialize @wasmflow-rs/system wrapper state and retrieve WebAssembly.Memory from pkg initSync.
  initWasmSync(wasmBytes);
  const pkgExports = initPkgSync({ module: wasmBytes });
  const wasmMemory = pkgExports.memory;
  const wasmInitialMemoryBytes = wasmMemory.buffer.byteLength;

  const results = NODE_SIZES.map((n) => benchmarkSize(n, wasmMemory));
  const report = {
    meta: {
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      wasmPath: 'packages/system/pkg/wasmflow_wasm_bg.wasm',
      wasmBinaryBytes,
      wasmInitialMemoryBytes,
      frames: FRAMES,
      viewport: { width: VIEWPORT_W, height: VIEWPORT_H },
      minimap: { width: MINIMAP_W, height: MINIMAP_H, offsetScale: MINIMAP_OFFSET_SCALE },
      exposeGc: typeof globalThis.gc === 'function',
    },
    results,
  };

  if (OUTPUT_JSON) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printMarkdown(report);
  }
}

main();
