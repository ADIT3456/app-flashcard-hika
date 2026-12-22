// screens/KanaPracticeScreen.js
// Mode: 'belajar' (unified visual+audio+spaced repeat) | 'timed_challenge' | 'weak_spot'

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Dimensions, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { speakJapanese, stopSpeaking } from '../utils/speech';
import { getCharacters, getWeakKana, getProgressMap, updateBatchProgress, recordStudySession, getSetting } from '../db';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import Mascot from '../components/Mascot';
import { ProgressBar } from '../components/ui';

const { height: SH } = Dimensions.get('window');
const CARD_H = Math.max(SH * 0.22, 140);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Urutan bertahap dari gampang ke susah:
// 1. Karakter dengan nilai penguasaan tinggi lebih dulu
// 2. Jika nilai sama, urutkan berdasarkan kurikulum dasar (vokal a, i, u, e, o -> k-row -> dst.)
function sortByProgressiveDifficulty(items, pMap) {
  return [...items].sort((a, b) => {
    const pa = pMap[a.key] || {};
    const pb = pMap[b.key] || {};
    const sa = (pa.correct || 0) - (pa.wrongCount || 0) * 2;
    const sb = (pb.correct || 0) - (pb.wrongCount || 0) * 2;
    if (sb !== sa) {
      return sb - sa; // nilai tinggi/gampang di awal, nilai rendah/sulit di akhir
    }
    return (a.sort_order || 0) - (b.sort_order || 0); // vokal & baris awal duluan
  });
}

export default function KanaPracticeScreen({ route, navigation }) {
  const mode = route?.params?.mode || 'belajar';
  const category = route?.params?.category || 'all';

  const [companionId, setCompanionId] = useState('hika');
  const [pool, setPool] = useState([]);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [answerFeedback, setAnswerFeedback] = useState(null); // 'perfect' | 'slow' | 'wrong'
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [results, setResults] = useState([]);
  const [isFinished, setIsFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(45);
  const timerRef = useRef(null);
  const sessionStart = useRef(new Date().toISOString());
  const questionStartTime = useRef(Date.now());
  const pendingAdvance = useRef(null);

  useEffect(() => {
    getSetting('companion_id', 'hika').then((id) => setCompanionId(id || 'hika')).catch(() => {});
    let active = true;
    (async () => {
      try {
        const pMap = await getProgressMap('kana');
        let items = [];
        if (mode === 'weak_spot') {
          const weak = await getWeakKana(20);
          items = weak.length >= 4 ? weak : shuffle(await getCharacters(category)).slice(0, 15);
        } else {
          items = await getCharacters(category);
        }
        if (!active) return;
        setPool(items);
        let ordered;
        if (mode === 'timed_challenge') {
          ordered = shuffle(items).slice(0, 30);
        } else {
          // Bertahap dari gampang ke susah
          ordered = sortByProgressiveDifficulty(items, pMap).slice(0, 20);
        }
        setQueue(ordered);
        setLoading(false);
        questionStartTime.current = Date.now();
      } catch (e) {
        console.warn(e);
        setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [mode, category]);

  useEffect(() => {
    if (mode === 'timed_challenge' && !loading && !isFinished) {
      timerRef.current = setInterval(() => {
        setTimeLeft((p) => {
          if (p <= 1) { clearInterval(timerRef.current); finishSession(true); return 0; }
          return p - 1;
        });
      }, 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [mode, loading, isFinished]);

  const currentItem = queue[currentIndex];

  const playAudio = useCallback((char) => {
    if (!char) return;
    stopSpeaking();
    speakJapanese(char);
  }, []);

  const currentOptions = useMemo(() => {
    if (!currentItem || pool.length < 4) return [];
    const correct = currentItem.romaji;
    const others = [...new Set(pool.filter((c) => c.romaji !== correct).map((c) => c.romaji))];
    return shuffle([correct, ...shuffle(others).slice(0, 3)]);
  }, [currentItem, pool]);

  const handleSelect = (option) => {
    if (isAnswered || !currentItem) return;

    const duration = (Date.now() - questionStartTime.current) / 1000;
    const isCorrect = option === currentItem.romaji;
    const isSlow = duration > 3.5; // lebih dari 3.5 detik dianggap lambat
    const needsRepeat = mode === 'belajar' && (!isCorrect || isSlow);

    setSelectedOption(option);
    setIsAnswered(true);

    if (!isCorrect) {
      setAnswerFeedback('wrong');
    } else if (isSlow) {
      setAnswerFeedback('slow');
    } else {
      setAnswerFeedback('perfect');
    }

    // Putar audio langsung setelah user memilih jawaban
    playAudio(currentItem.char);

    const newCombo = isCorrect ? combo + 1 : 0;
    setCombo(newCombo);
    if (newCombo > maxCombo) setMaxCombo(newCombo);

    const pts = mode === 'timed_challenge' ? 10 + Math.min(newCombo * 2, 20) : 1;
    if (isCorrect) setScore((s) => s + pts);

    const newResult = {
      itemId: currentItem.key,
      char: currentItem.char,
      romaji: currentItem.romaji,
      isCorrect,
      isSlow,
      duration,
    };
    const newResults = [...results, newResult];
    setResults(newResults);

    // Mode timed lanjut otomatis; mode lain menunggu tombol "Lanjut" (desain sesi).
    pendingAdvance.current = () => {
      const newQueue = needsRepeat ? [...queue, currentItem] : queue;
      if (needsRepeat) setQueue(newQueue);
      const nextIdx = currentIndex + 1;
      if (nextIdx < newQueue.length) {
        setCurrentIndex(nextIdx);
        setSelectedOption(null);
        setIsAnswered(false);
        setAnswerFeedback(null);
        questionStartTime.current = Date.now();
      } else {
        finishSessionWith(newResults, false);
      }
    };
    if (mode === 'timed_challenge') {
      setTimeout(() => { if (pendingAdvance.current) { const fn = pendingAdvance.current; pendingAdvance.current = null; fn(); } }, 550);
    }
  };

  const handleNext = () => {
    if (pendingAdvance.current) {
      const fn = pendingAdvance.current;
      pendingAdvance.current = null;
      fn();
    }
  };

  const finishSession = async (timeOut) => finishSessionWith(results, timeOut);

  const finishSessionWith = async (finalResults, timeOut) => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsFinished(true);
    if (finalResults.length > 0) {
      await updateBatchProgress('kana', finalResults.map((r) => ({ itemId: r.itemId, isCorrect: r.isCorrect })));
      await recordStudySession({
        mode, module: 'kana',
        score: mode === 'timed_challenge' ? score : finalResults.filter((r) => r.isCorrect && !r.isSlow).length,
        total: finalResults.length,
        startedAt: sessionStart.current,
        finishedAt: new Date().toISOString(),
      });
    }
  };

  const modeTitle = mode === 'timed_challenge' ? 'Timed Challenge'
    : mode === 'weak_spot' ? 'Ulangi yang Sulit' : category === 'katakana' ? 'Katakana · Sesi Belajar' : category === 'hiragana' ? 'Hiragana · Sesi Belajar' : 'Kana · Sesi Belajar';

  if (loading || (!currentItem && !isFinished)) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <ActivityIndicator size="large" color={colors.blue} />
          <Text style={s.loadTxt}>Menyiapkan latihan bertahap...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isFinished) {
    const total = results.length;
    const correct = results.filter((r) => r.isCorrect).length;
    const sharpCorrect = results.filter((r) => r.isCorrect && !r.isSlow).length;
    const acc = total > 0 ? Math.round((correct / total) * 100) : 0;
    const needPracticeUniq = [...new Map(
      results.filter((r) => !r.isCorrect || r.isSlow).map((r) => [r.itemId, r])
    ).values()];

    return (
      <SafeAreaView style={s.safe}>
        <ScrollView contentContainerStyle={s.resultWrap}>
          <Mascot size={104} variant={companionId} />
          <Text style={s.resultTitle}>Sesi Selesai!</Text>
          <Text style={s.modeSub}>{modeTitle}</Text>
          <View style={s.scoreRow}>
            <Text style={s.scoreBig}>{correct}</Text>
            <Text style={s.scoreUnit}>/ {total} Benar ({acc}%)</Text>
          </View>
          <View style={s.pills}>
            {[
              ['Akurasi', `${acc}%`],
              ['Refleks Cepat', `${sharpCorrect}`],
              ['Perlu Ulang', needPracticeUniq.length],
            ].map(([l, v]) => (
              <View key={l} style={s.pill}>
                <Text style={[s.pillV, needPracticeUniq.length > 0 && l === 'Perlu Ulang' ? { color: '#ef4444' } : {}]}>{v}</Text>
                <Text style={s.pillL}>{l}</Text>
              </View>
            ))}
          </View>
          {needPracticeUniq.length > 0 && (
            <View style={s.wrongBox}>
              <Text style={s.wrongTitle}>Karakter yang salah atau lama dijawab:</Text>
              <View style={s.wrongRow}>
                {needPracticeUniq.map((w) => (
                  <TouchableOpacity key={w.itemId} style={s.wrongChip} onPress={() => playAudio(w.char)} activeOpacity={0.7}>
                    <Text style={s.wrongChar}>{w.char}</Text>
                    <Text style={s.wrongRomaji}>{w.romaji}</Text>
                    <Text style={s.chipReason}>{w.isCorrect ? 'Lambat' : 'Salah'}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
          <TouchableOpacity style={s.primaryBtn} activeOpacity={0.85} onPress={() => {
            setCurrentIndex(0); setScore(0); setCombo(0); setMaxCombo(0);
            setResults([]); setSelectedOption(null); setIsAnswered(false);
            setAnswerFeedback(null); setTimeLeft(45); setIsFinished(false);
            getProgressMap('kana').then((pMap) => {
              const reordered = mode === 'timed_challenge'
                ? shuffle(pool).slice(0, 30)
                : sortByProgressiveDifficulty(pool, pMap).slice(0, 20);
              setQueue(reordered);
              questionStartTime.current = Date.now();
            });
          }}>
            <Text style={s.primaryBtnTxt}>Ulangi Latihan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.secBtn} onPress={() => navigation.navigate('HomeMain')}>
            <Text style={s.secBtnTxt}>Kembali ke Beranda</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const progPct = queue.length > 0 ? Math.min(((currentIndex + (isAnswered ? 1 : 0)) / queue.length) * 100, 100) : 0;
  const isRepeatQuestion = currentIndex >= 20;

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity style={s.exitBtn} onPress={() => navigation.goBack()} hitSlop={8} activeOpacity={0.8}>
          <Feather name="x" size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{modeTitle}</Text>
        {mode === 'timed_challenge'
          ? <View style={[s.timerBadge, timeLeft <= 10 && s.timerDanger]}><Feather name="clock" size={14} color={timeLeft <= 10 ? colors.red : colors.blue} /><Text style={[s.timerTxt, timeLeft <= 10 && s.timerRed]}>{timeLeft}s</Text></View>
          : <Text style={s.counter}>{currentIndex + 1} / {queue.length}</Text>}
      </View>
      <View style={s.progWrap}><ProgressBar percent={progPct} height={8} /></View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.statusRow}>
          {combo > 1
            ? <View style={s.comboBadge}><Feather name="zap" size={13} color="#C98A00" /><Text style={s.comboTxt}>×{combo} kombinasi</Text></View>
            : <View />}
          {mode === 'timed_challenge' && <Text style={s.liveSc}>Skor: {score}</Text>}
        </View>

        <View style={s.card}>
          <View style={s.cardCircle} />
          <View style={s.cardTopRow}>
            <View style={s.chip}>
              <Text style={s.chipText}>{isRepeatQuestion ? 'Pengulangan' : mode === 'weak_spot' ? 'Sering salah' : 'Pilih romaji'}</Text>
            </View>
            <TouchableOpacity style={s.audioPip} onPress={() => playAudio(currentItem?.char)} activeOpacity={0.7}>
              <Feather name="volume-2" size={23} color={colors.blue} />
            </TouchableOpacity>
          </View>
          <View style={s.charBox}>
            <View style={s.guideV} />
            <View style={s.guideH} />
            <Text style={s.char}>{currentItem?.char}</Text>
          </View>
          <Text style={s.hint}>Pilih romaji yang tepat</Text>
        </View>

        <View style={s.opts}>
          {currentOptions.map((opt, idx) => {
            const isSel = selectedOption === opt;
            const isCorrectOpt = opt === currentItem?.romaji;
            const showOk = isAnswered && isCorrectOpt;
            const showBad = isAnswered && isSel && !isCorrectOpt;
            return (
              <TouchableOpacity
                key={idx}
                style={[s.optBtn, showOk && s.optOk, showBad && s.optBad]}
                onPress={() => handleSelect(opt)}
                disabled={isAnswered}
                activeOpacity={0.8}
              >
                <Text style={[s.optTxt, showOk && s.optTxtOk, showBad && s.optTxtBad]}>{opt}</Text>
                {showOk && (
                  <View style={s.optCheck}><Feather name="check" size={15} color={colors.white} /></View>
                )}
                {showBad && (
                  <View style={[s.optCheck, { backgroundColor: colors.red }]}><Feather name="x" size={15} color={colors.white} /></View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {answerFeedback && (
          <View style={[s.feedbackBox, answerFeedback === 'wrong' ? s.feedbackBad : s.feedbackGood]}>
            <View style={s.feedbackIcon}>
              <Feather name={answerFeedback === 'wrong' ? 'x' : 'check'} size={24} color={answerFeedback === 'wrong' ? colors.red : colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.feedbackTitle}>
                {answerFeedback === 'wrong'
                  ? `Belum tepat. ${currentItem?.char} dibaca “${currentItem?.romaji}”`
                  : `Benar! ${currentItem?.char} dibaca “${currentItem?.romaji}”`}
              </Text>
              <Text style={[s.feedbackSub, answerFeedback === 'wrong' && { color: colors.rose }]}>
                {answerFeedback === 'perfect' && 'Refleks cepat & tepat!'}
                {answerFeedback === 'slow' && 'Benar, tapi agak lama — soal diulang agar makin refleks.'}
                {answerFeedback === 'wrong' && 'Soal akan diulang di akhir sesi.'}
              </Text>
            </View>
            {combo > 1 && (
              <View style={s.comboPill}>
                <Feather name="zap" size={14} color="#C98A00" />
                <Text style={s.comboPillText}>×{combo}</Text>
              </View>
            )}
          </View>
        )}

        <View style={s.bottomRow}>
          <TouchableOpacity style={s.audioBtn} activeOpacity={0.85} onPress={() => playAudio(currentItem?.char)}>
            <Feather name="volume-2" size={19} color={colors.blue} />
            <Text style={s.audioBtnText}>Putar Audio</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.nextBtn, !isAnswered && s.nextBtnDisabled]}
            activeOpacity={0.85}
            disabled={!isAnswered}
            onPress={handleNext}
          >
            <Text style={s.nextBtnText}>Lanjut</Text>
            <Feather name="arrow-right" size={20} color={colors.ink} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadTxt: { marginTop: 12, fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted },
  header: {
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12,
  },
  exitBtn: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },
  headerTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, flex: 1, textAlign: 'center' },
  counter: { fontSize: 14, color: colors.muted, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', minWidth: 52, textAlign: 'right' },
  timerBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.lightBlue,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, minWidth: 64, justifyContent: 'center',
  },
  timerDanger: { backgroundColor: colors.pink },
  timerTxt: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  timerRed: { color: colors.red },
  progWrap: { paddingHorizontal: 20 },
  body: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: TAB_BAR_CLEARANCE },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28, marginBottom: 8 },
  comboBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.cream,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill,
  },
  comboTxt: { color: '#C98A00', fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', fontSize: 12 },
  liveSc: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },

  card: {
    backgroundColor: colors.white, borderRadius: 32, padding: 20, overflow: 'hidden',
    alignItems: 'center', marginBottom: 18, ...shadow,
  },
  cardCircle: {
    position: 'absolute', right: -60, top: -70, width: 190, height: 190,
    borderRadius: 95, backgroundColor: colors.lightBlue, opacity: 0.55,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'stretch', marginBottom: 14, zIndex: 1 },
  chip: { backgroundColor: colors.lightBlue, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill },
  chipText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  audioPip: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.lightBlue,
    alignItems: 'center', justifyContent: 'center',
  },
  charBox: {
    width: 210, height: 210, maxWidth: '80%', borderRadius: 30, borderWidth: 1.5,
    borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginBottom: 16, zIndex: 1,
  },
  guideV: { position: 'absolute', top: 14, bottom: 14, width: 1, backgroundColor: colors.line },
  guideH: { position: 'absolute', left: 14, right: 14, height: 1, backgroundColor: colors.line },
  char: { fontSize: Math.max(SH * 0.13, 92), fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, includeFontPadding: false },
  hint: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, zIndex: 1 },

  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  optBtn: {
    width: '48%', flexGrow: 1, backgroundColor: colors.white, borderRadius: 22,
    paddingVertical: 19, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: colors.line, ...shadowSmall,
  },
  optOk: { backgroundColor: colors.mint, borderColor: colors.green },
  optBad: { backgroundColor: colors.pink, borderColor: colors.red },
  optTxt: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  optTxtOk: { color: colors.greenDark },
  optTxtBad: { color: colors.rose },
  optCheck: {
    position: 'absolute', right: 14, width: 27, height: 27, borderRadius: 14,
    backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center',
  },

  feedbackBox: {
    flexDirection: 'row', alignItems: 'center', gap: 13, borderRadius: 26,
    padding: 16, marginBottom: 18,
  },
  feedbackGood: { backgroundColor: colors.mint },
  feedbackBad: { backgroundColor: colors.pink },
  feedbackIcon: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  feedbackTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 2 },
  feedbackSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.greenDark, lineHeight: 16 },
  comboPill: {
    flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: colors.white,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill,
  },
  comboPillText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },

  bottomRow: { flexDirection: 'row', gap: 12, marginTop: 2 },
  audioBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.line,
    borderRadius: radius.pill, paddingVertical: 16, paddingHorizontal: 20,
  },
  audioBtnText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  nextBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: colors.yellow, borderRadius: radius.pill, paddingVertical: 16, ...shadowSmall,
  },
  nextBtnDisabled: { opacity: 0.45 },
  nextBtnText: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },

  resultWrap: { flexGrow: 1, padding: 24, paddingBottom: TAB_BAR_CLEARANCE, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 12, marginBottom: 2 },
  modeSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginBottom: 16 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginBottom: 16 },
  scoreBig: { fontSize: 42, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  scoreUnit: { fontSize: 16, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  pills: { flexDirection: 'row', gap: 10, marginBottom: 16, width: '100%' },
  pill: { flex: 1, backgroundColor: colors.white, borderRadius: 22, paddingVertical: 14, alignItems: 'center', ...shadowSmall },
  pillV: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 2 },
  pillL: { fontSize: 10, color: colors.muted, fontWeight: '700', fontFamily: 'Figtree_700Bold' },
  wrongBox: { width: '100%', marginBottom: 16 },
  wrongTitle: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginBottom: 8, textAlign: 'center' },
  wrongRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  wrongChip: { backgroundColor: colors.pink, borderRadius: 18, paddingVertical: 8, paddingHorizontal: 14, alignItems: 'center' },
  wrongChar: { fontSize: 22, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  wrongRomaji: { fontSize: 10, color: colors.muted, fontWeight: '700', fontFamily: 'Figtree_700Bold' },
  chipReason: { fontSize: 9, color: colors.rose, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', marginTop: 2 },
  primaryBtn: { backgroundColor: colors.yellow, width: '100%', paddingVertical: 16, borderRadius: radius.pill, alignItems: 'center', marginBottom: 10, ...shadowSmall },
  primaryBtnTxt: { color: colors.ink, fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  secBtn: {
    width: '100%', paddingVertical: 14, alignItems: 'center', backgroundColor: colors.white,
    borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line,
  },
  secBtnTxt: { color: colors.blue, fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
});
