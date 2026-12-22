// screens/Kotoba/MinnaQuizScreen.js
// Tes kosakata Minna no Nihongo (Per Bab & Komprehensif Bab 1-50) — Pilihan Ganda
// Tampilan mengikuti flashcard Kana (preview 02)
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese, stopSpeaking } from '../../utils/speech';
import { Feather } from '@expo/vector-icons';
import { getVocabItems, getVocabItemsByScope, updateBatchProgress, recordStudySession } from '../../db';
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

export default function MinnaQuizScreen({ route, navigation }) {
  const unitId = route?.params?.unitId;
  const scope = route?.params?.scope || (unitId ? 'chapter' : 'all_50'); // 'chapter' | 'all_50' | 'n5' | 'n4'
  const paramBab = route?.params?.bab;
  const paramTitle = route?.params?.title;

  const [allItems, setAllItems] = useState([]);
  const [distractorPool, setDistractorPool] = useState([]);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [results, setResults] = useState([]);
  const [isFinished, setIsFinished] = useState(false);
  const sessionStart = useRef(new Date().toISOString());

  const getTestHeaders = () => {
    if (scope === 'chapter' && paramBab) {
      return { babName: paramBab, testTitle: paramTitle || 'Tes Kosakata Bab' };
    }
    if (scope === 'n5') {
      return { babName: 'Level N5', testTitle: 'Tes Kosakata Bab 1–25' };
    }
    if (scope === 'n4') {
      return { babName: 'Level N4', testTitle: 'Tes Kosakata Bab 26–50' };
    }
    return { babName: 'Bab 1–50', testTitle: 'Tes Hafalan Komprehensif 50 Bab' };
  };

  const { babName, testTitle } = getTestHeaders();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        let items = [];
        const allGlobal = await getVocabItems(null, 'random');
        if (scope === 'chapter' && unitId) {
          items = await getVocabItems(unitId, 'random');
        } else if (scope === 'n5') {
          items = await getVocabItemsByScope('n5', 20);
        } else if (scope === 'n4') {
          items = await getVocabItemsByScope('n4', 20);
        } else {
          items = await getVocabItemsByScope('all_50', 25);
        }

        if (!active) return;
        setAllItems(items);
        setDistractorPool(allGlobal);
        setQueue(shuffle(items));
        setLoading(false);
      } catch (e) {
        console.warn('Error loading quiz items:', e);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [unitId, scope]);

  const currentItem = queue[currentIndex];

  const currentOptions = useMemo(() => {
    if (!currentItem) return [];
    const correct = currentItem.meaning;
    const available = [...allItems, ...distractorPool];
    const others = [...new Set(
      available.filter((x) => x.meaning && x.meaning !== correct).map((x) => x.meaning)
    )];
    const distractors = shuffle(others).slice(0, 3);
    return shuffle([correct, ...distractors]);
  }, [currentItem, allItems, distractorPool]);

  const playAudio = (text) => {
    if (!text) return;
    stopSpeaking();
    speakJapanese(text);
  };

  const handleSelect = (option) => {
    if (isAnswered || !currentItem) return;
    const isCorrect = option === currentItem.meaning;
    setSelectedOption(option);
    setIsAnswered(true);

    playAudio(currentItem.char);

    const newResult = {
      itemId: currentItem.key,
      word: currentItem.char,
      reading: currentItem.romaji,
      meaning: currentItem.meaning,
      chapter: currentItem.level_or_bab || paramBab,
      chosen: option,
      isCorrect,
    };
    const newResults = [...results, newResult];
    setResults(newResults);

    setTimeout(() => {
      const newQueue = isCorrect ? queue : [...queue, currentItem];
      if (!isCorrect) setQueue(newQueue);

      const nextIdx = currentIndex + 1;
      const qLen = isCorrect ? queue.length : newQueue.length;
      if (nextIdx < qLen) {
        setCurrentIndex(nextIdx);
        setSelectedOption(null);
        setIsAnswered(false);
      } else {
        finishSession(newResults);
      }
    }, 1100);
  };

  const finishSession = async (finalResults) => {
    setIsFinished(true);
    if (finalResults.length > 0) {
      await updateBatchProgress('vocab', finalResults.map((r) => ({ itemId: r.itemId, isCorrect: r.isCorrect })));
      await recordStudySession({
        mode: 'quiz',
        module: 'vocab',
        score: finalResults.filter((r) => r.isCorrect).length,
        total: finalResults.length,
        startedAt: sessionStart.current,
        finishedAt: new Date().toISOString(),
      });
    }
  };

  const header = (title, right) => (
    <View style={s.header}>
      <TouchableOpacity style={s.backBtn} activeOpacity={0.85} onPress={() => navigation.goBack()} accessibilityLabel="Keluar tes">
        <Feather name="x" size={22} color={colors.ink} />
      </TouchableOpacity>
      <Text style={s.headerTitle} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );

  if (loading || (!currentItem && !isFinished)) {
    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={s.loadTxt}>Menyiapkan soal tes kosakata…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isFinished) {
    const total = results.length;
    const correctCount = results.filter((r) => r.isCorrect).length;
    const acc = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const wrongItems = [...new Map(results.filter((r) => !r.isCorrect).map((r) => [r.itemId, r])).values()];

    return (
      <SafeAreaView style={s.safe} edges={['top']}>
        <View style={s.body}>
          {header('Hasil Tes', <View style={{ width: 48 }} />)}
          <ScrollView contentContainerStyle={s.resultWrap} showsVerticalScrollIndicator={false}>
            <Mascot size={130} />
            <Text style={s.resultTitle}>Tes Selesai!</Text>
            <Text style={s.resultSub}>{babName} · {testTitle}</Text>

            <View style={s.scoreCard}>
              <View style={s.scoreRow}>
                <Text style={s.scoreBig}>{correctCount}</Text>
                <Text style={s.scoreUnit}>/ {allItems.length} Benar ({acc}%)</Text>
              </View>
              <View style={s.pills}>
                {[
                  ['Akurasi', `${acc}%`, colors.blue],
                  ['Benar', correctCount, colors.greenDark],
                  ['Perlu Ulang', wrongItems.length, wrongItems.length > 0 ? colors.rose : colors.ink],
                ].map(([l, v, c]) => (
                  <View key={l} style={s.pill}>
                    <Text style={[s.pillV, { color: c }]}>{v}</Text>
                    <Text style={s.pillL} numberOfLines={1}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>

            {wrongItems.length > 0 && (
              <View style={s.reviewBox}>
                <Text style={s.reviewTitle}>Kosakata yang perlu diulang</Text>
                {wrongItems.map((w) => (
                  <TouchableOpacity
                    key={w.itemId}
                    style={s.reviewRow}
                    onPress={() => playAudio(w.word)}
                    activeOpacity={0.75}
                  >
                    <View style={s.reviewLeft}>
                      <Text style={s.reviewWord} numberOfLines={1} adjustsFontSizeToFit>{w.word}</Text>
                      <Text style={s.reviewReading} numberOfLines={1}>
                        {w.reading}{w.chapter ? ` · ${w.chapter}` : ''}
                      </Text>
                    </View>
                    <Text style={s.reviewMeaning} numberOfLines={2}>{w.meaning}</Text>
                    <View style={s.reviewAudioBtn}>
                      <Feather name="volume-2" size={17} color={colors.blue} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <PillButton
              label="Tes Ulang"
              icon="rotate-ccw"
              onPress={() => {
                setCurrentIndex(0);
                setResults([]);
                setSelectedOption(null);
                setIsAnswered(false);
                setIsFinished(false);
                setQueue(shuffle(allItems));
                sessionStart.current = new Date().toISOString();
              }}
              style={s.resultBtn}
            />
            <PillButton
              label="Kembali"
              icon="arrow-left"
              variant="white"
              onPress={() => navigation.goBack()}
              style={s.resultBtn}
            />
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  const progPct = queue.length > 0 ? Math.min((currentIndex / queue.length) * 100, 100) : 0;
  const originalCount = allItems.length;
  const isRepeat = currentIndex >= originalCount;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.body}>
        {header(babName, (
          <Text style={s.counter}>{Math.min(currentIndex + 1, originalCount)} / {originalCount}</Text>
        ))}
        <ProgressBar percent={progPct} color={colors.blue} height={8} />

        <ScrollView contentContainerStyle={s.scrollBody} showsVerticalScrollIndicator={false}>
          <View style={s.card}>
            <View style={s.decorCircleTop} />
            <View style={s.decorCircleBottom} />
            <View style={s.cardTopRow}>
              <View style={s.chipRow}>
                {!!currentItem?.level_or_bab && (
                  <View style={s.chip}>
                    <Text style={s.chipText} numberOfLines={1}>{currentItem.level_or_bab}</Text>
                  </View>
                )}
                {isRepeat && (
                  <View style={[s.chip, s.repeatChip]}>
                    <Feather name="repeat" size={12} color="#B7791F" />
                    <Text style={[s.chipText, { color: '#B7791F' }]}>Ulangi</Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                style={s.audioBtn}
                activeOpacity={0.85}
                onPress={() => playAudio(currentItem?.char)}
                accessibilityLabel="Putar audio"
              >
                <Feather name="volume-2" size={21} color={colors.blue} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={() => playAudio(currentItem?.char)} activeOpacity={0.75} style={s.wordWrap}>
              <Text style={s.wordTxt} numberOfLines={2} adjustsFontSizeToFit>{currentItem?.char}</Text>
              {!!currentItem?.romaji && (
                <Text style={s.readingTxt} numberOfLines={1} adjustsFontSizeToFit>{currentItem.romaji}</Text>
              )}
              <View style={s.audioHintPill}>
                <Feather name="volume-2" size={13} color={colors.muted} />
                <Text style={s.audioHint}>Ketuk untuk dengar audio</Text>
              </View>
            </TouchableOpacity>

            <Text style={s.questionLabel}>Pilih arti bahasa Indonesia yang benar:</Text>
          </View>

          <View style={s.opts}>
            {currentOptions.map((opt, idx) => {
              const isSel = selectedOption === opt;
              const isCorrectOpt = opt === currentItem?.meaning;
              const showOk = isAnswered && isCorrectOpt;
              const showBad = isAnswered && isSel && !isCorrectOpt;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[s.optBtn, showOk && s.optOk, showBad && s.optBad]}
                  onPress={() => handleSelect(opt)}
                  disabled={isAnswered}
                  activeOpacity={0.85}
                >
                  <View style={[s.optLetter, showOk && s.optLetterOk, showBad && s.optLetterBad]}>
                    <Text style={[s.optLetterTxt, (showOk || showBad) && { color: colors.white }]}>
                      {String.fromCharCode(65 + idx)}
                    </Text>
                  </View>
                  <Text
                    style={[s.optTxt, showOk && s.optTxtOk, showBad && s.optTxtBad]}
                    numberOfLines={3}
                  >
                    {opt}
                  </Text>
                  {showOk && <Feather name="check-circle" size={21} color={colors.greenDark} />}
                  {showBad && <Feather name="x-circle" size={21} color={colors.rose} />}
                </TouchableOpacity>
              );
            })}
          </View>

          {isAnswered && (
            <View style={[
              s.feedbackPill,
              selectedOption === currentItem?.meaning ? s.feedbackOk : s.feedbackBad,
            ]}>
              <Feather
                name={selectedOption === currentItem?.meaning ? 'check' : 'x'}
                size={16}
                color={selectedOption === currentItem?.meaning ? colors.greenDark : colors.rose}
              />
              <Text style={[
                s.feedbackTxt,
                { color: selectedOption === currentItem?.meaning ? colors.greenDark : colors.rose },
              ]}>
                {selectedOption === currentItem?.meaning
                  ? 'Benar! Lanjut ke soal berikutnya…'
                  : `Belum tepat, artinya “${currentItem?.meaning}”`}
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  loadTxt: { marginTop: 14, fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  headerTitle: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  counter: { minWidth: 48, textAlign: 'right', fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },

  scrollBody: { flexGrow: 1, paddingTop: 18, paddingBottom: 8 },
  card: { backgroundColor: colors.white, borderRadius: 32, padding: 22, overflow: 'hidden', marginBottom: 18, ...shadow },
  decorCircleTop: { position: 'absolute', top: -70, right: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.65 },
  decorCircleBottom: { position: 'absolute', bottom: -80, left: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: colors.lightBlue, opacity: 0.5 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, zIndex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, flex: 1, minWidth: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.lightBlue, paddingHorizontal: 13, paddingVertical: 8, borderRadius: radius.pill },
  repeatChip: { backgroundColor: colors.cream },
  chipText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },

  wordWrap: { alignItems: 'center', zIndex: 1, paddingVertical: 18 },
  wordTxt: { fontSize: 46, lineHeight: 58, fontWeight: '700', color: colors.ink, includeFontPadding: false, textAlign: 'center', maxWidth: '100%' },
  readingTxt: { fontSize: 17, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.blue, marginTop: 8, textAlign: 'center', maxWidth: '100%' },
  audioHintPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.bg, paddingVertical: 8, paddingHorizontal: 13, borderRadius: radius.pill, marginTop: 16 },
  audioHint: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  questionLabel: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center', zIndex: 1 },

  opts: { gap: 11 },
  optBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.white,
    borderRadius: 26, paddingVertical: 16, paddingHorizontal: 17,
    borderWidth: 2, borderColor: 'transparent', ...shadowSmall,
  },
  optOk: { backgroundColor: colors.mint, borderColor: colors.green },
  optBad: { backgroundColor: colors.pink, borderColor: colors.red },
  optLetter: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optLetterOk: { backgroundColor: colors.green },
  optLetterBad: { backgroundColor: colors.red },
  optLetterTxt: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  optTxt: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 21, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink },
  optTxtOk: { color: colors.greenDark },
  optTxtBad: { color: colors.rose },

  feedbackPill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: radius.pill, paddingVertical: 13, paddingHorizontal: 18, marginTop: 16,
  },
  feedbackOk: { backgroundColor: colors.mint },
  feedbackBad: { backgroundColor: colors.pink },
  feedbackTxt: { flexShrink: 1, minWidth: 0, fontSize: 13, lineHeight: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', textAlign: 'center' },

  resultWrap: { flexGrow: 1, alignItems: 'center', paddingBottom: 16 },
  resultTitle: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 14, marginBottom: 6, textAlign: 'center' },
  resultSub: { fontSize: 14, lineHeight: 20, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', marginBottom: 24 },
  scoreCard: { backgroundColor: colors.white, borderRadius: 30, padding: 22, alignItems: 'center', alignSelf: 'stretch', marginBottom: 18, ...shadow },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginBottom: 18 },
  scoreBig: { fontSize: 42, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, includeFontPadding: false },
  scoreUnit: { fontSize: 16, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink },
  pills: { flexDirection: 'row', gap: 11, alignSelf: 'stretch' },
  pill: { flex: 1, minWidth: 0, backgroundColor: colors.bg, borderRadius: 22, paddingVertical: 13, paddingHorizontal: 6, alignItems: 'center' },
  pillV: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', includeFontPadding: false },
  pillL: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 3 },
  reviewBox: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: 28, padding: 18, marginBottom: 22, ...shadowSmall },
  reviewTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 8 },
  reviewRow: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.line },
  reviewLeft: { flex: 1, minWidth: 0 },
  reviewWord: { fontSize: 20, fontWeight: '700', color: colors.ink },
  reviewReading: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.blue, marginTop: 2 },
  reviewMeaning: { flex: 1, minWidth: 0, fontSize: 13, lineHeight: 18, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'right' },
  reviewAudioBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  resultBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
