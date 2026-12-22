import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../../components/theme';
import { ScreenHeader, PillButton } from '../../components/ui';
import { speakJapanese } from '../../utils/speech';
import { ALL_KOTOBA, getKotobaById } from '../../data/kotoba';
import {
  getNamespaceData,
  getFavoritesList,
  toggleFavorite,
  recordMasteryRecords,
  calculateMastery,
  MASTERY_CONFIG,
} from '../../utils/mastery';

export default function KotobaDetailScreen({ route, navigation }) {
  const initialWordId = route?.params?.wordId || 'kt-001';
  const [currentId, setCurrentId] = useState(initialWordId);
  const [isFav, setIsFav] = useState(false);
  const [masteryStats, setMasteryStats] = useState(null);

  const word = getKotobaById(currentId) || ALL_KOTOBA[0];
  const currentIndex = ALL_KOTOBA.findIndex((w) => w.id === word.id);

  const loadWordData = async (id) => {
    const favs = await getFavoritesList();
    const masteryData = await getNamespaceData('kotoba');
    setIsFav(!!favs[id]);
    setMasteryStats(masteryData[id] || null);
  };

  useEffect(() => {
    loadWordData(word.id);
  }, [word.id]);

  const handleToggleFav = async () => {
    const nextFav = await toggleFavorite(word.id);
    setIsFav(nextFav);
  };

  const playAudio = (textToSpeak) => {
    speakJapanese(textToSpeak || word.word);
  };

  const toggleMastered = async () => {
    const isCurrentlyMastered = calculateMastery(masteryStats) === 'mastered';
    await recordMasteryRecords('kotoba', [
      { id: word.id, isCorrect: !isCurrentlyMastered },
      { id: word.id, isCorrect: !isCurrentlyMastered },
      { id: word.id, isCorrect: !isCurrentlyMastered },
    ]);
    loadWordData(word.id);
  };

  const goToPrev = () => {
    if (currentIndex > 0) {
      setCurrentId(ALL_KOTOBA[currentIndex - 1].id);
    }
  };

  const goToNext = () => {
    if (currentIndex < ALL_KOTOBA.length - 1) {
      setCurrentId(ALL_KOTOBA[currentIndex + 1].id);
    }
  };

  const currentMastery = calculateMastery(masteryStats);
  const config = MASTERY_CONFIG[currentMastery];
  const isMastered = currentMastery === 'mastered';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title="Detail Kosakata"
          onBack={() => navigation.goBack()}
          right={(
            <TouchableOpacity
              style={[styles.favBtn, isFav && styles.favBtnActive]}
              onPress={handleToggleFav}
              activeOpacity={0.85}
              accessibilityLabel={isFav ? 'Hapus dari favorit' : 'Tandai sebagai favorit'}
            >
              <Feather name="star" size={22} color={isFav ? colors.amber : colors.faint} />
            </TouchableOpacity>
          )}
        />
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Main Kanji Card */}
        <View style={styles.mainCard}>
          <View style={styles.decorCircleTop} />
          <View style={styles.decorCircleBottom} />
          <View style={styles.cardHeader}>
            <View style={styles.levelTag}>
              <Text style={styles.levelTagText}>{word.level}</Text>
            </View>
            <View style={[styles.masteryPill, { backgroundColor: config.bg }]}>
              <View style={[styles.masteryDot, { backgroundColor: config.color }]} />
              <Text style={[styles.masteryPillText, { color: config.color }]} numberOfLines={1}>
                {config.label}
              </Text>
            </View>
          </View>

          <Text style={styles.kanjiBig} numberOfLines={1} adjustsFontSizeToFit>{word.word}</Text>
          <Text style={styles.readingText}>{word.reading}</Text>
          <Text style={styles.romajiText}>{word.romaji}</Text>

          <PillButton
            label="Dengarkan Pengucapan"
            icon="volume-2"
            variant="blue"
            onPress={() => playAudio(word.word)}
            style={styles.audioBtn}
          />
        </View>

        {/* Meaning & Details */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>Arti Bahasa Indonesia</Text>
          <Text style={styles.meaningText}>{word.meaning_id}</Text>
          <View style={styles.posBadge}>
            <Text style={styles.posText}>Jenis Kata: {word.part_of_speech}</Text>
          </View>
        </View>

        {/* Example Sentence */}
        <View style={styles.sectionCard}>
          <View style={styles.exampleHeader}>
            <Text style={[styles.sectionLabel, styles.exampleLabel]}>Contoh Kalimat</Text>
            <TouchableOpacity
              style={styles.exampleAudioBtn}
              onPress={() => playAudio(word.example_jp)}
              activeOpacity={0.85}
              accessibilityLabel="Dengarkan contoh kalimat"
            >
              <Feather name="volume-2" size={18} color={colors.blue} />
            </TouchableOpacity>
          </View>
          <Text style={styles.exampleJp}>{word.example_jp}</Text>
          <Text style={styles.exampleRomaji}>{word.example_romaji}</Text>
          <Text style={styles.exampleId}>"{word.example_id}"</Text>
        </View>

        {/* Action Toggle Mastery */}
        <TouchableOpacity
          style={[styles.masteryToggleBtn, isMastered && styles.masteryActiveBtn]}
          onPress={toggleMastered}
          activeOpacity={0.85}
        >
          <Feather
            name="check-circle"
            size={20}
            color={isMastered ? colors.greenDark : colors.green}
          />
          <Text style={[styles.masteryToggleText, isMastered && styles.masteryActiveText]}>
            {isMastered ? 'Ditandai Sudah Mahir' : 'Tandai Sebagai Mahir'}
          </Text>
        </TouchableOpacity>

        {/* Navigation Footer */}
        <View style={styles.footerNav}>
          <TouchableOpacity
            style={[styles.navBtn, currentIndex === 0 && styles.navBtnDisabled]}
            onPress={goToPrev}
            disabled={currentIndex === 0}
            activeOpacity={0.85}
          >
            <Feather name="arrow-left" size={16} color={colors.blue} />
            <Text style={styles.navBtnText} numberOfLines={1} adjustsFontSizeToFit>Sebelumnya</Text>
          </TouchableOpacity>
          <Text style={styles.counterText}>{currentIndex + 1} / {ALL_KOTOBA.length}</Text>
          <TouchableOpacity
            style={[styles.navBtn, currentIndex === ALL_KOTOBA.length - 1 && styles.navBtnDisabled]}
            onPress={goToNext}
            disabled={currentIndex === ALL_KOTOBA.length - 1}
            activeOpacity={0.85}
          >
            <Text style={styles.navBtnText} numberOfLines={1} adjustsFontSizeToFit>Berikutnya</Text>
            <Feather name="arrow-right" size={16} color={colors.blue} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  headerWrap: { paddingHorizontal: 20, paddingTop: 14 },
  favBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },
  favBtnActive: { backgroundColor: colors.cream },
  body: { paddingHorizontal: 20, paddingBottom: TAB_BAR_CLEARANCE },

  mainCard: {
    backgroundColor: colors.white,
    borderRadius: 32,
    padding: 24,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 16,
    ...shadow,
  },
  decorCircleTop: {
    position: 'absolute', top: -70, right: -60, width: 190, height: 190,
    borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65,
  },
  decorCircleBottom: {
    position: 'absolute', bottom: -80, left: -70, width: 180, height: 180,
    borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5,
  },
  cardHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
    zIndex: 1,
  },
  levelTag: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: radius.pill,
    flexShrink: 0,
  },
  levelTagText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  masteryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    flexShrink: 1,
    minWidth: 0,
  },
  masteryDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  masteryPillText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', flexShrink: 1 },

  kanjiBig: {
    fontSize: 64,
    lineHeight: 76,
    fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.ink,
    textAlign: 'center',
    maxWidth: '100%',
    marginBottom: 6,
    includeFontPadding: false,
    zIndex: 1,
  },
  readingText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700', fontFamily: 'Figtree_700Bold',
    color: colors.blue,
    textAlign: 'center',
    maxWidth: '100%',
    marginBottom: 2,
    zIndex: 1,
  },
  romajiText: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.muted,
    fontWeight: '500', fontFamily: 'Figtree_500Medium',
    textAlign: 'center',
    maxWidth: '100%',
    marginBottom: 20,
    zIndex: 1,
  },
  audioBtn: { alignSelf: 'center', maxWidth: '100%', zIndex: 1 },

  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 20,
    marginBottom: 16,
    ...shadowSmall,
  },
  sectionLabel: {
    fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold',
    color: colors.faint, letterSpacing: 0.6, marginBottom: 8,
  },
  meaningText: {
    fontSize: 20, lineHeight: 27, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 12,
  },
  posBadge: {
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  posText: { fontSize: 12, lineHeight: 17, color: colors.muted, fontWeight: '600', fontFamily: 'Figtree_600SemiBold' },

  exampleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  exampleLabel: { flex: 1, minWidth: 0, marginBottom: 0 },
  exampleAudioBtn: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.lightBlue,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  exampleJp: {
    fontSize: 18, lineHeight: 26, fontWeight: '700',
    fontFamily: 'Figtree_700Bold', color: colors.ink, marginBottom: 5,
  },
  exampleRomaji: { fontSize: 14, lineHeight: 20, color: colors.muted, marginBottom: 5 },
  exampleId: { fontSize: 14, lineHeight: 20, color: colors.navy, fontStyle: 'italic' },

  masteryToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.green,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    marginTop: 2,
    ...shadowSmall,
  },
  masteryActiveBtn: { backgroundColor: colors.mint, borderColor: colors.green },
  masteryToggleText: {
    flexShrink: 1, minWidth: 0, textAlign: 'center',
    color: colors.green, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 15,
  },
  masteryActiveText: { color: colors.greenDark },

  footerNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    padding: 12,
    marginTop: 16,
    ...shadowSmall,
  },
  navBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.lightBlue,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
  },
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: {
    flexShrink: 1, minWidth: 0,
    fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue,
  },
  counterText: {
    flexShrink: 0,
    fontSize: 13, color: colors.faint, fontWeight: '700', fontFamily: 'Figtree_700Bold',
  },
});
