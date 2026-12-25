<script lang="ts">
  import { ALL_EXAMPLES, CATEGORY_ORDER } from './examples/registry';

  const DEFAULT_EXAMPLE_ID = 'overview';

  function getExampleIdFromHash(): string {
    if (typeof window === 'undefined') {
      return DEFAULT_EXAMPLE_ID;
    }
    const raw = decodeURIComponent(window.location.hash.replace(/^#/, ''));
    return ALL_EXAMPLES.some((ex) => ex.id === raw) ? raw : DEFAULT_EXAMPLE_ID;
  }

  let activeId = $state<string>(getExampleIdFromHash());
  let search = $state('');
  let colorMode = $state<'light' | 'dark'>('light');

  $effect(() => {
    const onHashChange = () => {
      activeId = getExampleIdFromHash();
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  });

  function selectExample(id: string) {
    activeId = id;
    if (typeof window !== 'undefined' && window.location.hash !== `#${id}`) {
      window.location.hash = id;
    }
  }

  const active = $derived(ALL_EXAMPLES.find((ex) => ex.id === activeId) ?? ALL_EXAMPLES[0]);
  const ActiveComponent = $derived(active.component);

  const filteredGroups = $derived.by(() => {
    const q = search.trim().toLowerCase();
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
    })).filter((group) => group.items.length > 0);
  });

  const visibleCount = $derived(
    filteredGroups.reduce((sum, group) => sum + group.items.length, 0),
  );
</script>

<div class={['app', colorMode]}>
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-row">
        <h1>WasmFlow</h1>
        <span class="wasm-badge">{ALL_EXAMPLES.length} examples</span>
      </div>
      <p>Zero-D3 Rust/WASM Svelte 5 parity gallery</p>
      <input
        type="search"
        class="sidebar-search"
        placeholder="Search examples..."
        aria-label="Search examples"
        bind:value={search}
      />
      {#if search.trim()}
        <div class="sidebar-count">
          Showing {visibleCount} of {ALL_EXAMPLES.length}
        </div>
      {/if}
    </div>
    <nav class="nav-list" aria-label="Examples">
      {#each filteredGroups as group (group.category)}
        <div class="nav-group">
          <div class="nav-group-label">
            <span>{group.category}</span>
            <span>{group.items.length}</span>
          </div>
          {#each group.items as ex (ex.id)}
            <button
              type="button"
              data-example-id={ex.id}
              class={['nav-item', { active: ex.id === active.id }]}
              onclick={() => selectExample(ex.id)}
              title={ex.description}
            >
              <span>{ex.title}</span>
            </button>
          {/each}
        </div>
      {/each}
      {#if filteredGroups.length === 0}
        <div class="nav-empty">No matching examples</div>
      {/if}
    </nav>
    <div class="sidebar-footer">
      <span class="sidebar-footer-label">Theme</span>
      <button
        type="button"
        class="btn"
        onclick={() => {
          colorMode = colorMode === 'light' ? 'dark' : 'light';
        }}
      >
        {colorMode === 'light' ? 'Dark Mode' : 'Light Mode'}
      </button>
    </div>
  </aside>
  <main class="main">
    <header class="topbar">
      <div class="topbar-meta">
        <span class="topbar-category">{active.category}</span>
        <span class="topbar-title">{active.title}</span>
        <span class="topbar-desc">{active.description}</span>
      </div>
      <code class="topbar-id">#{active.id}</code>
    </header>
    <div class="canvas-wrap">
      {#key active.id}
        <ActiveComponent {colorMode} />
      {/key}
    </div>
  </main>
</div>
