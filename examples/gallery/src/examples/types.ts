import type { JSX } from 'react';

export type GalleryCategory =
  | 'Core'
  | 'Edges & Routing'
  | 'Nodes & Subflows'
  | 'Interactions & Selection'
  | 'Hooks & State'
  | 'Advanced & Stress';

export type GalleryExample = {
  id: string;
  title: string;
  category: GalleryCategory;
  description: string;
  component: (props: { colorMode: 'light' | 'dark' }) => JSX.Element;
};
