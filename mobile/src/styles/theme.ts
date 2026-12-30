import { darkColors, spacing, radius, shadows, typography, transitions, zIndices, layout, breakpoints } from "./tokens";

/**
 * Mobile theme — dark by default (blueprint-inspired).
 *
 * The dark palette uses ink (#0B1F18) as the primary background with citron
 * (#C6D600) accents and bone (#F5F2E8) text. The light palette is still
 * available via useAppTheme() for future user-toggle support.
 */
export const theme = {
  colors: darkColors,
  spacing,
  radius,
  shadows,
  typography,
  transitions,
  zIndices,
  layout,
  breakpoints,
};

export type Theme = typeof theme;
export type Colors = typeof darkColors;
export type Spacing = typeof spacing;
export type Radius = typeof radius;