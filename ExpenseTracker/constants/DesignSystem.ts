/**
 * Design System - Typography, Spacing, and Color Tokens
 * Consistent design language for the entire app
 */

// Typography Scale
export const Typography = {
  // Font Sizes
  sizes: {
    xs: 11,
    sm: 12,
    base: 14,
    md: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 28,
    '4xl': 32,
    '5xl': 36,
  },
  
  // Line Heights (relative to font size)
  lineHeights: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
    loose: 1.8,
  },
  
  // Font Weights
  weights: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  
  // Predefined Text Styles
  styles: {
    // Headers
    h1: { fontSize: 32, fontWeight: '700', lineHeight: 38 },
    h2: { fontSize: 28, fontWeight: '700', lineHeight: 34 },
    h3: { fontSize: 24, fontWeight: '600', lineHeight: 30 },
    h4: { fontSize: 20, fontWeight: '600', lineHeight: 26 },
    h5: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
    h6: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
    
    // Body Text
    bodyLarge: { fontSize: 16, fontWeight: '400', lineHeight: 24 },
    body: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
    bodySmall: { fontSize: 12, fontWeight: '400', lineHeight: 18 },
    
    // UI Elements
    button: { fontSize: 16, fontWeight: '600', lineHeight: 20 },
    buttonSmall: { fontSize: 14, fontWeight: '600', lineHeight: 18 },
    caption: { fontSize: 11, fontWeight: '400', lineHeight: 16 },
    overline: { fontSize: 11, fontWeight: '500', lineHeight: 16, letterSpacing: 0.5 },
    
    // Numbers and Currency
    currency: { fontSize: 18, fontWeight: '600', lineHeight: 24 },
    currencyLarge: { fontSize: 24, fontWeight: '700', lineHeight: 30 },
    number: { fontSize: 16, fontWeight: '500', lineHeight: 22 },
  }
};

// Spacing Scale (8px base unit)
export const Spacing = {
  xs: 4,     // 0.25rem
  sm: 8,     // 0.5rem
  md: 12,    // 0.75rem
  base: 16,  // 1rem
  lg: 20,    // 1.25rem
  xl: 24,    // 1.5rem
  '2xl': 32, // 2rem
  '3xl': 40, // 2.5rem
  '4xl': 48, // 3rem
  '5xl': 64, // 4rem
  
  // Semantic spacing
  component: 16,      // Standard component padding
  section: 24,        // Section spacing
  page: 20,          // Page margins
  card: 16,          // Card padding
  cardGap: 12,       // Gap between cards
  list: 8,           // List item spacing
  icon: 8,           // Icon margins
};

// Border Radius Scale
export const BorderRadius = {
  none: 0,
  sm: 4,
  base: 8,
  md: 10,
  lg: 12,
  xl: 16,
  '2xl': 20,
  full: 9999,
  
  // Semantic radius
  button: 10,
  card: 12,
  input: 8,
  modal: 16,
  chip: 20,
};

// Shadow Definitions
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  base: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  
  // Semantic shadows
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  modal: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
};

// Enhanced Color Palette
export const ColorPalette = {
  // Primary Colors
  primary: {
    50: '#E8F4FD',
    100: '#D1E9FB',
    200: '#A3D3F7',
    300: '#75BDF3',
    400: '#47A7EF',
    500: '#0A7EA4', // Main primary
    600: '#086B8A',
    700: '#065871',
    800: '#044557',
    900: '#02323E',
  },
  
  // Semantic Colors
  success: {
    50: '#E8F5E8',
    100: '#D1EBD1',
    200: '#A3D7A3',
    300: '#75C375',
    400: '#47AF47',
    500: '#34C759', // Main success
    600: '#2DA94C',
    700: '#228B3F',
    800: '#1A6D32',
    900: '#134F25',
  },
  
  error: {
    50: '#FFF2F2',
    100: '#FFE5E5',
    200: '#FFCCCC',
    300: '#FFB2B2',
    400: '#FF9999',
    500: '#FF3B30', // Main error
    600: '#E6342A',
    700: '#CC2D24',
    800: '#B3271E',
    900: '#992018',
  },
  
  warning: {
    50: '#FFF9E5',
    100: '#FFF3CC',
    200: '#FFE799',
    300: '#FFDB66',
    400: '#FFCF33',
    500: '#FF9500', // Main warning
    600: '#E6860D',
    700: '#CC771A',
    800: '#B36827',
    900: '#995933',
  },
  
  // Neutral Colors
  neutral: {
    0: '#FFFFFF',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#EEEEEE',
    300: '#E0E0E0',
    400: '#BDBDBD',
    500: '#9E9E9E',
    600: '#757575',
    700: '#616161',
    800: '#424242',
    900: '#212121',
    1000: '#000000',
  },
  
  // Currency Colors
  currency: {
    positive: '#34C759',
    negative: '#FF3B30',
    neutral: '#9E9E9E',
  },
  
  // Category Colors (for expense categories)
  category: {
    food: '#FF6B6B',
    transport: '#4ECDC4',
    entertainment: '#45B7D1',
    shopping: '#F7DC6F',
    healthcare: '#BB8FCE',
    education: '#82E0AA',
    utilities: '#F8C471',
    other: '#AED6F1',
  },
};

// Updated Theme Colors with new palette
export const Colors = {
  light: {
    // Text Colors
    text: ColorPalette.neutral[900],
    textSecondary: ColorPalette.neutral[600],
    textTertiary: ColorPalette.neutral[500],
    textInverse: ColorPalette.neutral[0],
    
    // Background Colors
    background: ColorPalette.neutral[0],
    backgroundSecondary: ColorPalette.neutral[50],
    backgroundTertiary: ColorPalette.neutral[100],
    
    // Surface Colors
    surface: ColorPalette.neutral[0],
    surfaceSecondary: ColorPalette.neutral[50],
    surfaceTertiary: ColorPalette.neutral[100],
    
    // Brand Colors
    primary: ColorPalette.primary[500],
    primaryLight: ColorPalette.primary[100],
    primaryDark: ColorPalette.primary[700],
    
    // Semantic Colors
    success: ColorPalette.success[500],
    successLight: ColorPalette.success[100],
    error: ColorPalette.error[500],
    errorLight: ColorPalette.error[100],
    warning: ColorPalette.warning[500],
    warningLight: ColorPalette.warning[100],
    
    // Border Colors
    border: ColorPalette.neutral[200],
    borderLight: ColorPalette.neutral[100],
    borderDark: ColorPalette.neutral[300],
    
    // Icon Colors
    icon: ColorPalette.neutral[600],
    iconSecondary: ColorPalette.neutral[500],
    iconTertiary: ColorPalette.neutral[400],
    
    // Tab Colors
    tint: ColorPalette.primary[500],
    tabIconDefault: ColorPalette.neutral[500],
    tabIconSelected: ColorPalette.primary[500],
  },
  
  dark: {
    // Text Colors
    text: ColorPalette.neutral[100],
    textSecondary: ColorPalette.neutral[400],
    textTertiary: ColorPalette.neutral[500],
    textInverse: ColorPalette.neutral[900],
    
    // Background Colors
    background: '#151718',
    backgroundSecondary: '#1C1C1E',
    backgroundTertiary: '#2C2C2E',
    
    // Surface Colors
    surface: '#1C1C1E',
    surfaceSecondary: '#2C2C2E',
    surfaceTertiary: '#3A3A3C',
    
    // Brand Colors
    primary: ColorPalette.neutral[0],
    primaryLight: ColorPalette.primary[200],
    primaryDark: ColorPalette.primary[800],
    
    // Semantic Colors
    success: ColorPalette.success[400],
    successLight: ColorPalette.success[900],
    error: ColorPalette.error[400],
    errorLight: ColorPalette.error[900],
    warning: ColorPalette.warning[400],
    warningLight: ColorPalette.warning[900],
    
    // Border Colors
    border: ColorPalette.neutral[700],
    borderLight: ColorPalette.neutral[800],
    borderDark: ColorPalette.neutral[600],
    
    // Icon Colors
    icon: ColorPalette.neutral[400],
    iconSecondary: ColorPalette.neutral[500],
    iconTertiary: ColorPalette.neutral[600],
    
    // Tab Colors
    tint: ColorPalette.neutral[0],
    tabIconDefault: ColorPalette.neutral[500],
    tabIconSelected: ColorPalette.neutral[0],
  },
};

// Component Styles
export const ComponentStyles = {
  card: {
    padding: Spacing.component,
    borderRadius: BorderRadius.card,
    ...Shadows.card,
  },
  
  button: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.button,
    ...Typography.styles.button,
  },
  
  buttonSmall: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.button,
    ...Typography.styles.buttonSmall,
  },
  
  input: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.input,
    borderWidth: 1,
    ...Typography.styles.body,
  },
  
  listItem: {
    paddingHorizontal: Spacing.component,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.base,
  },
  
  section: {
    marginBottom: Spacing.section,
    padding: Spacing.component,
    borderRadius: BorderRadius.card,
  },
};

// Utility functions
export const getTypographyStyle = (styleName: keyof typeof Typography.styles) => {
  return Typography.styles[styleName];
};

export const getSpacing = (size: keyof typeof Spacing) => {
  return Spacing[size];
};

export const getColor = (theme: 'light' | 'dark', colorName: keyof typeof Colors.light) => {
  return Colors[theme][colorName];
};
