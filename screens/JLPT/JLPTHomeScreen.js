// screens/JLPT/JLPTHomeScreen.js
// Pusat Latihan & Simulasi Ujian JLPT — redesign paket Hika (preview 04-jlpt-training)

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { getJLPTStatsSummary, getJLPTDetailedProgress } from '../../db';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../../components/theme';
import { ProgressBar, SectionHeader, Segmented } from '../../components/ui';

export const JLPT_SECTIONS_LIST = [
  { id: 'moji_goi', label: 'Huruf & Kosakata', sub: 'MOJI & GOI', icon: 'book-open', bg: colors.lightBlue, fg: colors.blue },
  { id: 'bunpou', label: 'Tata Bahasa', sub: 'BUNPOU', icon: 'edit-3', bg: colors.cream, fg: '#C98A00' },
  { id: 'dokkai', label: 'Pemahaman Bacaan', sub: 'DOKKAI', icon: 'book', bg: colors.mint, fg: colors.greenDark },
  { id: 'choukai', label: 'Pemahaman Dengar', sub: 'CHOUKAI', icon: 'headphones', bg: colors.pink, fg: colors.rose },
];

export default function JLPTHomeScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [level, setLevel] = useState('N5'); // 'N5' | 'N4' | 'N3'
  const [stats, setStats] = useState({ answered: 0, correct: 0, total: 0, accuracy: 0 });
  const [sectionStats, setSectionStats] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = async (lvl) => {
    try {
      setLoading(true);
      const [summary, detailed] = await Promise.all([
        getJLPTStatsSummary(lvl),
        getJLPTDetailedProgress(lvl).catch(() => null),
      ]);
      setStats(summary);
      setSectionStats(detailed?.sections || {});
    } catch (err) {
      console.warn('Error loading JLPT stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      loadData(level);
    }
  }, [isFocused, level]);

  // Bagian terkuat & fokus dari akurasi asli per bagian.
  const ranked = JLPT_SECTIONS_LIST
    .map((sec) => {
      const s = sectionStats[sec.id] || { total: 0, attempts: 0, correct: 0 };
      return { ...sec, ...s, acc: s.attempts > 0 ? s.correct / s.attempts : null };
    })
    .filter((s) => s.acc !== null)
    .sort((a, b) => b.acc - a.acc);
  const strongest = ranked[0];
  const focus = ranked.length > 1 ? ranked[ranked.length - 1] : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>JLPT Training</Text>
            <Text style={styles.headerSub}>Pusat latihan & simulasi ujian</Text>
          </View>
          <TouchableOpacity style={styles.historyBtn} activeOpacity={0.85} onPress={() => navigation.navigate('JLPTProgress')}>
            <Feather name="clock" size={17} color={colors.ink} />
            <Text style={styles.historyText}>Riwayat</Text>
          </TouchableOpacity>
        </View>

        <Segmented
          value={level}
          onChange={setLevel}
          options={['N5', 'N4', 'N3'].map((lvl) => ({ id: lvl, label: `JLPT ${lvl}` }))}
        />

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.summaryTitle}>Target Level {level}</Text>
              <Text style={styles.summarySub}>
                {stats.answered} dari {stats.total} soal starter dikerjakan
              </Text>
            </View>
            <View style={styles.accBadge}>
              <Text style={styles.accValue}>{stats.accuracy}%</Text>
              <Text style={styles.accLabel}>Akurasi</Text>
            </View>
          </View>
          <ProgressBar percent={(stats.answered / Math.max(stats.total, 1)) * 100} />
          {(strongest || focus) && (
            <View style={styles.insightRow}>
              {!!strongest && (
                <View style={styles.insightItem}>
                  <Feather name="trending-up" size={15} color={colors.green} />
                  <Text style={[styles.insightText, { color: colors.greenDark }]}>Kuat di {strongest.sub}</Text>
                </View>
              )}
              {!!focus && focus.id !== strongest?.id && (
                <Text style={[styles.insightText, { color: colors.rose }]}>Fokus: {focus.sub}</Text>
              )}
            </View>
          )}
        </View>

        <TouchableOpacity
          style={styles.mockBanner}
          activeOpacity={0.88}
          onPress={() => navigation.navigate('JLPTMockTest', { level })}
        >
          <View style={styles.mockCircle} />
          <View style={styles.mockIcon}>
            <Feather name="clock" size={30} color={colors.yellow} />
          </View>
          <View style={{ flex: 1, zIndex: 1 }}>
            <View style={styles.mockTag}>
              <Text style={styles.mockTagText}>SIMULASI LENGKAP</Text>
            </View>
            <Text style={styles.mockTitle}>Simulasi Ujian Resmi {level}</Text>
            <Text style={styles.mockSub}>Semua bagian berurutan · batas waktu · skor berbobot</Text>
          </View>
          <View style={styles.mockArrow}>
            <Feather name="arrow-right" size={22} color={colors.ink} />
          </View>
        </TouchableOpacity>

        <SectionHeader title="Latihan per Bagian" subtitle="Pilih bagian untuk fokus memahami" />
        <View style={styles.sectionsGrid}>
          {JLPT_SECTIONS_LIST.map((sec) => {
            const s = sectionStats[sec.id] || { total: 0, attempts: 0, correct: 0 };
            const donePct = s.total > 0 ? Math.min(100, (Math.min(s.attempts, s.total) / s.total) * 100) : 0;
            return (
              <TouchableOpacity
                key={sec.id}
                style={[styles.sectionCard, { backgroundColor: sec.bg }]}
                onPress={() => navigation.navigate('JLPTPractice', { level, section: sec.id })}
                activeOpacity={0.85}
              >
                <View style={styles.secTopRow}>
                  <View style={styles.secIconBox}>
                    <Feather name={sec.icon} size={23} color={sec.fg} />
                  </View>
                  <View style={styles.secArrow}>
                    <Feather name="arrow-right" size={16} color={sec.fg} />
                  </View>
                </View>
                <View style={styles.secMetaRow}>
                  <Text style={[styles.secTag, { color: sec.fg }]}>{sec.sub}</Text>
                  <Text style={[styles.secCount, { color: sec.fg }]}>{s.correct}/{s.total}</Text>
                </View>
                <Text style={styles.secTitle}>{sec.label}</Text>
                <ProgressBar percent={donePct} color={sec.fg} height={6} trackColor="rgba(255,255,255,0.75)" />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: TAB_BAR_CLEARANCE },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  headerTitle: { fontSize: 29, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  headerSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 2 },
  historyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.white,
    paddingHorizontal: 17, paddingVertical: 12, borderRadius: radius.pill, ...shadowSmall,
  },
  historyText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },

  summaryCard: {
    backgroundColor: colors.white, borderRadius: radius.card, padding: 20,
    marginTop: 16, marginBottom: 16, ...shadow,
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  summaryTitle: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  summarySub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 3 },
  accBadge: {
    backgroundColor: colors.lightBlue, borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center',
  },
  accValue: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  accLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  insightRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 13 },
  insightItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  insightText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },

  mockBanner: {
    backgroundColor: colors.navy, borderRadius: 32, padding: 21, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 26, ...shadow,
  },
  mockCircle: {
    position: 'absolute', right: -46, top: -60, width: 170, height: 170,
    borderRadius: 85, backgroundColor: 'rgba(255,255,255,0.08)',
  },
  mockIcon: {
    width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },
  mockTag: {
    backgroundColor: 'rgba(255,255,255,0.14)', alignSelf: 'flex-start',
    paddingHorizontal: 11, paddingVertical: 5, borderRadius: radius.pill, marginBottom: 8,
  },
  mockTagText: { fontSize: 9, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', letterSpacing: 1, color: colors.yellow },
  mockTitle: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginBottom: 4, lineHeight: 23 },
  mockSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.78)', lineHeight: 17 },
  mockArrow: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: colors.yellow,
    alignItems: 'center', justifyContent: 'center', zIndex: 1,
  },

  sectionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 13 },
  sectionCard: { width: '48%', flexGrow: 1, borderRadius: 26, padding: 16, minHeight: 158 },
  secTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  secIconBox: {
    width: 48, height: 48, borderRadius: 17, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  secArrow: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  secMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  secTag: { fontSize: 10, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', letterSpacing: 0.6 },
  secCount: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  secTitle: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, lineHeight: 21, marginBottom: 13, minHeight: 42 },
});
