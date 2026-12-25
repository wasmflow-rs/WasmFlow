<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { PART1_EXAMPLES } from './examples/part1';
import { PART2_EXAMPLES } from './examples/part2';
import type { GalleryCategory, GalleryExample } from './examples/types';

const CATEGORY_ORDER: GalleryCategory[] = [
  'Core',
  'Edges & Routing',
  'Nodes & Subflows',
  'Interactions & Selection',
  'Hooks & State',
  'Advanced & Stress',
];

const ALL_EXAMPLES: GalleryExample[] = [...PART1_EXAMPLES, ...PART2_EXAMPLES].sort((a, b) =>
  a.title.localeCompare(b.title),
);

function getExampleIdFromHash(): string {
  if (typeof window === 'undefined') {
    return 'Overview';
  }
  const raw = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  return ALL_EXAMPLES.some((ex) => ex.id === raw) ? raw : 'Overview';
}

const activeId = ref<string>(getExampleIdFromHash());
const search = ref('');
const colorMode = ref<'light' | 'dark'>('light');

function onHashChange() {
  activeId.value = getExampleIdFromHash();
}

onMounted(() => {
  window.addEventListener('hashchange', onHashChange);
});

onUnmounted(() => {
  window.removeEventListener('hashchange', onHashChange);
});

function selectExample(id: string) {
  activeId.value = id;
  if (typeof window !== 'undefined' && window.location.hash !== `#${id}`) {
    window.location.hash = id;
  }
}

const active = computed(() => ALL_EXAMPLES.find((e) => e.id === activeId.value) ?? ALL_EXAMPLES[0]);

const filteredGroups = computed(() => {
  const q = search.value.trim().toLowerCase();
  const matches = q
    ? ALL_EXAMPLES.filter(
        (ex) =>
          ex.id.toLowerCase().includes(q) ||
          ex.title.toLowerCase().includes(q) ||
          ex.description.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q),
      )
    : ALL_EXAMPLES;

  return CATEGORY_ORDER.map((category) => ({
    category,
    items: matches.filter((ex) => ex.category === category),
  })).filter((g) => g.items.length > 0);
});

const visibleCount = computed(() => filteredGroups.value.reduce((sum, g) => sum + g.items.length, 0));

function toggleTheme() {
  colorMode.value = colorMode.value === 'light' ? 'dark' : 'light';
}
</script>

<template>
  <div class="app" :class="colorMode">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-row">
          <h1>WasmFlow</h1>
          <span class="wasm-badge">{{ ALL_EXAMPLES.length }} examples</span>
        </div>
        <p>Zero-D3 Rust/WASM Vue 3 parity gallery</p>
        <input
          v-model="search"
          type="search"
          class="sidebar-search"
          placeholder="Search examples..."
          aria-label="Search examples"
        />
        <div v-if="search.trim()" class="sidebar-count">
          Showing {{ visibleCount }} of {{ ALL_EXAMPLES.length }}
        </div>
      </div>

      <nav class="nav-list" aria-label="Examples">
        <div v-for="group in filteredGroups" :key="group.category" class="nav-group">
          <div class="nav-group-label">
            <span>{{ group.category }}</span>
            <span>{{ group.items.length }}</span>
          </div>
          <button
            v-for="ex in group.items"
            :key="ex.id"
            type="button"
            :data-example-id="ex.id"
            class="nav-item"
            :class="{ active: ex.id === active.id }"
            :title="ex.description"
            @click="selectExample(ex.id)"
          >
            <span>{{ ex.title }}</span>
          </button>
        </div>
        <div v-if="filteredGroups.length === 0" class="nav-empty">
          No matching examples
        </div>
      </nav>

      <div class="sidebar-footer">
        <span class="sidebar-footer-label">Theme</span>
        <button type="button" class="btn" @click="toggleTheme">
          {{ colorMode === 'light' ? 'Dark Mode' : 'Light Mode' }}
        </button>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <div class="topbar-meta">
          <span class="topbar-category">{{ active.category }}</span>
          <span class="topbar-title">{{ active.title }}</span>
          <span class="topbar-desc">{{ active.description }}</span>
        </div>
        <code class="topbar-id">#{{ active.id }}</code>
      </header>
      <div class="canvas-wrap">
        <component :is="active.component" :key="active.id" :color-mode="colorMode" />
      </div>
    </main>
  </div>
</template>
