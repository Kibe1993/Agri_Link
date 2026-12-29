export const colors = {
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
} as const;

/** Dark theme color palette — mirrors web [data-theme="dark"] tokens */
export const darkColors = {
  primary: "#4A9D72",
  primaryDeep: "#3D865A",
  secondary: "#5BA882",
  secondaryLight: "#1A2E24",
  ivory: "#0F1A14",
  surface: "#16221B",
  sage: "#1A2E24",
  leaf: "#5BA882",
  gold: "#D49A5C",
  copper: "#D49A5C",
  text: "#E8EDE8",
  textSecondary: "#9CA89C",
  border: "#2A3A30",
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
  surfaceOverlay: "rgba(22, 34, 27, 0.96)",
} as const;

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
  lineHeightTight: 1.2,
  lineHeightNormal: 1.55,
  lineHeightRelaxed: 1.7,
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