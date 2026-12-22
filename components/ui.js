// components/ui.js
// Komponen bersama sesuai sistem desain Hika.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadowSmall } from './theme';

export function ProgressBar({ percent = 0, color = colors.blue, height = 8, trackColor = colors.track }) {
  const pct = Math.max(0, Math.min(100, percent || 0));
  return (
    <View style={{ height, backgroundColor: trackColor, borderRadius: height / 2, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: height / 2 }} />
    </View>
  );
}

export function SectionHeader({ title, actionLabel, onAction, subtitle }) {
  return (
    <View style={styles.sectionRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}
      </View>
      {!!actionLabel && (
        <TouchableOpacity onPress={onAction} activeOpacity={0.7} style={styles.actionRow}>
          <Text style={styles.actionText}>{actionLabel}</Text>
          <Feather name="arrow-right" size={16} color={colors.blue} />
        </TouchableOpacity>
      )}
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <TouchableOpacity
            key={opt.id}
            style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            onPress={() => onChange(opt.id)}
            activeOpacity={0.85}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function PillButton({ label, icon, onPress, variant = 'yellow', style, textStyle, disabled }) {
  const bg = variant === 'yellow' ? colors.yellow : variant === 'blue' ? colors.blue : colors.white;
  const fg = variant === 'blue' ? colors.white : variant === 'white' ? colors.blue : colors.ink;
  return (
    <TouchableOpacity
      style={[styles.pillBtn, { backgroundColor: bg }, variant === 'white' && styles.pillBtnWhite, disabled && { opacity: 0.45 }, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      {!!icon && <Feather name={icon} size={18} color={fg} />}
      <Text style={[styles.pillBtnText, { color: fg }, textStyle]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function IconCircle({ icon, bg = colors.lightBlue, color = colors.blue, size = 44, iconSize = 22 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={icon} size={iconSize} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 20, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  sectionSub: { fontSize: 13, color: colors.muted, marginTop: 2, fontWeight: '600', fontFamily: 'Figtree_600SemiBold' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  segmented: {
    flexDirection: 'row', backgroundColor: '#E4EEFD', borderRadius: radius.pill,
    padding: 5, gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 11, alignItems: 'center', borderRadius: radius.pill },
  segmentBtnActive: { backgroundColor: colors.white, ...shadowSmall },
  segmentText: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  segmentTextActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  pillBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    paddingVertical: 15, paddingHorizontal: 22, borderRadius: radius.pill,
    ...shadowSmall,
  },
  pillBtnWhite: { borderWidth: 1.5, borderColor: colors.line },
  pillBtnText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  screenHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },
  screenHeaderTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  screenHeaderRight: { minWidth: 48, alignItems: 'flex-end' },
});

/** Avatar wajah kuning tersenyum (preview 01/05/06). */
export function AvatarFace({ size = 54 }) {
  const s = size / 54;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.yellow, ...shadowSmall }}>
      <View style={{ position: 'absolute', top: 20 * s, left: 15 * s, width: 5 * s, height: 8 * s, borderRadius: 3 * s, backgroundColor: colors.ink }} />
      <View style={{ position: 'absolute', top: 20 * s, right: 15 * s, width: 5 * s, height: 8 * s, borderRadius: 3 * s, backgroundColor: colors.ink }} />
      <View style={{
        position: 'absolute', alignSelf: 'center', top: 24 * s, width: 20 * s, height: 14 * s,
        borderRadius: 10 * s, borderBottomWidth: Math.max(2, 2.5 * s), borderColor: colors.ink,
      }} />
      <View style={{ position: 'absolute', top: 30 * s, left: 6 * s, width: 9 * s, height: 6 * s, borderRadius: 3 * s, backgroundColor: '#FF9EBB' }} />
      <View style={{ position: 'absolute', top: 30 * s, right: 6 * s, width: 9 * s, height: 6 * s, borderRadius: 3 * s, backgroundColor: '#FF9EBB' }} />
    </View>
  );
}

/** Header layar sekunder: tombol kembali bulat + judul tengah + slot kanan. */
export function ScreenHeader({ title, onBack, right }) {
  return (
    <View style={styles.screenHeader}>
      <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.85} accessibilityLabel="Kembali">
        <Feather name="arrow-left" size={22} color={colors.ink} />
      </TouchableOpacity>
      <Text style={styles.screenHeaderTitle}>{title}</Text>
      <View style={styles.screenHeaderRight}>{right}</View>
    </View>
  );
}
