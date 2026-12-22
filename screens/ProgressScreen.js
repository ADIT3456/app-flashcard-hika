// screens/ProgressScreen.js
// Progres penguasaan karakter — redesign paket Hika (preview 05-progres-karakter)

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { speakJapanese } from '../utils/speech';
import { Feather } from '@expo/vector-icons';
import { getCharacters, getProgressMap, resetDatabaseProgress, getLessonProgressMap } from '../db';
import { TOTAL_LESSONS, getActiveLesson } from '../data/lessons';
import { getMasteryLevel } from '../utils/mastery';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { Segmented, ProgressBar } from '../components/ui';

const STATUS_STYLE = {
  mastered: { bg: colors.mint, border: colors.green, dot: colors.green, romaji: colors.greenDark },
  learning: { bg: colors.cream, border: '#F2B705', dot: '#F2A007', romaji: '#B97A08' },
  unlearned: { bg: colors.white, border: colors.line, dot: '#C7D8F8', romaji: colors.faint },
};

export default function ProgressScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [filter, setFilter] = useState('all'); // 'all' | 'hiragana' | 'katakana'
  const [allItems, setAllItems] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [lessonMap, setLessonMap] = useState({});

  const refreshData = async () => {
    try {
      const [items, pMap, lMap] = await Promise.all([
        getCharacters(filter),
        getProgressMap('kana'),
        getLessonProgressMap().catch(() => ({})),
      ]);
      setAllItems(items);
      setProgressMap(pMap || {});
      setLessonMap(lMap || {});
    } catch (err) {
      console.warn('Error loading progress:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      refreshData();
    }
  }, [isFocused, filter]);

  const stats = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    let unlearned = 0;
    allItems.forEach((item) => {
      const status = progressMap[item.key]?.status || 'new';
      if (status === 'mastered') mastered++;
      else if (status === 'learning') learning++;
      else unlearned++;
    });
    const total = allItems.length;
    const percentage = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { mastered, learning, unlearned, total, percentage };
  }, [allItems, progressMap]);

  const handleReset = () => {
    Alert.alert(
      'Reset Progres',
      'Apakah kamu yakin ingin mereset semua data riwayat kuis dan level penguasaan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await resetDatabaseProgress('kana');
            refreshData();
          },
        },
      ]
    );
  };

  const playSound = (item) => {
    speakJapanese(item.char);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Progres</Text>
            <Text style={styles.headerSub}>Level penguasaan karakter</Text>
          </View>
          <View style={styles.avatar}>
            <View style={[styles.avatarEye, { left: 13 }]} />
            <View style={[styles.avatarEye, { right: 13 }]} />
            <View style={styles.avatarSmile} />
            <View style={[styles.avatarCheek, { left: 5 }]} />
            <View style={[styles.avatarCheek, { right: 5 }]} />
          </View>
        </View>

        <TouchableOpacity
          style={styles.lessonCard}
          activeOpacity={0.9}
          onPress={() => navigation.navigate('KanaTab', { screen: 'LessonPath' })}
        >
          <View style={styles.lessonIcon}>
            <Feather name="map" size={24} color={colors.white} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.lessonTitle}>Jalur Belajar</Text>
            <Text style={styles.lessonSub}>
              {Object.keys(lessonMap).length} dari {TOTAL_LESSONS} pelajaran selesai
              {getActiveLesson(lessonMap)
                ? ` · Unit ${getActiveLesson(lessonMap).unitNumber}: ${getActiveLesson(lessonMap).unitTitle}`
                : ' · semua unit tuntas'}
            </Text>
            <View style={{ marginTop: 10 }}>
              <ProgressBar
                percent={(Object.keys(lessonMap).length / TOTAL_LESSONS) * 100}
                color={colors.yellow}
                height={8}
                trackColor="rgba(255,255,255,0.35)"
              />
            </View>
          </View>
          <Feather name="arrow-right" size={21} color={colors.white} />
        </TouchableOpacity>

        <View style={styles.summaryCard}>
          <View style={styles.ringOuter}>
            <View
              style={[
                styles.ringProgress,
                {
                  borderTopColor: colors.blue,
                  borderRightColor: stats.percentage > 25 ? colors.blue : colors.track,
                  borderBottomColor: stats.percentage > 50 ? colors.blue : colors.track,
                  borderLeftColor: stats.percentage > 75 ? colors.blue : colors.track,
                  transform: [{ rotate: '-45deg' }],
                },
              ]}
            />
            <View style={styles.ringCenter}>
              <Text style={styles.summaryPercent}>{stats.percentage}%</Text>
              <Text style={styles.summaryPercentSub}>dikuasai</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTotal}>Total {stats.total} karakter</Text>
            {[
              { label: 'Mahir', value: stats.mastered, dot: colors.green },
              { label: 'Belajar', value: stats.learning, dot: '#F2A007' },
              { label: 'Belum', value: stats.unlearned, dot: '#C7D8F8' },
            ].map((row) => (
              <View key={row.label} style={styles.statRow}>
                <View style={[styles.statDot, { backgroundColor: row.dot }]} />
                <Text style={styles.statLabel}>{row.label}</Text>
                <Text style={styles.statValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>

        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'Semua (92)' },
            { id: 'hiragana', label: 'Hiragana (46)' },
            { id: 'katakana', label: 'Katakana (46)' },
          ]}
        />

        <View style={styles.gridHeader}>
          <Text style={styles.gridTitle}>Koleksi Karakter</Text>
          <Text style={styles.tapHint}>Ketuk untuk audio</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.blue} style={{ marginTop: 30 }} />
        ) : (
          <View style={styles.charGrid}>
            {allItems.map((item) => {
              const level = progressMap[item.key]?.mastery || getMasteryLevel(progressMap[item.key]) || 'unlearned';
              const cfg = STATUS_STYLE[level] || STATUS_STYLE.unlearned;
              const itemStat = progressMap[item.key] || { attempts: 0, streak: 0 };
              return (
                <TouchableOpacity
                  key={item.key}
                  style={[styles.charBox, { backgroundColor: cfg.bg, borderColor: cfg.border }]}
                  onPress={() => playSound(item)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.charDot, { backgroundColor: cfg.dot }]} />
                  <Text style={styles.boxChar}>{item.char}</Text>
                  <Text style={[styles.boxRomaji, { color: cfg.romaji }]}>{item.romaji}</Text>
                  {itemStat.attempts > 0 && itemStat.streak > 1 && (
                    <View style={styles.boxStreak}>
                      <Feather name="zap" size={9} color="#C98A00" />
                      <Text style={styles.boxStreakText}>{itemStat.streak}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.legendRow}>
          <View style={styles.legendItem}><View style={[styles.statDot, { backgroundColor: colors.green }]} /><Text style={styles.legendText}>Mahir</Text></View>
          <View style={styles.legendItem}><View style={[styles.statDot, { backgroundColor: '#F2A007' }]} /><Text style={styles.legendText}>Sedang belajar</Text></View>
          <View style={styles.legendItem}><View style={[styles.statDot, { backgroundColor: '#C7D8F8' }]} /><Text style={styles.legendText}>Belum dipelajari</Text></View>
        </View>

        <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.8}>
          <Text style={styles.resetBtnText}>Reset Riwayat Progres</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: TAB_BAR_CLEARANCE },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  headerTitle: { fontSize: 30, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  headerSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 2 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.yellow, ...shadowSmall },
  avatarEye: { position: 'absolute', top: 18, width: 5, height: 8, borderRadius: 3, backgroundColor: colors.ink },
  avatarSmile: {
    position: 'absolute', alignSelf: 'center', top: 22, width: 18, height: 13, borderRadius: 9,
    borderBottomWidth: 2.5, borderColor: colors.ink,
  },
  avatarCheek: { position: 'absolute', top: 28, width: 8, height: 5, borderRadius: 3, backgroundColor: '#FF9EBB' },

  lessonCard: {
    backgroundColor: colors.blue, borderRadius: 32, padding: 20,
    flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 18, ...shadow,
  },
  lessonIcon: { width: 54, height: 54, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  lessonTitle: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  lessonSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.92)', marginTop: 3, lineHeight: 17 },
  summaryCard: {
    backgroundColor: colors.white, borderRadius: 32, padding: 22,
    flexDirection: 'row', alignItems: 'center', gap: 22, marginBottom: 18, ...shadow,
  },
  ringOuter: { width: 118, height: 118, alignItems: 'center', justifyContent: 'center' },
  ringProgress: {
    position: 'absolute', width: 118, height: 118, borderRadius: 59,
    borderWidth: 13, borderColor: colors.track,
  },
  ringCenter: { alignItems: 'center' },
  summaryPercent: { fontSize: 27, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  summaryPercentSub: { fontSize: 11, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted },
  summaryTotal: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.muted, marginBottom: 12 },
  statRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  statDot: { width: 11, height: 11, borderRadius: 6, marginRight: 10 },
  statLabel: { flex: 1, fontSize: 15, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink },
  statValue: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },

  gridHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
    marginTop: 24, marginBottom: 14,
  },
  gridTitle: { fontSize: 20, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  tapHint: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.faint },

  charGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  charBox: {
    width: '22%', flexGrow: 1, aspectRatio: 0.92, borderRadius: 24,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, position: 'relative',
  },
  charDot: { position: 'absolute', top: 10, right: 10, width: 9, height: 9, borderRadius: 5 },
  boxChar: { fontSize: 31, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, includeFontPadding: false },
  boxRomaji: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', marginTop: 3 },
  boxStreak: {
    position: 'absolute', bottom: 5, flexDirection: 'row', alignItems: 'center', gap: 1,
  },
  boxStreakText: { fontSize: 9, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: '#C98A00' },

  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 18 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendText: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginLeft: -4 },

  resetBtn: {
    marginTop: 28, alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 22,
    borderRadius: radius.pill, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.pink,
  },
  resetBtnText: { color: colors.rose, fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
});
