export const lightColors = {
  primary: "#174D35",
  primaryDeep: "#103B2A",
  secondary: "#2E7650",
  secondaryLight: "#E7EFE8",
  ivory: "#FAF9F4",
  surface: "#FFFFFF",
  sage: "#E7EFE8",
  leaf: "#2E7650",
  gold: "#B87943",
  copper: "#B87943",
  text: "#202820",
  textSecondary: "#707A71",
  border: "#E7EAE5",
  success: "#3D865A",
  warning: "#B87943",
  error: "#C94F45",
  successBg: "#dcfce7",
  successText: "#166534",
  warningBg: "#fef3c7",
  warningText: "#92400e",
  errorBg: "#fee2e2",
  errorText: "#991b1b",
  infoBg: "#dbeafe",
  infoText: "#1e40af",
  neutralBg: "#f3f4f6",
  neutralText: "#6b7280",
  primary10: "rgba(23, 63, 50, 0.1)",
  primary20: "rgba(23, 63, 50, 0.2)",
  surfaceOverlay: "rgba(255, 255, 255, 0.96)",
  // Blueprint accent tokens (light-mode values)
  ink: "#103B2A",
  citron: "#6B7A0C",
  bone: "#202820",
  canopy: "#174D35",
  cardDark: "#F5F4EF",
  dock: "#FFFFFF",
  liveChip: "rgba(23, 77, 53, 0.12)",
  bone48: "rgba(32, 40, 32, 0.48)",
  bone46: "rgba(32, 40, 32, 0.46)",
  bone70: "rgba(32, 40, 32, 0.70)",
  bone72: "rgba(32, 40, 32, 0.72)",
  bone74: "rgba(32, 40, 32, 0.74)",
  bone09: "rgba(32, 40, 32, 0.09)",
  bone08: "rgba(32, 40, 32, 0.08)",
  bone11: "rgba(32, 40, 32, 0.11)",
  bone13: "rgba(32, 40, 32, 0.13)",
  bone16: "rgba(32, 40, 32, 0.16)",
  bone18: "rgba(32, 40, 32, 0.18)",
  citron12: "rgba(157, 184, 13, 0.12)",
  citron16: "rgba(157, 184, 13, 0.16)",
  // Two-layer image rendering tokens (spec §10.3.1 R3/R4, design §2.5)
  imageBlurRadius: 50,
  imageDimOverlay: "rgba(16, 59, 42, 0.35)",
} as const;

/** Dark theme color palette — blueprint-inspired dark green + citron accents */
export const darkColors = {
  primary: "#4A9D72",
  primaryDeep: "#3D865A",
  secondary: "#5BA882",
  secondaryLight: "#1A2E24",
  ivory: "#0B1F18",
  surface: "#14241C",
  sage: "#1A2E24",
  leaf: "#5BA882",
  gold: "#D49A5C",
  copper: "#D49A5C",
  text: "#F5F2E8",
  textSecondary: "#9CA89C",
  border: "#1F3329",
  success: "#5BA882",
  warning: "#D49A5C",
  error: "#E07060",
  successBg: "#1A2E24",
  successText: "#7BC99A",
  warningBg: "#2A2418",
  warningText: "#D4A66E",
  errorBg: "#2A1815",
  errorText: "#E08878",
  infoBg: "#1A2230",
  infoText: "#7BA3DB",
  neutralBg: "#1A1F1B",
  neutralText: "#9CA89C",
  primary10: "rgba(74, 157, 114, 0.1)",
  primary20: "rgba(74, 157, 114, 0.2)",
  surfaceOverlay: "rgba(20, 36, 28, 0.96)",
  // Blueprint accent tokens (dark-mode values)
  ink: "#0B1F18",
  citron: "#C6D600",
  bone: "#F5F2E8",
  canopy: "#1A3329",
  cardDark: "#14241C",
  dock: "#0F1A14",
  liveChip: "rgba(198, 214, 0, 0.12)",
  bone48: "rgba(245, 242, 232, 0.48)",
  bone46: "rgba(245, 242, 232, 0.46)",
  bone70: "rgba(245, 242, 232, 0.70)",
  bone72: "rgba(245, 242, 232, 0.72)",
  bone74: "rgba(245, 242, 232, 0.74)",
  bone09: "rgba(245, 242, 232, 0.09)",
  bone08: "rgba(245, 242, 232, 0.08)",
  bone11: "rgba(245, 242, 232, 0.11)",
  bone13: "rgba(245, 242, 232, 0.13)",
  bone16: "rgba(245, 242, 232, 0.16)",
  bone18: "rgba(245, 242, 232, 0.18)",
  citron12: "rgba(198, 214, 0, 0.12)",
  citron16: "rgba(198, 214, 0, 0.16)",
  // Two-layer image rendering tokens (spec §10.3.1 R3/R4, design §2.5)
  imageBlurRadius: 50,
  imageDimOverlay: "rgba(11, 31, 24, 0.40)",
} as const;

/** Type union of all color token keys — use for themed style factories. */
export type ColorTokens = typeof darkColors;

/**
 * Active color palette — dark by default (blueprint-inspired).
 * Components import `colors` from this module and automatically get the dark theme.
 * To revert to light, change this to `lightColors`.
 */
export const colors = darkColors;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
  20: 80,
  24: 96,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 22,
  card: 20,
  hero: 24,
  pill: 9999,
} as const;

export const shadows = {
  sm: {
    shadowColor: "#174D35",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: "#174D35",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: "#174D35",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export const typography = {
  hero: 36,
  heroMobile: 36,
  pageHeading: 28,
  sectionHeading: 22,
  cardHeading: 18,
  body: 16,
  bodySm: 14,
  metadata: 12,
  // Listing-detail-specific compact sizes (spec §5.2.1).
  // Scoped to avoid shrinking shared tokens used by other mobile screens.
  // Hierarchy invariant: listingTitle > listingBody > listingMeta; listingPrice ≤ listingTitle.
  listingTitle: 17,
  listingBody: 13,
  listingMeta: 11,
  listingPrice: 15,
  lineHeightTight: 1.2,
  lineHeightNormal: 1.55,
  lineHeightRelaxed: 1.7,
  // Font family tokens — Playfair (titles) + Poppins (body), loaded by
  // src/lib/load-fonts.ts at startup. System fallback used until fonts resolve
  // and on devices where the font assets cannot be bundled.
  fontFamily: {
    regular: "Poppins_400Regular",
    medium: "Poppins_500Medium",
    semibold: "Poppins_600SemiBold",
    serif: "PlayfairDisplay_600SemiBold",
    serifItalic: "PlayfairDisplay_400Regular",
  },
  // Font weight tokens
  fontWeight: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
  },
} as const;

export const transitions = {
  fast: 150,
  base: 220,
  slow: 350,
} as const;

export const zIndices = {
  header: 100,
  drawer: 200,
  modal: 300,
  toast: 400,
} as const;

export const layout = {
  touchTargetMin: 44,
  bottomNavHeight: 64,
  headerHeight: 64,
  bottomSheetMaxHeight: "85%",
  bottomSheetRadius: 18,
  cardImageAspect: 4 / 3,
  searchMaxWidth: 480,
  contentWidthCreate: 960,
  contentWidthForm: 720,
} as const;

export const breakpoints = {
  min: 320,
  mobile: 360,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
  ultrawide: 1440,
} as const;