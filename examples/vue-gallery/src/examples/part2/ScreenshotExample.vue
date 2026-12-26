<script lang="ts" setup>
import { Background, Panel, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { ref, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const flowEl = ref<HTMLElement | null>(null);
const previewUrl = ref('');
const status = ref('Click to serialize .wasm-flow__viewport via native XMLSerializer + Canvas');

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 220, y: 20 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 80, y: 120 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 360, y: 120 } },
  { id: '4', type: 'output', data: { label: 'Node 4' }, position: { x: 360, y: 230 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e3-4', source: '3', target: '4' },
]);

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSnapshotSvg(root: HTMLElement): { svgMarkup: string; width: number; height: number } | null {
  const viewport = root.querySelector('.wasm-flow__viewport') as HTMLElement | null;
  if (!viewport) return null;

  const bounds = root.getBoundingClientRect();
  const width = Math.max(320, Math.round(bounds.width));
  const height = Math.max(240, Math.round(bounds.height));
  const isDark = props.colorMode === 'dark';
  const bg = isDark ? '#14161b' : '#ffffff';
  const nodeBg = isDark ? '#1f2937' : '#ffffff';
  const nodeStroke = isDark ? '#4b5563' : '#111827';
  const textColor = isDark ? '#f3f4f6' : '#111827';

  const serializer = new XMLSerializer();
  const svgEls = viewport.querySelectorAll('svg');
  const serializedEdges: string[] = [];
  svgEls.forEach((svg) => {
    const paths = svg.querySelectorAll('path.wasm-flow__edge-path');
    paths.forEach((p) => {
      const clone = p.cloneNode(true) as SVGPathElement;
      if (!clone.getAttribute('fill')) clone.setAttribute('fill', 'none');
      if (!clone.getAttribute('stroke')) clone.setAttribute('stroke', isDark ? '#9ca3af' : '#6b7280');
      if (!clone.getAttribute('stroke-width')) clone.setAttribute('stroke-width', '1.5');
      serializedEdges.push(serializer.serializeToString(clone));
    });
  });

  const nodeEls = viewport.querySelectorAll('.wasm-flow__node');
  const nodeShapes: string[] = [];
  const vpRect = root.getBoundingClientRect();
  nodeEls.forEach((el) => {
    const r = el.getBoundingClientRect();
    const x = r.left - vpRect.left;
    const y = r.top - vpRect.top;
    const label = escapeXml((el.textContent ?? '').trim());
    nodeShapes.push(
      `<rect x="${x}" y="${y}" width="${r.width}" height="${r.height}" rx="6" fill="${nodeBg}" stroke="${nodeStroke}" stroke-width="1" />`,
      `<text x="${x + r.width / 2}" y="${y + r.height / 2 + 4}" text-anchor="middle" font-family="sans-serif" font-size="12" fill="${textColor}">${label}</text>`,
    );
  });

  const vpTransform = viewport.style.transform || '';
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="100%" height="100%" fill="${bg}" />
    <g transform="${vpTransform.replace(/px/g, '').replace(/scale\(([^)]+)\)/, 'scale($1)')}">${serializedEdges.join('')}</g>
    <g>${nodeShapes.join('')}</g>
  </svg>`;

  return { svgMarkup, width, height };
}

function capture(downloadFormat: 'png' | 'svg' | 'none') {
  if (!flowEl.value) return;
  const snap = buildSnapshotSvg(flowEl.value);
  if (!snap) {
    status.value = 'Viewport element not found';
    return;
  }

  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(snap.svgMarkup)}`;
  previewUrl.value = svgDataUrl;

  if (downloadFormat === 'svg') {
    const link = document.createElement('a');
    link.download = 'wasmflow-screenshot.svg';
    link.href = svgDataUrl;
    link.click();
    status.value = `Exported SVG (${snap.width}×${snap.height})`;
    return;
  }

  if (downloadFormat === 'png') {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = snap.width;
      canvas.height = snap.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const pngUrl = canvas.toDataURL('image/png');
      previewUrl.value = pngUrl;
      const link = document.createElement('a');
      link.download = 'wasmflow-screenshot.png';
      link.href = pngUrl;
      link.click();
      status.value = `Exported PNG (${snap.width}×${snap.height})`;
    };
    img.src = svgDataUrl;
    return;
  }

  status.value = `Captured preview (${snap.width}×${snap.height})`;
}
</script>

<template>
  <div ref="flowEl" class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
      <Background />
      <Panel position="top-left">
        <div class="hud-panel">
          <div class="hud-row">
            <button type="button" class="btn primary" @click="capture('none')">Preview</button>
            <button type="button" class="btn" @click="capture('svg')">Download SVG</button>
            <button type="button" class="btn" @click="capture('png')">Download PNG</button>
          </div>
          <span style="font-size: 11px; color: var(--text-muted)">{{ status }}</span>
          <div v-if="previewUrl" class="screenshot-preview">
            <img :src="previewUrl" alt="Flow screenshot preview" />
          </div>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>
