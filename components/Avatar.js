// components/Avatar.js
// Avatar pengguna yang bisa diatur di Pengaturan: wajah warna, kana,
// maskot teman, inisial nama, atau foto dari galeri.
import React from 'react';
import { View, Text, Image } from 'react-native';
import Mascot from './Mascot';
import { colors, shadowSmall } from './theme';

export const AVATAR_PRESETS = [
  { id: 'face-yellow', label: 'Kuning', kind: 'face', bg: '#FFC83D' },
  { id: 'face-pink', label: 'Pink', kind: 'face', bg: '#FFB3CD' },
  { id: 'face-mint', label: 'Mint', kind: 'face', bg: '#8FE3C0' },
  { id: 'face-blue', label: 'Biru', kind: 'face', bg: '#9CC2FF' },
  { id: 'face-purple', label: 'Ungu', kind: 'face', bg: '#C9B8FF' },
  { id: 'face-peach', label: 'Peach', kind: 'face', bg: '#FFC4A3' },
  { id: 'kana-a', label: 'あ', kind: 'kana', bg: '#E1EEFF', char: 'あ', fg: colors.blue },
  { id: 'kana-ka', label: 'か', kind: 'kana', bg: '#DDF7E9', char: 'か', fg: '#12805C' },
  { id: 'kana-sa', label: 'さ', kind: 'kana', bg: '#FFE3EE', char: 'さ', fg: '#D6336C' },
  { id: 'kana-n', label: 'ん', kind: 'kana', bg: '#FFF5D6', char: 'ん', fg: '#B7791F' },
  { id: 'mascot-hika', label: 'Hika', kind: 'mascot', bg: '#E1EEFF', variant: 'hika' },
  { id: 'mascot-mochi', label: 'Mochi', kind: 'mascot', bg: '#EFE9FF', variant: 'mochi' },
  { id: 'mascot-kumo', label: 'Kumo', kind: 'mascot', bg: '#DDF7E9', variant: 'kumo' },
  { id: 'mascot-tora', label: 'Tora', kind: 'mascot', bg: '#FFE3EE', variant: 'tora' },
  { id: 'initial', label: 'Inisial', kind: 'initial', bg: colors.blue, fg: colors.white },
];

export function getAvatarPreset(id) {
  return AVATAR_PRESETS.find((a) => a.id === id) || AVATAR_PRESETS[0];
}

function Face({ size, bg }) {
  const s = size / 54;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg }}>
      <View style={{ position: 'absolute', top: 20 * s, left: 15 * s, width: 5 * s, height: 8 * s, borderRadius: 3 * s, backgroundColor: colors.ink }} />
      <View style={{ position: 'absolute', top: 20 * s, right: 15 * s, width: 5 * s, height: 8 * s, borderRadius: 3 * s, backgroundColor: colors.ink }} />
      <View style={{
        position: 'absolute', alignSelf: 'center', top: 24 * s, width: 20 * s, height: 14 * s,
        borderRadius: 10 * s, borderBottomWidth: Math.max(2, 2.5 * s), borderColor: colors.ink,
      }} />
      <View style={{ position: 'absolute', top: 30 * s, left: 6 * s, width: 9 * s, height: 6 * s, borderRadius: 3 * s, backgroundColor: 'rgba(255,120,160,0.65)' }} />
      <View style={{ position: 'absolute', top: 30 * s, right: 6 * s, width: 9 * s, height: 6 * s, borderRadius: 3 * s, backgroundColor: 'rgba(255,120,160,0.65)' }} />
    </View>
  );
}

export default function UserAvatar({ size = 54, avatarId, name, photoUri }) {
  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.lightBlue, ...shadowSmall }}
        accessibilityLabel="Foto avatar"
      />
    );
  }
  const preset = getAvatarPreset(avatarId);
  if (preset.kind === 'face') {
    return (
      <View style={{ borderRadius: size / 2, ...shadowSmall }}>
        <Face size={size} bg={preset.bg} />
      </View>
    );
  }
  if (preset.kind === 'mascot') {
    return (
      <View style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: preset.bg,
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...shadowSmall,
      }}>
        <Mascot size={size * 0.92} variant={preset.variant} />
      </View>
    );
  }
  const text = preset.kind === 'initial'
    ? ((name || 'H').trim().charAt(0) || 'H').toUpperCase()
    : preset.char;
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, backgroundColor: preset.bg,
      alignItems: 'center', justifyContent: 'center', ...shadowSmall,
    }}>
      <Text style={{
        fontSize: size * 0.44, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
        color: preset.fg || colors.ink, includeFontPadding: false,
      }}>{text}</Text>
    </View>
  );
}
