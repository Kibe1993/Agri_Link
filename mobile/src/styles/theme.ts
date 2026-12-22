import { colors, spacing, radius, shadows, typography, transitions, zIndices, layout, breakpoints } from "./tokens";

export const theme = {
  colors,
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
export type Colors = typeof colors;
export type Spacing = typeof spacing;
export type Radius = typeof radius;