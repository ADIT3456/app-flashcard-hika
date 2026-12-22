// screens/QuizSetupScreen.js — Pengaturan kuis karakter kana
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { ScreenHeader, SectionHeader, PillButton, IconCircle } from '../components/ui';
import Mascot from '../components/Mascot';

const CATEGORIES = [
  { id: 'hiragana', title: 'Hiragana', char: 'あ', desc: '46 karakter', bg: colors.lightBlue, fg: colors.blue },
  { id: 'katakana', title: 'Katakana', char: 'ア', desc: '46 karakter', bg: colors.pink, fg: colors.rose },
  { id: 'all', title: 'Campuran', char: 'あア', desc: '92 karakter', bg: colors.cream, fg: '#B7791F' },
];

const QUESTION_COUNTS = [10, 20, 'all'];

export default function QuizSetupScreen({ route, navigation }) {
  const defaultCat = route?.params?.category || 'hiragana';
  const [category, setCategory] = useState(defaultCat); // 'hiragana' | 'katakana' | 'all'
  const [questionCount, setQuestionCount] = useState(10); // 10 | 20 | 'all'

  const startQuiz = () => {
    navigation.navigate('QuizPlay', { category, questionCount });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Pengaturan Kuis" onBack={() => navigation.goBack()} />

        <View style={styles.hero}>
          <View style={styles.heroCircle} />
          <View style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
            <Text style={styles.heroKicker}>SESI KUIS</Text>
            <Text style={styles.heroTitle}>Uji hafalan{'\n'}kana kamu</Text>
            <Text style={styles.heroDesc}>Tebak romaji yang tepat untuk setiap karakter.</Text>
          </View>
          <Mascot size={104} />
        </View>

        <SectionHeader title="Kategori Karakter" />
        <View style={styles.categoryRow}>
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[styles.categoryCard, active && styles.categoryCardActive]}
                activeOpacity={0.88}
                onPress={() => setCategory(c.id)}
              >
                {active && (
                  <View style={styles.checkBadge}>
                    <Feather name="check" size={13} color={colors.ink} />
                  </View>
                )}
                <View style={[styles.categoryCharBox, { backgroundColor: c.bg }]}>
                  <Text
                    style={[styles.categoryChar, { color: c.fg }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {c.char}
                  </Text>
                </View>
                <Text style={styles.categoryTitle} numberOfLines={1} adjustsFontSizeToFit>{c.title}</Text>
                <Text style={styles.categoryDesc}>{c.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <SectionHeader title="Jumlah Soal" />
        <View style={styles.countRow}>
          {QUESTION_COUNTS.map((count) => {
            const active = questionCount === count;
            return (
              <TouchableOpacity
                key={count}
                style={[styles.countCard, active && styles.countCardActive]}
                activeOpacity={0.88}
                onPress={() => setQuestionCount(count)}
              >
                {active && (
                  <View style={styles.checkBadge}>
                    <Feather name="check" size={13} color={colors.ink} />
                  </View>
                )}
                <Text style={[styles.countText, active && styles.countTextActive]}>
                  {count === 'all' ? 'Semua Karakter' : `${count} Soal`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.infoBox}>
          <IconCircle icon="info" bg={colors.white} color={colors.amber} size={44} iconSize={21} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.infoTitle}>Info Kuis</Text>
            <Text style={styles.infoDesc}>
              Kamu akan menebak Romaji yang tepat untuk karakter yang ditampilkan. Jawabanmu akan otomatis memperbarui level penguasaan karakter!
            </Text>
          </View>
        </View>

        <PillButton label="Mulai Kuis" icon="play" onPress={startQuiz} style={styles.startBtn} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },

  hero: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.blue,
    borderRadius: 32, padding: 22, marginBottom: 26, overflow: 'hidden', ...shadow,
  },
  heroCircle: {
    position: 'absolute', right: -50, top: -70, width: 190, height: 190,
    borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroKicker: {
    fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.yellow, letterSpacing: 1.2, marginBottom: 7,
  },
  heroTitle: {
    fontSize: 25, lineHeight: 31, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.white,
  },
  heroDesc: {
    fontSize: 13, lineHeight: 19, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: '#D6E4FF', marginTop: 8,
  },

  categoryRow: { flexDirection: 'row', gap: 10, marginBottom: 26 },
  categoryCard: {
    flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: radius.card,
    paddingVertical: 16, paddingHorizontal: 8, alignItems: 'center',
    borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  categoryCardActive: { borderColor: colors.blue, backgroundColor: '#F7FAFF' },
  checkBadge: {
    position: 'absolute', top: 10, right: 10, width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },
  categoryCharBox: {
    width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 6, marginBottom: 11,
  },
  categoryChar: { fontSize: 32, fontWeight: '700', includeFontPadding: false, maxWidth: '100%' },
  categoryTitle: {
    fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink, maxWidth: '100%', textAlign: 'center',
  },
  categoryDesc: {
    fontSize: 11, fontWeight: '600', fontFamily: 'Figtree_600SemiBold',
    color: colors.muted, marginTop: 3, textAlign: 'center',
  },

  countRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  countCard: {
    flex: 1, minWidth: 0, minHeight: 64, backgroundColor: colors.white,
    borderRadius: radius.cardSmall, paddingVertical: 14, paddingHorizontal: 8,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  countCardActive: { borderColor: colors.blue, backgroundColor: colors.lightBlue },
  countText: {
    fontSize: 14, lineHeight: 19, fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.muted, textAlign: 'center',
  },
  countTextActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  infoBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 13,
    backgroundColor: colors.cream, borderRadius: radius.card,
    padding: 18, marginBottom: 26, ...shadowSmall,
  },
  infoTitle: {
    fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink, marginBottom: 4,
  },
  infoDesc: {
    fontSize: 13, lineHeight: 19, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: colors.muted,
  },

  startBtn: { paddingVertical: 18 },
});
