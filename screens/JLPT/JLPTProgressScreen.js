// screens/JLPT/JLPTProgressScreen.js
// Progres & statistik JLPT per level/bagian — gaya daftar mengikuti redesign Hika
// (tab bar tetap tampil, sama seperti layar daftar lain)

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { getJLPTDetailedProgress } from '../../db';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../../components/theme';
import { ProgressBar, ScreenHeader, SectionHeader, Segmented, IconCircle } from '../../components/ui';

const JLPT_SECTIONS_INFO = [
  { id: 'moji_goi', label: 'Huruf & Kosakata', sub: 'MOJI & GOI', icon: 'book-open', bg: colors.lightBlue, fg: colors.blue },
  { id: 'bunpou', label: 'Tata Bahasa', sub: 'BUNPOU', icon: 'edit-3', bg: colors.cream, fg: '#C98A00' },
  { id: 'dokkai', label: 'Pemahaman Bacaan', sub: 'DOKKAI', icon: 'book', bg: colors.mint, fg: colors.greenDark },
  { id: 'choukai', label: 'Pemahaman Dengar', sub: 'CHOUKAI', icon: 'headphones', bg: colors.pink, fg: colors.rose },
];

export default function JLPTProgressScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [level, setLevel] = useState('N5');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const data = await getJLPTDetailedProgress(level);
        setStats(data);
      } catch (err) {
        console.warn('Error loading JLPT progress:', err);
      } finally {
        setLoading(false);
      }
    }
    if (isFocused) {
      loadData();
    }
  }, [level, isFocused]);

  const totalAttempts = stats?.totalAttempts || 0;
  const totalCorrect = stats?.totalCorrect || 0;
  const overallAccuracy = stats?.overallAccuracy || 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Progres JLPT" onBack={() => navigation.goBack()} />

        <View style={styles.segmentedWrap}>
          <Segmented
            options={['N5', 'N4', 'N3'].map((lvl) => ({ id: lvl, label: `JLPT ${lvl}` }))}
            value={level}
            onChange={setLevel}
          />
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.blue} />
            <Text style={styles.loadingText}>Memuat progres {level}…</Text>
          </View>
        ) : (
          <>
            {/* Ringkasan performa */}
            <View style={styles.overviewCard}>
              <View style={styles.decorCircle} />
              <View style={styles.overviewHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.overviewKicker}>PERFORMA KESELURUHAN</Text>
                  <Text style={styles.overviewTitle}>JLPT {level}</Text>
                </View>
                <View style={styles.accuracyPill}>
                  <Feather name="target" size={15} color={colors.ink} />
                  <Text style={styles.accuracyPillText}>{overallAccuracy}%</Text>
                </View>
              </View>
              <ProgressBar percent={overallAccuracy} color={colors.yellow} trackColor="rgba(255,255,255,0.28)" height={10} />
              <View style={styles.overviewRow}>
                <View style={styles.overviewBox}>
                  <Text style={styles.overviewNum}>{overallAccuracy}%</Text>
                  <Text style={styles.overviewLabel}>Akurasi Total</Text>
                </View>
                <View style={styles.overviewDivider} />
                <View style={styles.overviewBox}>
                  <Text style={styles.overviewNum}>{totalAttempts}</Text>
                  <Text style={styles.overviewLabel}>Total Dikerjakan</Text>
                </View>
                <View style={styles.overviewDivider} />
                <View style={styles.overviewBox}>
                  <Text style={styles.overviewNum}>{totalCorrect}</Text>
                  <Text style={styles.overviewLabel}>Jawaban Benar</Text>
                </View>
              </View>
            </View>

            {/* Penguasaan per bagian */}
            <SectionHeader title="Penguasaan Per Bagian" />
            <View style={styles.sectionList}>
              {JLPT_SECTIONS_INFO.map((sec) => {
                const stat = stats?.sections?.[sec.id] || { total: 0, attempts: 0, correct: 0 };
                const secAcc = stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : 0;

                return (
                  <View key={sec.id} style={styles.secCard}>
                    <View style={styles.secTop}>
                      <IconCircle icon={sec.icon} bg={sec.bg} color={sec.fg} size={50} iconSize={23} />
                      <View style={styles.secTitleWrap}>
                        <Text style={styles.secTitle} numberOfLines={1}>{sec.label}</Text>
                        <Text style={styles.secSub}>{sec.sub}</Text>
                      </View>
                      <Text style={[styles.secAcc, { color: sec.fg }]}>{secAcc}%</Text>
                    </View>

                    <ProgressBar
                      percent={secAcc}
                      height={9}
                      color={secAcc >= 70 ? colors.green : secAcc >= 40 ? colors.yellow : colors.blueSoft}
                    />

                    <View style={styles.secBottom}>
                      <Text style={styles.secDetail}>
                        {stat.correct} benar dari {stat.attempts} percobaan ({stat.total} soal tersedia)
                      </Text>
                      <TouchableOpacity
                        style={styles.practicePill}
                        activeOpacity={0.85}
                        onPress={() => navigation.navigate('JLPTPractice', { level, section: sec.id })}
                      >
                        <Text style={styles.practicePillText}>Latihan</Text>
                        <Feather name="arrow-right" size={14} color={colors.blue} />
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  segmentedWrap: { marginBottom: 20 },
  loadingBox: { paddingVertical: 48, alignItems: 'center' },
  loadingText: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  overviewCard: {
    backgroundColor: colors.blue, borderRadius: 32, padding: 22,
    marginBottom: 26, overflow: 'hidden', ...shadow,
  },
  decorCircle: { position: 'absolute', top: -70, right: -50, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)' },
  overviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  overviewKicker: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.yellow, letterSpacing: 1.1, marginBottom: 5 },
  overviewTitle: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  accuracyPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.yellow,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, flexShrink: 0,
  },
  accuracyPillText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  overviewRow: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  overviewBox: { flex: 1, minWidth: 0, alignItems: 'center' },
  overviewNum: { fontSize: 22, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginBottom: 3 },
  overviewLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: '#D6E4FF', textAlign: 'center' },
  overviewDivider: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.3)' },

  sectionList: { gap: 13 },
  secCard: { backgroundColor: colors.white, borderRadius: 28, padding: 18, ...shadowSmall },
  secTop: { flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 15 },
  secTitleWrap: { flex: 1, minWidth: 0 },
  secTitle: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  secSub: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.faint, letterSpacing: 0.8, marginTop: 3 },
  secAcc: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', flexShrink: 0 },
  secBottom: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  secDetail: { flex: 1, minWidth: 0, fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17 },
  practicePill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.lightBlue,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, flexShrink: 0,
  },
  practicePillText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
});
