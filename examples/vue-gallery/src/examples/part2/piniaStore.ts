import type { Edge, Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';
import { defineStore } from './miniStore';

function createInitialNodes(): Node[] {
  return [
    { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, class: 'light' },
    { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, class: 'light' },
    { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, class: 'light' },
    { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, class: 'light' },
  ];
}

function createInitialEdges(): Edge[] {
  return [
    { id: 'e1-2', source: '1', target: '2' },
    { id: 'e1-3', source: '1', target: '3' },
    { id: 'e3-4', source: '3', target: '4' },
  ];
}

export const useFlowStore = defineStore('wasmflow-vue-store', () => {
  const nodes = shallowRef<Node[]>(createInitialNodes());
  const edges = shallowRef<Edge[]>(createInitialEdges());
  const lastLog = shallowRef('Centralized reactive store ready');

  function reset() {
    nodes.value = createInitialNodes();
    edges.value = createInitialEdges();
    lastLog.value = 'Store reset to initial graph';
  }

  function clear() {
    nodes.value = [];
    edges.value = [];
    lastLog.value = 'Store cleared (0 nodes, 0 edges)';
  }

  function log() {
    lastLog.value = `Store snapshot: ${nodes.value.length} nodes, ${edges.value.length} edges`;
  }

  function toggleClass() {
    nodes.value = nodes.value.map((node) => ({
      ...node,
      class: node.class === 'dark' ? 'light' : 'dark',
    }));
    lastLog.value = 'Toggled node light/dark classes';
  }

  function updatePositions() {
    nodes.value = nodes.value.map((node) => ({
      ...node,
      position: {
        x: Math.round(Math.random() * 420),
        y: Math.round(Math.random() * 280),
      },
    }));
    lastLog.value = 'Randomized node positions via store action';
  }

  return {
    nodes,
    edges,
    lastLog,
    reset,
    clear,
    log,
    toggleClass,
    updatePositions,
  };
});
