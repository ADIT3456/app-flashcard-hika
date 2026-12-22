// screens/Kotoba/MinnaChapterDetailScreen.js
// Menampilkan Daftar Kosakata & Contoh Kalimat per Bab Minna no Nihongo

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../../components/theme';
import { ScreenHeader, SectionHeader, PillButton, IconCircle } from '../../components/ui';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { getVocabItems, getProgressMap } from '../../db';
import { MASTERY_CONFIG } from '../../utils/mastery';

export default function MinnaChapterDetailScreen({ route, navigation }) {
  const unitId = route?.params?.unitId;
  const bab = route?.params?.bab || 'Bab';
  const title = route?.params?.title || 'Detail Bab';

  const [words, setWords] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [items, pMap] = await Promise.all([
        getVocabItems(unitId, 'sequential'),
        getProgressMap('vocab'),
      ]);
      setWords(items);
      setProgressMap(pMap || {});
    } catch (err) {
      console.warn('Error loading chapter words:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [unitId]);

  const playAudio = (text) => {
    stopSpeaking();
    speakJapanese(text);
  };

  const startFlashcard = (mode = 'sequential') => {
    navigation.navigate('MinnaFlashcard', {
      unitId,
      bab,
      title,
      mode,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={styles.loadingText}>Memuat materi {bab}...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <ScreenHeader title={bab} onBack={() => navigation.goBack()} />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>{title}</Text>

        {/* Banner Action Flashcard */}
        <View style={styles.actionBanner}>
          <View style={styles.bannerCircle} />
          <View style={styles.bannerText}>
            <Text style={styles.bannerKicker}>FLASHCARD</Text>
            <Text style={styles.bannerTitle}>Latihan Flashcard {bab}</Text>
            <Text style={styles.bannerSubtitle}>{words.length} kosakata dasar dengan contoh kalimat</Text>
          </View>
          <View style={styles.bannerBtnRow}>
            <PillButton
              label="Mulai"
              icon="play"
              onPress={() => startFlashcard('sequential')}
              style={styles.bannerBtn}
            />
            <PillButton
              label="Acak"
              icon="shuffle"
              variant="white"
              onPress={() => startFlashcard('random')}
              style={styles.bannerBtn}
            />
          </View>
        </View>

        {/* Tes Bab Ini */}
        <TouchableOpacity
          style={styles.quizBanner}
          onPress={() => navigation.navigate('MinnaQuiz', { unitId, bab, title })}
          activeOpacity={0.85}
        >
          <IconCircle icon="edit-3" bg={colors.white} color={colors.rose} size={48} iconSize={22} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.quizBannerTitle}>Tes {bab}</Text>
            <Text style={styles.quizBannerDesc}>Uji hafalan kosakata dengan soal pilihan ganda</Text>
          </View>
          <Feather name="chevron-right" size={22} color={colors.rose} />
        </TouchableOpacity>

        <SectionHeader title={`Daftar Kosakata (${words.length})`} />

        <View style={styles.wordList}>
          {words.map((w) => {
            const p = progressMap[w.key];
            const status = p?.status || 'new';
            const mConfig = MASTERY_CONFIG[status === 'new' ? 'unlearned' : status] || MASTERY_CONFIG.unlearned;

            return (
              <View key={w.id} style={styles.wordCard}>
                <View style={styles.cardTop}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.wordLine}>
                      <Text style={styles.wordText}>{w.word}</Text>
                      <Text style={styles.readingText}>[{w.reading}]</Text>
                    </View>
                    <Text style={styles.meaningText}>{w.meaning_id}</Text>
                  </View>

                  <TouchableOpacity
                    style={styles.soundBtn}
                    onPress={() => playAudio(w.word)}
                    activeOpacity={0.85}
                    accessibilityLabel="Dengarkan pengucapan kata"
                  >
                    <Feather name="volume-2" size={19} color={colors.blue} />
                  </TouchableOpacity>
                </View>

                {w.example_sentence ? (
                  <View style={styles.exampleContainer}>
                    <TouchableOpacity
                      style={styles.sentenceRow}
                      onPress={() => playAudio(w.example_sentence)}
                      activeOpacity={0.75}
                      accessibilityLabel="Dengarkan contoh kalimat"
                    >
                      <Text style={styles.exampleSentence}>例: {w.example_sentence}</Text>
                      <View style={styles.exampleMiniSound}>
                        <Feather name="volume-2" size={14} color={colors.blue} />
                      </View>
                    </TouchableOpacity>
                    <Text style={styles.exampleTranslation}>{w.example_translation}</Text>
                  </View>
                ) : null}

                {/* Status Badge */}
                <View style={[styles.statusBadge, { backgroundColor: mConfig.bg }]}>
                  <View style={[styles.statusDot, { backgroundColor: mConfig.color }]} />
                  <Text style={[styles.statusBadgeText, { color: mConfig.color }]} numberOfLines={1}>
                    {mConfig.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  body: { paddingHorizontal: 20, paddingBottom: TAB_BAR_CLEARANCE },
  pageTitle: {
    fontSize: 22, lineHeight: 29, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 16,
  },

  actionBanner: {
    backgroundColor: colors.blue,
    borderRadius: 32,
    padding: 22,
    marginBottom: 16,
    overflow: 'hidden',
    ...shadow,
  },
  bannerCircle: {
    position: 'absolute', right: -50, top: -70, width: 190, height: 190,
    borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)',
  },
  bannerText: { zIndex: 1, marginBottom: 18 },
  bannerKicker: {
    fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.yellow, letterSpacing: 1.2, marginBottom: 7,
  },
  bannerTitle: {
    fontSize: 21, lineHeight: 27, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 13, lineHeight: 19, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: '#D6E4FF',
  },
  bannerBtnRow: { flexDirection: 'row', gap: 10, zIndex: 1 },
  bannerBtn: { flex: 1, minWidth: 0 },

  quizBanner: {
    backgroundColor: colors.pink,
    borderRadius: radius.card,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
    ...shadowSmall,
  },
  quizBannerTitle: {
    fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink, marginBottom: 3,
  },
  quizBannerDesc: {
    fontSize: 12, lineHeight: 17, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: colors.muted,
  },

  wordList: { gap: 12 },
  wordCard: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 18,
    ...shadowSmall,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  wordLine: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  wordText: { fontSize: 22, lineHeight: 29, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  readingText: { fontSize: 14, color: colors.blue, fontWeight: '600', fontFamily: 'Figtree_600SemiBold' },
  meaningText: { fontSize: 15, lineHeight: 21, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.navy },

  soundBtn: {
    backgroundColor: colors.lightBlue,
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },

  exampleContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  sentenceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exampleSentence: {
    flex: 1, minWidth: 0,
    fontSize: 14, lineHeight: 20, fontWeight: '600',
    fontFamily: 'Figtree_600SemiBold', color: colors.ink,
  },
  exampleMiniSound: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.lightBlue,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  exampleTranslation: { fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 4 },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 12,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4, flexShrink: 0 },
  statusBadgeText: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', flexShrink: 1 },

  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadingText: {
    marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.muted, textAlign: 'center',
  },
});
