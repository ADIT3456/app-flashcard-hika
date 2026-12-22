// screens/SessionSetupScreen.js — Pilih kategori & urutan flashcard karakter
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall } from '../components/theme';
import { ScreenHeader, SectionHeader, PillButton } from '../components/ui';
import Mascot from '../components/Mascot';

const CATEGORIES = [
  { id: 'hiragana', title: 'Hiragana', char: 'あ', desc: '46 karakter dasar', bg: colors.lightBlue, fg: colors.blue },
  { id: 'katakana', title: 'Katakana', char: 'ア', desc: '46 karakter dasar', bg: colors.pink, fg: colors.rose },
];

const MODES = [
  { id: 'sequential', title: 'Berurutan', desc: 'A-I-U-E-O, sesuai urutan gojuon', icon: 'list', bg: colors.mint, fg: colors.greenDark },
  { id: 'random', title: 'Acak', desc: 'Urutan diacak setiap sesi', icon: 'shuffle', bg: colors.cream, fg: '#B7791F' },
];

export default function SessionSetupScreen({ route, navigation }) {
  const [type, setType] = useState(route?.params?.type || 'hiragana');
  const [mode, setMode] = useState('sequential');

  const start = () => navigation.navigate('Flashcard', { type, mode });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Flashcard Karakter" onBack={() => navigation.goBack()} />

        <View style={styles.hero}>
          <View style={styles.heroCircle} />
          <View style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
            <Text style={styles.heroKicker}>SESI FLASHCARD</Text>
            <Text style={styles.heroTitle}>Hafalkan kana{'\n'}satu per satu</Text>
            <Text style={styles.heroDesc}>Ketuk kartu untuk melihat romaji, dengarkan audionya.</Text>
          </View>
          <Mascot size={112} />
        </View>

        <SectionHeader title="Pilih Kategori" />
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => {
            const active = type === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.categoryCard, active && styles.categoryCardActive]}
                activeOpacity={0.88}
                onPress={() => setType(c.id)}
              >
                {active && (
                  <View style={styles.checkBadge}>
                    <Feather name="check" size={14} color={colors.ink} />
                  </View>
                )}
                <View style={[styles.categoryCharBox, { backgroundColor: c.bg }]}>
                  <Text style={[styles.categoryChar, { color: c.fg }]}>{c.char}</Text>
                </View>
                <Text style={styles.categoryTitle}>{c.title}</Text>
                <Text style={styles.categoryDesc}>{c.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SectionHeader title="Urutan Belajar" />
        <View style={styles.modeList}>
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.modeCard, active && styles.modeCardActive]}
                activeOpacity={0.88}
                onPress={() => setMode(m.id)}
              >
                <View style={[styles.modeIcon, { backgroundColor: m.bg }]}>
                  <Feather name={m.icon} size={22} color={m.fg} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.modeTitle}>{m.title}</Text>
                  <Text style={styles.modeDesc}>{m.desc}</Text>
                </View>
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <Feather name="check" size={15} color={colors.white} />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <PillButton label="Mulai Flashcard" icon="play" onPress={start} style={styles.startBtn} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
  hero: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.blue,
    borderRadius: 32, padding: 22, marginBottom: 26, overflow: 'hidden', ...shadow,
  },
  heroCircle: { position: 'absolute', right: -50, top: -70, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)' },
  heroKicker: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.yellow, letterSpacing: 1.2, marginBottom: 7 },
  heroTitle: { fontSize: 25, lineHeight: 31, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  heroDesc: { fontSize: 13, lineHeight: 19, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: '#D6E4FF', marginTop: 8 },
  categoryRow: { flexDirection: 'row', gap: 13, marginBottom: 26 },
  categoryCard: {
    flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: 28, padding: 18,
    alignItems: 'center', borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  categoryCardActive: { borderColor: colors.blue, backgroundColor: '#F7FAFF' },
  checkBadge: {
    position: 'absolute', top: 12, right: 12, width: 26, height: 26, borderRadius: 13,
    backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },
  categoryCharBox: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  categoryChar: { fontSize: 42, fontWeight: '700', includeFontPadding: false },
  categoryTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  categoryDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 3, textAlign: 'center' },
  modeList: { gap: 12, marginBottom: 28 },
  modeCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white,
    borderRadius: 26, padding: 17, borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  modeCardActive: { borderColor: colors.blue, backgroundColor: '#F7FAFF' },
  modeIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  modeTitle: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  modeDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17, marginTop: 2 },
  radio: {
    width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: colors.line,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, backgroundColor: colors.white,
  },
  radioActive: { backgroundColor: colors.blue, borderColor: colors.blue },
  startBtn: { paddingVertical: 18 },
});
