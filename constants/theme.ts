import { Easing } from 'react-native';

const shared = {
  primary: '#1F5C1A',
  primaryPressed: '#194B15',
  fresh: '#6DAF2F',
  chip: '#C9E8A0',
  chipPressed: '#BCE18D',
  chipText: '#14261A',
  onPrimary: '#FFFFFF',
  accent: '#F59E0B',
  heart: '#E5484D',
  dangerPressed: '#D33D42',
  dangerSurface: 'rgba(229,72,77,0.10)',
  dangerBorder: 'rgba(229,72,77,0.25)',
  mediumSurface: 'rgba(245,158,11,0.15)',
  hardSurface: 'rgba(229,72,77,0.12)',
  sheetOverlay: 'rgba(0,0,0,0.40)',
  dialogOverlay: 'rgba(0,0,0,0.45)',
};

export const colors = {
  light: {
    ...shared,
    bg: '#F6F8F1',
    surface: '#FFFFFF',
    surfaceElevated: '#F6F8F1',
    text: '#14261A',
    textSoft: '#14261A',
    textMuted: '#5C6F61',
    border: 'rgba(20,38,26,0.08)',
    inputBorder: 'rgba(20,38,26,0.12)',
    outline: 'rgba(31,92,26,0.25)',
    focus: '#1F5C1A',
    link: '#1F5C1A',
    easySurface: 'rgba(201,232,160,0.60)',
    easyText: '#1F5C1A',
    mediumText: '#934308',
    dangerText: '#B32433',
  },
  dark: {
    ...shared,
    bg: '#0F1A12',
    surface: '#17261B',
    surfaceElevated: '#1E3224',
    text: '#F1F6EE',
    textSoft: '#E7EFE4',
    textMuted: '#9AB09E',
    border: 'rgba(255,255,255,0.08)',
    inputBorder: 'rgba(255,255,255,0.12)',
    outline: 'rgba(201,232,160,0.25)',
    focus: '#6DAF2F',
    link: '#C9E8A0',
    easySurface: 'rgba(109,175,47,0.20)',
    easyText: '#C9E8A0',
    mediumText: '#FBBF24',
    dangerText: '#FF999D',
  },
};

export const fonts = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  heading: 'Poppins_600SemiBold',
  title: 'Poppins_700Bold',
};

export const radius = {
  input: 14, image: 16, card: 20, panel: 24, sheet: 28, pill: 999,
};

export const shadows = {
  card: '0px 6px 20px rgba(20,38,26,0.06)',
  compact: '0px 4px 16px rgba(20,38,26,0.05)',
  panel: '0px 6px 20px rgba(20,38,26,0.05)',
  row: '0px 2px 10px rgba(20,38,26,0.04)',
  button: '0px 8px 20px rgba(31,92,26,0.22)',
  create: '0px 8px 20px rgba(31,92,26,0.34)',
  sheet: '0px -12px 32px rgba(0,0,0,0.18)',
};

export const motion = {
  fast: 120, base: 220, slow: 360,
  easing: Easing.bezier(0.22, 1, 0.36, 1),
};
