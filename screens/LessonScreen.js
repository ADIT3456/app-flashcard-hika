// screens/LessonScreen.js
// Sesi pelajaran Jalur Belajar ala Duolingo:
// 10 soal campuran, hati 5 ketat, umpan balik langsung, soal salah diulang di akhir.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall } from '../components/theme';
import { ProgressBar, PillButton } from '../components/ui';
import Mascot from '../components/Mascot';
import ArrangeTiles from '../components/ArrangeTiles';
import { getCompanion } from '../components/companions';
import { getProfileSummary, completeLesson } from '../db';
import { getLesson, getNextLesson, buildLessonQuestions } from '../data/lessons';
import { speakJapanese, stopSpeaking } from '../utils/speech';

const PRAISE = ['Hebat!', 'Tepat sekali!', 'Kamu bisa!', 'Luar biasa!', 'Terus begitu!'];
const ENCOURAGE = ['Tidak apa-apa, coba ingat lagi ya.', 'Hampir! Perhatikan jawaban benarnya.', 'Pelan-pelan saja, kamu pasti bisa.'];

export default function LessonScreen({ route, navigation }) {
  const lessonId = route?.params?.lessonId;
  const lesson = useMemo(() => getLesson(lessonId), [lessonId]);
  const nextLesson = useMemo(() => getNextLesson(lesson.id), [lesson.id]);
  const initialQuestions = useMemo(() => buildLessonQuestions(lesson.id), [lesson.id]);

  const [queue, setQueue] = useState(initialQuestions);
  const [index, setIndex] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [selectedId, setSelectedId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { correct, text }
  const [phase, setPhase] = useState('play'); // play | done | failed
  const [result, setResult] = useState(null);
  const [companionId, setCompanionId] = useState('hika');
  // Pasangkan pasangan
  const [matchLeft, setMatchLeft] = useState(null);
  const [matchedIds, setMatchedIds] = useState([]);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [wrongPair, setWrongPair] = useState(null);
  // Susun kepingan
  const [pickedTiles, setPickedTiles] = useState([]);
  const [draggingTiles, setDraggingTiles] = useState(false);

  const startedAt = useRef(new Date().toISOString());
  const firstTry = useRef({}); // uid -> true bila benar pada percobaan pertama
  const seen = useRef(new Set());
  const finishing = useRef(false);
  const shake = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  const question = queue[index];
  const total = initialQuestions.length;
  const doneUnique = Object.keys(firstTry.current).length;
  const correctFirstTry = Object.values(firstTry.current).filter(Boolean).length;
  const companion = getCompanion(companionId);

  useEffect(() => {
    getProfileSummary().then((p) => setCompanionId(p.companionId || 'hika')).catch(() => {});
  }, []);

  // Putar audio otomatis untuk soal dengar.
  useEffect(() => {
    if (phase === 'play' && question?.type === 'listen' && question.audioText) {
      const t = setTimeout(() => speakJapanese(question.audioText), 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [index, phase, question?.uid]);

  useEffect(() => () => stopSpeaking(), []);

  const animateFeedback = (correct) => {
    if (correct) {
      Animated.sequence([
        Animated.timing(pop, { toValue: 1.06, duration: 130, useNativeDriver: true }),
        Animated.timing(pop, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.sequence([
        Animated.timing(shake, { toValue: 9, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -9, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 6, duration: 55, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
    }
  };

  const resetAnswerState = () => {
    setSelectedId(null);
    setFeedback(null);
    setMatchLeft(null);
    setMatchedIds([]);
    setMatchMistakes(0);
    setWrongPair(null);
    setPickedTiles([]);
  };

  const restart = () => {
    startedAt.current = new Date().toISOString();
    firstTry.current = {};
    seen.current = new Set();
    finishing.current = false;
    setQueue(buildLessonQuestions(lesson.id));
    setIndex(0);
    setHearts(5);
    setResult(null);
    setPhase('play');
    resetAnswerState();
  };

  // navigation.replace ke pelajaran berikutnya memakai instance layar yang sama:
  // reset seluruh state sesi setiap lessonId berubah.
  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) { firstMount.current = false; return; }
    restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

  const finishLesson = async () => {
    if (finishing.current) return;
    finishing.current = true;
    const score = Object.values(firstTry.current).filter(Boolean).length;
    try {
      const res = await completeLesson({
        lessonId: lesson.id,
        score,
        total,
        startedAt: startedAt.current,
      });
      setResult({ ...res, score, heartsLeft: hearts });
    } catch (e) {
      console.warn(e);
      setResult({ xp: score * 10, accuracy: Math.round((score / total) * 100), score, heartsLeft: hearts });
    }
    setPhase('done');
  };

  const registerAnswer = (correct) => {
    const isFirst = !seen.current.has(question.uid);
    if (isFirst) {
      seen.current.add(question.uid);
      firstTry.current[question.uid] = correct;
    }
    if (!correct) {
      setHearts((h) => Math.max(0, h - 1));
      // Soal salah diulang di akhir sesi.
      setQueue((q) => [...q, { ...question, uid: question.uid, retry: true }]);
    }
    animateFeedback(correct);
    setFeedback({
      correct,
      text: correct
        ? PRAISE[doneUnique % PRAISE.length]
        : ENCOURAGE[doneUnique % ENCOURAGE.length],
    });
  };

  const canCheck = () => {
    if (!question || feedback) return false;
    if (question.type === 'match') return matchedIds.length === question.pairs.length;
    if (question.type === 'arrange') return pickedTiles.length === question.tokens.length;
    return !!selectedId;
  };

  const check = () => {
    if (!canCheck()) return;
    let correct = false;
    if (question.type === 'match') correct = matchMistakes === 0;
    else if (question.type === 'arrange') {
      correct = pickedTiles.map((t) => t.label).join('') === question.tokens.join('');
    } else correct = selectedId === question.answerId;
    registerAnswer(correct);
  };

  const continueNext = () => {
    stopSpeaking();
    if (hearts <= 0) {
      setPhase('failed');
      return;
    }
    if (index >= queue.length - 1) {
      finishLesson();
      return;
    }
    resetAnswerState();
    setIndex((i) => i + 1);
  };

  const exitLesson = () => {
    Alert.alert('Keluar dari pelajaran?', 'Kemajuan pelajaran ini tidak akan tersimpan.', [
      { text: 'Tetap belajar', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  };

  // ----- Interaksi pasangkan pasangan -----
  const tapMatchLeft = (pair) => {
    if (feedback || matchedIds.includes(pair.id)) return;
    setMatchLeft(pair.id);
    setWrongPair(null);
  };
  const tapMatchRight = (pair) => {
    if (feedback || matchedIds.includes(pair.id) || !matchLeft) return;
    if (pair.id === matchLeft) {
      setMatchedIds((m) => [...m, pair.id]);
      setMatchLeft(null);
    } else {
      setMatchMistakes((m) => m + 1);
      setWrongPair(pair.id);
      animateFeedback(false);
      setTimeout(() => setWrongPair(null), 450);
    }
  };


  // ---------- Layar selesai / gagal ----------
  if (phase === 'done' || phase === 'failed') {
    const failed = phase === 'failed';
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.resultBody} showsVerticalScrollIndicator={false}>
          <Mascot size={150} variant={companionId} />
          <Text style={styles.resultTitle}>{failed ? 'Hati habis' : 'Pelajaran selesai!'}</Text>
          <Text style={styles.resultSub}>
            {failed
              ? 'Tidak apa-apa. Ulangi pelajarannya, kamu pasti bisa melewatinya.'
              : `${lesson.unitTitle} · ${lesson.title} tuntas. ${companion.name} bangga padamu!`}
          </Text>
          {!failed && result && (
            <View style={styles.resultStats}>
              <View style={[styles.resultStat, { backgroundColor: colors.cream }]}>
                <Feather name="zap" size={22} color="#C98A00" />
                <Text style={styles.resultStatNum}>+{result.xp} XP</Text>
                <Text style={styles.resultStatLabel}>XP diperoleh</Text>
              </View>
              <View style={[styles.resultStat, { backgroundColor: colors.mint }]}>
                <Feather name="target" size={22} color={colors.greenDark} />
                <Text style={styles.resultStatNum}>{result.accuracy}%</Text>
                <Text style={styles.resultStatLabel}>Akurasi</Text>
              </View>
              <View style={[styles.resultStat, { backgroundColor: colors.pink }]}>
                <Feather name="heart" size={22} color={colors.rose} />
                <Text style={styles.resultStatNum}>{result.heartsLeft}</Text>
                <Text style={styles.resultStatLabel}>Hati tersisa</Text>
              </View>
            </View>
          )}
          {failed ? (
            <>
              <PillButton label="Ulangi Pelajaran" icon="rotate-ccw" onPress={restart} style={styles.resultBtn} />
              <PillButton label="Kembali ke Jalur" icon="map" variant="white" onPress={() => navigation.goBack()} style={styles.resultBtn} />
            </>
          ) : (
            <>
              {nextLesson && (
                <PillButton
                  label={`Lanjut: ${nextLesson.title}`}
                  icon="arrow-right"
                  onPress={() => navigation.replace('Lesson', { lessonId: nextLesson.id })}
                  style={styles.resultBtn}
                />
              )}
              <PillButton label="Kembali ke Jalur" icon="map" variant="white" onPress={() => navigation.goBack()} style={styles.resultBtn} />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!question) return null;
  const item = question.item;
  const isChoice = ['meaning', 'listen', 'kana_reading'].includes(question.type);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.body}>
        {/* Header: keluar + progress + hati */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.exitBtn} activeOpacity={0.85} onPress={exitLesson} accessibilityLabel="Keluar pelajaran">
            <Feather name="x" size={22} color={colors.muted} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <ProgressBar percent={(doneUnique / total) * 100} color={colors.green} height={14} />
          </View>
          <View style={styles.heartsRow}>
            <Feather name="heart" size={22} color={colors.rose} />
            <Text style={styles.heartsText}>{hearts}</Text>
          </View>
        </View>

        <ScrollView
          scrollEnabled={!draggingTiles}
          style={{ flex: 1 }}
          contentContainerStyle={styles.questionBody}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.mascotRow}>
            <Mascot size={74} variant={companionId} />
            <View style={styles.speechBubble}>
              <Text style={styles.speechText}>
                {question.retry ? 'Sekali lagi, kamu pasti bisa!' : question.prompt}
              </Text>
              {!!question.sub && <Text style={styles.speechSub}>{question.sub}</Text>}
            </View>
          </View>

          <Animated.View style={{ transform: [{ translateX: shake }, { scale: pop }] }}>
            {/* Soal pilihan: kata besar / audio */}
            {isChoice && question.type !== 'listen' && item && (
              <View style={styles.wordCard}>
                <Text style={styles.wordJp}>{question.sub ? question.sub : item.jp}</Text>
                {!question.sub && item.reading !== item.jp && (
                  <Text style={styles.wordReading}>{item.reading}</Text>
                )}
                <TouchableOpacity
                  style={styles.audioBtn}
                  activeOpacity={0.85}
                  onPress={() => speakJapanese(item.audioText)}
                  accessibilityLabel="Dengarkan"
                >
                  <Feather name="volume-2" size={20} color={colors.blue} />
                </TouchableOpacity>
              </View>
            )}
            {question.type === 'listen' && (
              <TouchableOpacity
                style={styles.listenCard}
                activeOpacity={0.9}
                onPress={() => speakJapanese(question.audioText)}
                accessibilityLabel="Putar suara"
              >
                <View style={styles.listenIcon}>
                  <Feather name="volume-2" size={34} color={colors.white} />
                </View>
                <Text style={styles.listenText}>Ketuk untuk dengar lagi</Text>
              </TouchableOpacity>
            )}

            {isChoice && (
              <View style={styles.options}>
                {question.options.map((opt) => {
                  const selected = selectedId === opt.id;
                  const showState = feedback && (opt.id === question.answerId || selected);
                  const correctOpt = opt.id === question.answerId;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.85}
                      disabled={!!feedback}
                      onPress={() => setSelectedId(opt.id)}
                      style={[
                        styles.option,
                        selected && !feedback && styles.optionSelected,
                        showState && correctOpt && styles.optionCorrect,
                        showState && !correctOpt && styles.optionWrong,
                      ]}
                    >
                      <Text style={styles.optionLabel}>{opt.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Pasangkan pasangan */}
            {question.type === 'match' && (
              <View style={styles.matchRow}>
                <View style={styles.matchCol}>
                  {question.leftOrder.map((pair) => {
                    const matched = matchedIds.includes(pair.id);
                    const selected = matchLeft === pair.id;
                    return (
                      <TouchableOpacity
                        key={`l-${pair.id}`}
                        activeOpacity={0.85}
                        disabled={matched || !!feedback}
                        onPress={() => tapMatchLeft(pair)}
                        style={[
                          styles.matchChip,
                          selected && styles.optionSelected,
                          matched && styles.matchDone,
                        ]}
                      >
                        <Text style={[styles.matchText, matched && styles.matchTextDone]}>{pair.left}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={styles.matchCol}>
                  {question.rightOrder.map((pair) => {
                    const matched = matchedIds.includes(pair.id);
                    const wrong = wrongPair === pair.id;
                    return (
                      <TouchableOpacity
                        key={`r-${pair.id}`}
                        activeOpacity={0.85}
                        disabled={matched || !!feedback}
                        onPress={() => tapMatchRight(pair)}
                        style={[
                          styles.matchChip,
                          matched && styles.matchDone,
                          wrong && styles.optionWrong,
                        ]}
                      >
                        <Text style={[styles.matchText, matched && styles.matchTextDone]} numberOfLines={2}>
                          {pair.right}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Susun kepingan: drag and drop ala Duolingo */}
            {question.type === 'arrange' && (
              <>
                <View style={styles.arrangeHint}>
                  <View style={styles.arrangeHintIcon}>
                    <Feather name="move" size={18} color={colors.white} />
                  </View>
                  <Text style={styles.arrangeHintText}>
                    Seret kepingan ke garis jawaban, atau ketuk
                  </Text>
                </View>
                <ArrangeTiles
                  tiles={question.tiles}
                  pickedTiles={pickedTiles}
                  onChangePicked={setPickedTiles}
                  maxPicked={question.tokens.length}
                  disabled={!!feedback}
                  onDragActiveChange={setDraggingTiles}
                />
              </>
            )}
          </Animated.View>
        </ScrollView>

        {/* Panel bawah: Periksa / umpan balik */}
        {feedback ? (
          <View style={[styles.feedbackPanel, feedback.correct ? styles.feedbackOk : styles.feedbackBad]}>
            <View style={styles.feedbackRow}>
              <View style={[styles.feedbackIcon, { backgroundColor: colors.white }]}>
                <Feather
                  name={feedback.correct ? 'check' : 'x'}
                  size={24}
                  color={feedback.correct ? colors.green : colors.rose}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.feedbackTitle, { color: feedback.correct ? colors.greenDark : colors.rose }]}>
                  {feedback.correct ? `Benar! ${feedback.text}` : 'Kurang tepat'}
                </Text>
                <Text style={styles.feedbackAnswer}>
                  {feedback.correct ? question.answerText : `Jawaban benar: ${question.answerText}`}
                </Text>
              </View>
            </View>
            <PillButton
              label={hearts <= 0 ? 'Lihat Hasil' : 'Lanjut'}
              icon="arrow-right"
              variant={feedback.correct ? 'yellow' : 'blue'}
              onPress={continueNext}
            />
          </View>
        ) : (
          <View style={styles.checkPanel}>
            <PillButton label="Periksa" icon="check" onPress={check} disabled={!canCheck()} />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingHorizontal: 20, paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  exitBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  heartsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heartsText: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.rose },
  questionBody: { paddingBottom: 24 },
  mascotRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginBottom: 20 },
  speechBubble: { flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 13, ...shadowSmall },
  speechText: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, lineHeight: 23 },
  speechSub: { fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 3, lineHeight: 19 },
  wordCard: { backgroundColor: colors.white, borderRadius: 28, paddingVertical: 30, paddingHorizontal: 20, alignItems: 'center', marginBottom: 18, ...shadow },
  wordJp: { fontSize: 44, fontWeight: '700', color: colors.ink, textAlign: 'center', includeFontPadding: false },
  wordReading: { fontSize: 17, fontWeight: '700', color: colors.muted, marginTop: 6 },
  audioBtn: { marginTop: 16, width: 52, height: 52, borderRadius: 26, backgroundColor: colors.lightBlue, alignItems: 'center', justifyContent: 'center' },
  listenCard: { backgroundColor: colors.blue, borderRadius: 28, paddingVertical: 30, alignItems: 'center', marginBottom: 18, ...shadow },
  listenIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  listenText: { fontSize: 14, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginTop: 14 },
  options: { gap: 12 },
  option: { backgroundColor: colors.white, borderRadius: 22, paddingVertical: 17, paddingHorizontal: 18, borderWidth: 2, borderColor: colors.line, borderBottomWidth: 5, alignItems: 'center' },
  optionSelected: { backgroundColor: colors.lightBlue, borderColor: colors.blue },
  optionCorrect: { backgroundColor: colors.mint, borderColor: colors.green },
  optionWrong: { backgroundColor: colors.pink, borderColor: colors.rose },
  optionLabel: { fontSize: 18, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  optionSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 2 },
  matchRow: { flexDirection: 'row', gap: 14 },
  matchCol: { flex: 1, minWidth: 0, gap: 12 },
  matchChip: { backgroundColor: colors.white, borderRadius: 20, paddingVertical: 16, paddingHorizontal: 10, borderWidth: 2, borderColor: colors.line, borderBottomWidth: 5, alignItems: 'center', justifyContent: 'center', minHeight: 62 },
  matchDone: { backgroundColor: colors.mint, borderColor: colors.green, opacity: 0.65 },
  matchText: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  matchTextDone: { color: colors.greenDark },
  arrangeHint: {
    flexDirection: 'row', alignItems: 'center', gap: 11, alignSelf: 'stretch',
    backgroundColor: colors.cream, borderWidth: 2, borderColor: colors.yellow,
    borderRadius: 20, paddingVertical: 11, paddingHorizontal: 14, marginBottom: 16,
  },
  arrangeHintIcon: {
    width: 36, height: 36, borderRadius: 18, flexShrink: 0,
    backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center',
  },
  arrangeHintText: {
    flex: 1, minWidth: 0, fontSize: 14, fontWeight: '800',
    fontFamily: 'Figtree_800ExtraBold', color: colors.ink, lineHeight: 19,
  },
  checkPanel: { paddingVertical: 16, paddingBottom: 24 },
  feedbackPanel: { marginHorizontal: -20, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  feedbackOk: { backgroundColor: colors.mint },
  feedbackBad: { backgroundColor: colors.pink },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 16 },
  feedbackIcon: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  feedbackTitle: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  feedbackAnswer: { fontSize: 14, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink, marginTop: 2, lineHeight: 19 },
  resultBody: { paddingHorizontal: 24, paddingTop: 36, paddingBottom: 40, alignItems: 'center' },
  resultTitle: { fontSize: 29, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center', marginTop: 16 },
  resultSub: { fontSize: 15, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', lineHeight: 22, marginTop: 8, marginBottom: 24 },
  resultStats: { flexDirection: 'row', gap: 11, alignSelf: 'stretch', marginBottom: 26 },
  resultStat: { flex: 1, minWidth: 0, borderRadius: 24, paddingVertical: 17, paddingHorizontal: 8, alignItems: 'center', gap: 5 },
  resultStatNum: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  resultStatLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, textAlign: 'center' },
  resultBtn: { alignSelf: 'stretch', marginBottom: 12 },
});
