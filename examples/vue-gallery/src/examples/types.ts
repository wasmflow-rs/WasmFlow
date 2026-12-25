import type { Component } from 'vue';

export type GalleryCategory =
  | 'Core'
  | 'Edges & Routing'
  | 'Nodes & Subflows'
  | 'Interactions & Selection'
  | 'Hooks & State'
  | 'Advanced & Stress';

export interface GalleryExample {
  id: string;
  title: string;
  category: GalleryCategory;
  description: string;
  component: Component;
}
