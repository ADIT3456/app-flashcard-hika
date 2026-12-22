// components/theme.js
// Design tokens Hika (paket redesign Desember 2026).
// Font Figtree dibundel via @expo-google-fonts/figtree, dimuat di App.js.
// Nama family per weight (paket google-fonts tidak memakai satu family + weight).

export const fonts = {
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_800ExtraBold',
};

export const colors = {
  bg: '#F3F7FF',
  blue: '#2563EB',
  blueSoft: '#4A86F5',
  navy: '#0F2A6B',
  yellow: '#FFC83D',
  orange: '#FF9F2E',
  cream: '#FFF5D6',
  mint: '#DDF7E9',
  pink: '#FFE3EE',
  lightBlue: '#E1EEFF',
  ink: '#0F1B3D',
  muted: '#6B7AA0',
  faint: '#93A3C4',
  line: '#DCE7FA',
  track: '#E3EDFD',
  white: '#FFFFFF',
  green: '#17A34A',
  greenDark: '#12805C',
  red: '#E5484D',
  rose: '#D6336C',
  amber: '#E8930C',
};

export const radius = {
  card: 28,
  cardSmall: 22,
  pill: 999,
};

export const shadow = {
  shadowColor: '#2563EB',
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.1,
  shadowRadius: 18,
  elevation: 4,
};

export const shadowSmall = {
  shadowColor: '#2563EB',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 2,
};

// Ruang bawah agar konten tidak tertutup bottom nav mengambang.
export const TAB_BAR_CLEARANCE = 116;
