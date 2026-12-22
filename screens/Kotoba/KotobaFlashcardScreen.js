// screens/Kotoba/KotobaFlashcardScreen.js
// Flashcard 1000 kosakata tematik — tampilan mengikuti flashcard Kana (preview 02)
import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { ALL_KOTOBA, filterKotoba } from '../../data/kotoba';
import {
  getNamespaceData,
  getFavoritesList,
  recordMasteryRecords,
  calculateMastery,
  MASTERY_CONFIG,
} from '../../utils/mastery';
import { getDueItems, calculateNextReviewDate } from '../../utils/srsLite';
import { colors, radius, shadow, shadowSmall } from '../../components/theme';
import { ProgressBar, PillButton } from '../../components/ui';
import Mascot from '../../components/Mascot';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function KotobaFlashcardScreen({ route, navigation }) {
  const category = route?.params?.category || 'all';
  const level = route?.params?.level || 'all';
  const mode = route?.params?.mode || 'all'; // 'all' | 'random' | 'favorites' | 'unlearned' | 'srs'

  const [masteryData, setMasteryData] = useState({});
  const [favoritesMap, setFavoritesMap] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(false);
  const [sessionResults, setSessionResults] = useState({ correct: 0, wrong: 0 });

  const cardOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    async function loadData() {
      const mData = await getNamespaceData('kotoba');
      const fData = await getFavoritesList();
      setMasteryData(mData || {});
      setFavoritesMap(fData || {});
      setIsLoaded(true);
    }
    loadData();
  }, []);

  const cards = useMemo(() => {
    if (!isLoaded) return [];
    let list = filterKotoba({ category, level, favoritesMap });

    if (mode === 'favorites') {
      list = list.filter((item) => !!favoritesMap[item.id]);
    } else if (mode === 'unlearned') {
      list = list.filter((item) => calculateMastery(masteryData[item.id]) === 'unlearned');
    } else if (mode === 'srs') {
      const due = getDueItems(list, masteryData);
      list = due.length > 0 ? due : list.slice(0, 20);
    }

    if (list.length === 0) list = ALL_KOTOBA.slice(0, 20);

    return mode === 'random' ? shuffle(list) : list;
  }, [category, level, mode, isLoaded, favoritesMap, masteryData]);

  const currentWord = cards[currentIndex] || ALL_KOTOBA[0];

  const flip = () => {
    Animated.timing(cardOpacity, { toValue: 0, duration: 130, useNativeDriver: true }).start(() => {
      setFlipped((f) => !f);
      Animated.timing(cardOpacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const handleAnswer = async (isCorrect) => {
    const prevStats = masteryData[currentWord.id] || { streak: 0 };
    const streak = isCorrect ? (prevStats.streak || 0) + 1 : 0;
    const nextReview = calculateNextReviewDate(streak, isCorrect);

    await recordMasteryRecords('kotoba', [{ id: currentWord.id, isCorrect }]);

    setSessionResults((prev) => ({
      correct: isCorrect ? prev.correct + 1 : prev.correct,
      wrong: !isCorrect ? prev.wrong + 1 : prev.wrong,
    }));

    if (currentIndex >= cards.length - 1) {
      setDone(true);
    } else {
      cardOpacity.setValue(1);
      setFlipped(false);
      setCurrentIndex((i) => i + 1);
    }
  };

  const playAudio = (textToSpeak) => {
    speakJapanese(textToSpeak || currentWord.word);
  };

  const currentMastery = calculateMastery(masteryData[currentWord?.id]);
  const config = MASTERY_CONFIG[currentMastery] || MASTERY_CONFIG.unlearned;
  const progress = cards.length > 0 ? ((currentIndex + 1) / cards.length) * 100 : 0;

  if (done) {
    const total = sessionResults.correct + sessionResults.wrong;
    const percent = total > 0 ? Math.round((sessionResults.correct / total) * 100) : 0;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.doneContainer}>
          <Mascot size={140} />
          <Text style={styles.doneTitle}>Sesi Flashcard Selesai!</Text>
          <Text style={styles.doneSubtitle}>
            Kamu telah mempelajari {cards.length} kosakata · {percent}% hafal
          </Text>

          <View style={styles.doneStatsRow}>
            <View style={[styles.doneStatBox, { backgroundColor: colors.mint }]}>
              <Feather name="check-circle" size={22} color={colors.greenDark} />
              <Text style={[styles.doneStatNum, { color: colors.greenDark }]}>{sessionResults.correct}</Text>
              <Text style={styles.doneStatLabel}>Hafal</Text>
            </View>
            <View style={[styles.doneStatBox, { backgroundColor: colors.pink }]}>
              <Feather name="rotate-ccw" size={22} color={colors.rose} />
              <Text style={[styles.doneStatNum, { color: colors.rose }]}>{sessionResults.wrong}</Text>
              <Text style={styles.doneStatLabel}>Lupa</Text>
            </View>
          </View>

          <PillButton
            label="Ulangi Sesi"
            icon="rotate-ccw"
            onPress={() => {
              setCurrentIndex(0);
              setDone(false);
              setSessionResults({ correct: 0, wrong: 0 });
            }}
            style={styles.doneBtn}
          />
          <PillButton
            label="Kembali ke Daftar"
            icon="arrow-left"
            variant="white"
            onPress={() => navigation.goBack()}
            style={styles.doneBtn}
          />
        </View>
      </SafeAreaView>
    );
  }

  const cardFace = (isBack) => (
    <>
      <View style={styles.decorCircleTop} />
      <View style={styles.decorCircleBottom} />
      <View style={styles.cardTopRow}>
        <View style={styles.chip}>
          <Text style={styles.chipText} numberOfLines={1}>{currentWord.level}</Text>
        </View>
        <TouchableOpacity
          style={styles.audioBtn}
          activeOpacity={0.85}
          onPress={(e) => { e.stopPropagation(); playAudio(currentWord.word); }}
          accessibilityLabel="Putar audio"
        >
          <Feather name="volume-2" size={21} color={colors.blue} />
        </TouchableOpacity>
      </View>

      {isBack ? (
        <View style={styles.centerContent}>
          <Text style={styles.backReading} numberOfLines={2} adjustsFontSizeToFit>{currentWord.reading}</Text>
          <Text style={styles.backRomaji} numberOfLines={1} adjustsFontSizeToFit>{currentWord.romaji}</Text>
          <Text style={styles.backMeaning} numberOfLines={3} adjustsFontSizeToFit>{currentWord.meaning_id}</Text>
          {!!currentWord.example_jp && (
            <View style={styles.exampleBox}>
              <Text style={styles.exampleJp}>{currentWord.example_jp}</Text>
              {!!currentWord.example_id && (
                <Text style={styles.exampleId}>“{currentWord.example_id}”</Text>
              )}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.centerContent}>
          <Text style={styles.bigWord} numberOfLines={2} adjustsFontSizeToFit>{currentWord.word}</Text>
          {!!currentWord.part_of_speech && (
            <Text style={styles.posLabel}>({currentWord.part_of_speech})</Text>
          )}
          <TouchableOpacity
            style={styles.audioPill}
            onPress={(e) => { e.stopPropagation(); playAudio(currentWord.word); }}
            activeOpacity={0.85}
          >
            <Feather name="volume-2" size={17} color={colors.blue} />
            <Text style={styles.audioPillText}>Dengar Audio</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.cardBottomRow}>
        <View style={[styles.masteryBadge, { backgroundColor: config.bg }]}>
          <View style={[styles.masteryDot, { backgroundColor: config.color }]} />
          <Text style={[styles.masteryBadgeText, { color: config.color }]} numberOfLines={1}>{config.label}</Text>
        </View>
        <View style={styles.flipHintPill}>
          <Feather name="refresh-ccw" size={13} color={colors.muted} />
          <Text style={styles.flipHint} numberOfLines={1}>
            {isBack ? 'Ketuk untuk kembali' : 'Ketuk untuk arti & contoh'}
          </Text>
        </View>
      </View>
    </>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.body}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Keluar sesi">
            <Feather name="x" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Flashcard Kotoba</Text>
          <Text style={styles.progressText}>{currentIndex + 1} / {cards.length}</Text>
        </View>

        <ProgressBar percent={progress} color={colors.blue} height={8} />

        <Pressable style={styles.cardWrapper} onPress={flip} accessibilityLabel="Balik kartu">
          <Animated.View style={[styles.card, { opacity: cardOpacity, display: flipped ? 'none' : 'flex' }]}>
            {cardFace(false)}
          </Animated.View>
          <Animated.View style={[styles.card, { opacity: cardOpacity, display: flipped ? 'flex' : 'none' }]}>
            {cardFace(true)}
          </Animated.View>
        </Pressable>

        <View style={styles.controlsRow}>
          <TouchableOpacity style={styles.wrongBtn} onPress={() => handleAnswer(false)} activeOpacity={0.85}>
            <Feather name="x" size={19} color={colors.rose} />
            <Text style={styles.wrongBtnText} numberOfLines={1} adjustsFontSizeToFit>Belum Hafal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.correctBtn} onPress={() => handleAnswer(true)} activeOpacity={0.85}>
            <Feather name="check" size={19} color={colors.greenDark} />
            <Text style={styles.correctBtnText} numberOfLines={1} adjustsFontSizeToFit>Sudah Hafal</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  progressText: { minWidth: 48, textAlign: 'right', fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  cardWrapper: { flex: 1, marginVertical: 18 },
  card: { flex: 1, backgroundColor: colors.white, borderRadius: 32, padding: 22, overflow: 'hidden', ...shadow },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, maxWidth: '70%' },
  chipText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },

  centerContent: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', zIndex: 1, paddingVertical: 12 },
  bigWord: { fontSize: 56, lineHeight: 68, fontWeight: '700', color: colors.ink, textAlign: 'center', includeFontPadding: false, maxWidth: '100%' },
  posLabel: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.faint, marginTop: 10, textAlign: 'center' },
  audioPill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.lightBlue, paddingVertical: 11, paddingHorizontal: 18, borderRadius: radius.pill, marginTop: 24 },
  audioPillText: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 14 },

  backReading: { fontSize: 30, fontWeight: '700', color: colors.blue, textAlign: 'center', includeFontPadding: false, maxWidth: '100%' },
  backRomaji: { fontSize: 15, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 6, textAlign: 'center', maxWidth: '100%' },
  backMeaning: { fontSize: 24, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 14, textAlign: 'center', maxWidth: '100%' },
  exampleBox: { backgroundColor: colors.lightBlue, borderRadius: 22, padding: 16, width: '100%', marginTop: 22 },
  exampleJp: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: colors.ink },
  exampleId: { fontSize: 13, lineHeight: 19, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', fontStyle: 'italic', color: colors.muted, marginTop: 6 },

  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  masteryBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, paddingHorizontal: 13, borderRadius: radius.pill, flexShrink: 1, minWidth: 0 },
  masteryDot: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  masteryBadgeText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  flipHintPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.pill, flexShrink: 1, minWidth: 0 },
  flipHint: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  controlsRow: { flexDirection: 'row', gap: 11 },
  wrongBtn: { flex: 1, minWidth: 0, height: 56, backgroundColor: colors.pink, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  wrongBtnText: { color: colors.rose, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 15 },
  correctBtn: { flex: 1, minWidth: 0, height: 56, backgroundColor: colors.mint, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 10 },
  correctBtnText: { color: colors.greenDark, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 15 },

  doneContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, paddingBottom: 40 },
  doneTitle: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 16, marginBottom: 8, textAlign: 'center' },
  doneSubtitle: { fontSize: 14, lineHeight: 20, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', marginBottom: 26 },
  doneStatsRow: { flexDirection: 'row', gap: 13, alignSelf: 'stretch', marginBottom: 28 },
  doneStatBox: { flex: 1, minWidth: 0, borderRadius: 26, paddingVertical: 18, paddingHorizontal: 12, alignItems: 'center', gap: 4 },
  doneStatNum: { fontSize: 30, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', includeFontPadding: false },
  doneStatLabel: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  doneBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
