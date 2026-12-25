export type BackgroundVariant = 'dots' | 'lines' | 'cross';

export interface BackgroundProps {
  id?: string;
  variant?: BackgroundVariant;
  gap?: number | number[];
  size?: number;
  lineWidth?: number;
  color?: string;
  bgColor?: string;
  patternClassName?: string;
  x?: number;
  y?: number;
  offset?: number | [number, number];
}
