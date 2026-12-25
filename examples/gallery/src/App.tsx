import { useEffect, useMemo, useState } from 'react';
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

export function App() {
  const [activeId, setActiveId] = useState<string>(getExampleIdFromHash);
  const [search, setSearch] = useState('');
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const onHashChange = () => setActiveId(getExampleIdFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectExample = (id: string) => {
    setActiveId(id);
    if (typeof window !== 'undefined' && window.location.hash !== `#${id}`) {
      window.location.hash = id;
    }
  };

  const active = ALL_EXAMPLES.find((e) => e.id === activeId) ?? ALL_EXAMPLES[0];
  const ActiveComponent = active.component;

  const filteredGroups = useMemo(() => {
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
    })).filter((g) => g.items.length > 0);
  }, [search]);

  const visibleCount = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredGroups],
  );

  return (
    <div className={`app ${colorMode}`}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-row">
            <h1>WasmFlow</h1>
            <span className="wasm-badge">{ALL_EXAMPLES.length} examples</span>
          </div>
          <p>Zero-D3 Rust/WASM xyflow parity gallery</p>
          <input
            type="search"
            className="sidebar-search"
            placeholder="Search examples..."
            aria-label="Search examples"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search.trim() && (
            <div className="sidebar-count">
              Showing {visibleCount} of {ALL_EXAMPLES.length}
            </div>
          )}
        </div>
        <nav className="nav-list" aria-label="Examples">
          {filteredGroups.map((group) => (
            <div key={group.category} className="nav-group">
              <div className="nav-group-label">
                <span>{group.category}</span>
                <span>{group.items.length}</span>
              </div>
              {group.items.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  data-example-id={ex.id}
                  className={`nav-item ${ex.id === active.id ? 'active' : ''}`}
                  onClick={() => selectExample(ex.id)}
                  title={ex.description}
                >
                  <span>{ex.title}</span>
                </button>
              ))}
            </div>
          ))}
          {filteredGroups.length === 0 && (
            <div className="nav-empty">No matching examples</div>
          )}
        </nav>
        <div className="sidebar-footer">
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Theme</span>
          <button
            type="button"
            className="btn"
            onClick={() => setColorMode((m) => (m === 'light' ? 'dark' : 'light'))}
          >
            {colorMode === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="topbar-meta">
            <span className="topbar-category">{active.category}</span>
            <span className="topbar-title">{active.title}</span>
            <span className="topbar-desc">{active.description}</span>
          </div>
          <code className="topbar-id">#{active.id}</code>
        </header>
        <div className="canvas-wrap">
          <ActiveComponent key={active.id} colorMode={colorMode} />
        </div>
      </main>
    </div>
  );
}
