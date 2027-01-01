// Single source of design values for the app. Change colours and sizes here only.
export const colors = {
  primary: '#7F2F80', // headers, main buttons, active tab
  accent: '#F45B69', // like icon, highlights (not for small text: contrast ~3.2:1 on white)
  background: '#F6F5F0', // screen background
  surface: '#FFFFFF', // cards and inputs
  tint: '#FBE9EC', // soft accent background for chips and avatars
  textPrimary: '#222222',
  textSecondary: '#5E5E5E',
  textMuted: '#8A8A8A',
  border: '#E3DFD8',
  danger: '#A32D2D',
  onPrimary: '#FFFFFF',
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const font = {
  caption: 12,
  body: 15,
  title: 18,
  heading: 22,
  display: 28,
} as const;
