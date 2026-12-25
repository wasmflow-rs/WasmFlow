import type { Component } from 'svelte';

export type GalleryCategory =
  | 'Core'
  | 'Edges & Routing'
  | 'Nodes & Subflows'
  | 'Interactions & Selection'
  | 'Hooks & State'
  | 'Advanced & Stress';

export type ExampleProps = {
  colorMode: 'light' | 'dark';
};

export type GalleryExample = {
  id: string;
  title: string;
  category: GalleryCategory;
  description: string;
  component: Component<ExampleProps>;
};
