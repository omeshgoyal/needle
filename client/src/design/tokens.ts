/**
 * Needle Design System Tokens
 * Editorial Dark Aesthetic: #111111 Background, #1C1C1C Surface, #F28C45 Warm Orange Accent
 * Direct-to-Artist Independent Music Platform
 */

export const colors = {
  // Canvas & Surfaces
  bg: '#111111',
  surface: '#1C1C1C',
  surfaceHover: '#252525',
  surfaceActive: '#2C2C2C',
  card: '#181818',
  cardHover: '#1F1F1F',
  modal: '#1A1A1A',
  overlay: 'rgba(10, 10, 10, 0.85)',

  // Borders & Dividers
  border: '#2C2C2C',
  borderLight: '#3A3A3A',
  borderSubtle: '#222222',
  borderAccent: '#F28C45',

  // Primary Accent (Warm Vinyl Ember)
  accent: '#F28C45',
  accentHover: '#E07B34',
  accentLight: '#FF9E5C',
  accentMuted: 'rgba(242, 140, 69, 0.15)',
  accentGlow: 'rgba(242, 140, 69, 0.35)',
  accentSubtle: 'rgba(242, 140, 69, 0.08)',

  // Editorial Typography
  textPrimary: '#F5F1EA',   // Editorial off-white cream
  textSecondary: '#D0CBC3', // Soft warm light gray
  textMuted: '#A5A5A5',     // Secondary meta text
  textSubtle: '#6B6B6B',    // Disabled / tertiary watermark
  textInverse: '#111111',   // Dark text on warm orange badges

  // Functional Status
  success: '#38A169',
  warning: '#D97706',
  error: '#E53E3E',
  info: '#3182CE',

  // Discovery Mood Palette
  moods: {
    Dreamy: {
      color: '#B794F4',
      bg: 'rgba(183, 148, 244, 0.15)',
      border: 'rgba(183, 148, 244, 0.35)',
      icon: 'dreamy',
      label: 'Dreamy',
      description: 'Ethereal reverb, floating textures, and surreal melodies',
    },
    Energetic: {
      color: '#F6AD55',
      bg: 'rgba(246, 173, 85, 0.15)',
      border: 'rgba(246, 173, 85, 0.35)',
      icon: 'energetic',
      label: 'Energetic',
      description: 'Driving rhythms, dynamic percussion, and high pulse',
    },
    Calm: {
      color: '#68D391',
      bg: 'rgba(104, 211, 145, 0.15)',
      border: 'rgba(104, 211, 145, 0.35)',
      icon: 'calm',
      label: 'Calm',
      description: 'Gentle acoustic warmth, slow ambient tides, peaceful spaces',
    },
    Melancholic: {
      color: '#63B3ED',
      bg: 'rgba(99, 179, 237, 0.15)',
      border: 'rgba(99, 179, 237, 0.35)',
      icon: 'melancholic',
      label: 'Melancholic',
      description: 'Minor keys, reflective tape warmth, haunting longing',
    },
    Focused: {
      color: '#4FD1C5',
      bg: 'rgba(79, 209, 197, 0.15)',
      border: 'rgba(79, 209, 197, 0.35)',
      icon: 'focused',
      label: 'Focused',
      description: 'Hypnotic modular loops, deep groove, no distractions',
    },
    Atmospheric: {
      color: '#FC8181',
      bg: 'rgba(252, 129, 129, 0.15)',
      border: 'rgba(252, 129, 129, 0.35)',
      icon: 'atmospheric',
      label: 'Atmospheric',
      description: 'Cinematic drone, expansive field recordings, heavy mood',
    },
  },
} as const;

export const typography = {
  fontSans: "'Inter', system-ui, -apple-system, sans-serif",
  fontSerif: "'Newsreader', Georgia, serif",
  fontMono: "'JetBrains Mono', Menlo, monospace",
  scales: {
    xs: { fontSize: '0.75rem', lineHeight: '1rem', letterSpacing: '0.02em' },
    sm: { fontSize: '0.875rem', lineHeight: '1.25rem', letterSpacing: '0.01em' },
    base: { fontSize: '1rem', lineHeight: '1.5rem', letterSpacing: '0' },
    lg: { fontSize: '1.125rem', lineHeight: '1.75rem', letterSpacing: '-0.01em' },
    xl: { fontSize: '1.25rem', lineHeight: '1.75rem', letterSpacing: '-0.015em' },
    '2xl': { fontSize: '1.5rem', lineHeight: '2rem', letterSpacing: '-0.02em' },
    '3xl': { fontSize: '1.875rem', lineHeight: '2.25rem', letterSpacing: '-0.025em' },
    '4xl': { fontSize: '2.25rem', lineHeight: '2.5rem', letterSpacing: '-0.03em' },
    '5xl': { fontSize: '3rem', lineHeight: '1.15', letterSpacing: '-0.035em' },
  },
} as const;

export const layout = {
  headerHeight: '64px',
  playerBarHeight: '84px',
  maxContentWidth: '1360px',
  containerPadding: 'px-4 sm:px-6 lg:px-8',
} as const;

export const shadows = {
  card: '0 4px 20px -2px rgba(0, 0, 0, 0.65)',
  cardHover: '0 12px 32px -4px rgba(0, 0, 0, 0.8), 0 0 20px -2px rgba(242, 140, 69, 0.15)',
  elevated: '0 20px 45px -10px rgba(0, 0, 0, 0.85), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
  accentGlow: '0 0 24px rgba(242, 140, 69, 0.35)',
  playerBar: '0 -8px 30px -4px rgba(0, 0, 0, 0.8)',
} as const;

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  default: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  smooth: '350ms cubic-bezier(0.16, 1, 0.3, 1)',
} as const;

/**
 * Backward-compatible single export for frontend code
 */
export const designTokens = {
  colors,
  typography,
  moods: colors.moods,
  layout,
  shadows,
  transitions,
} as const;

export type MoodKey = keyof typeof colors.moods;

export default designTokens;
