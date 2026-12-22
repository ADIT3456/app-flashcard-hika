// screens/HomeScreen.js
// Dashboard Utama Hika Flashcard — redesign paket Hika (preview 01-kana-beranda)

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { ALL_KOTOBA } from '../data/kotoba';
import { getNamespaceData, calculateMastery } from '../utils/mastery';
import { getProgressSummary, getKanaCategoryMastery, getWeakKana, getProfileSummary, getLessonProgressMap } from '../db';
import { TOTAL_LESSONS, getActiveLesson } from '../data/lessons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import Mascot from '../components/Mascot';
import { ProgressBar, SectionHeader } from '../components/ui';
import UserAvatar from '../components/Avatar';
import { getCompanion } from '../components/companions';

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi,';
  if (h < 15) return 'Selamat siang,';
  if (h < 19) return 'Selamat sore,';
  return 'Selamat malam,';
}

export default function HomeScreen({ navigation }) {
  const isFocused = useIsFocused();
  const [stats, setStats] = useState({ mastered: 0, learning: 0, unlearned: 92, total: 92, percentage: 0 });
  const [categoryStats, setCategoryStats] = useState({
    hiragana: { mastered: 0, learning: 0, unlearned: 46, total: 46, percentage: 0 },
    katakana: { mastered: 0, learning: 0, unlearned: 46, total: 46, percentage: 0 },
  });
  const [weakCount, setWeakCount] = useState(0);
  const [kotobaStats, setKotobaStats] = useState({ mastered: 0, total: 1000 });
  const [profile, setProfile] = useState({ name: '', companionId: 'hika', streak: 0 });
  const [lessonMap, setLessonMap] = useState({});

  useEffect(() => {
    if (isFocused) {
      getProgressSummary('kana', 92).then(setStats).catch(console.warn);
      getKanaCategoryMastery().then(setCategoryStats).catch(console.warn);
      getWeakKana(50).then((items) => setWeakCount(items.length)).catch(console.warn);
      getProfileSummary().then(setProfile).catch(console.warn);
      getLessonProgressMap().then(setLessonMap).catch(console.warn);
      getNamespaceData('kotoba').then((kData) => {
        let mastered = 0;
        ALL_KOTOBA.forEach((w) => {
          if (calculateMastery(kData?.[w.id]) === 'mastered') mastered++;
        });
        setKotobaStats({ mastered, total: ALL_KOTOBA.length });
      });
    }
  }, [isFocused]);

  const activeLesson = getActiveLesson(lessonMap);
  const lessonsDone = Object.keys(lessonMap).length;

  const startPractice = (mode, category = 'all') => {
    navigation.navigate('KanaPractice', { mode, category });
  };

  const modes = [
    { key: 'belajar', title: 'Mode Belajar', desc: 'Karakter → romaji → audio', icon: 'book-open', bg: colors.mint, fg: colors.greenDark, onPress: () => startPractice('belajar') },
    { key: 'timed', title: 'Timed Challenge', desc: '45 detik, uji kecepatan', icon: 'zap', bg: colors.cream, fg: '#C98A00', onPress: () => startPractice('timed_challenge') },
    { key: 'weak', title: 'Ulangi yang Sulit', desc: 'Fokus huruf sering salah', icon: 'target', bg: colors.pink, fg: colors.rose, badge: weakCount > 0 ? String(weakCount) : null, onPress: () => startPractice('weak_spot') },
    { key: 'kata', title: 'Kata Katakana', desc: 'Kata serapan & audio', icon: 'edit-3', bg: colors.lightBlue, fg: colors.blue, badge: 'BARU', badgeBlue: true, onPress: () => navigation.navigate('KatakanaWords') },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Header: avatar + sapaan + streak + bell */}
        <View style={styles.header}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.navigate('Profile')} accessibilityLabel="Buka profil">
            <UserAvatar size={54} avatarId={profile.avatarId} name={profile.name} photoUri={profile.avatarPhoto} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetSmall}>{greeting()}</Text>
            <Text style={styles.greetName}>{profile.name || 'Ayo belajar!'}</Text>
          </View>
          <TouchableOpacity style={styles.streakPill} activeOpacity={0.85} onPress={() => navigation.navigate('Missions')} accessibilityLabel="Misi dan hadiah">
            <Feather name="droplet" size={17} color={colors.orange} />
            <Text style={styles.streakText}>{profile.streak}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bellBtn} activeOpacity={0.85} onPress={() => navigation.navigate('Missions')} accessibilityLabel="Misi harian">
            <Feather name="bell" size={21} color={colors.ink} />
          </TouchableOpacity>
        </View>

        {/* Kartu utama: Jalur Belajar (pelajaran berikutnya) */}
        <View style={[styles.heroCard, { backgroundColor: getCompanion(profile.companionId).cardBg }]}>
          <View style={styles.heroCircle} />
          <View style={{ flex: 1, zIndex: 1, minWidth: 0 }}>
            <Text style={styles.heroKicker}>
              JALUR BELAJAR · {lessonsDone}/{TOTAL_LESSONS} PELAJARAN
            </Text>
            <Text style={styles.heroTitle}>
              {activeLesson ? activeLesson.title : 'Jalur Selesai!'}
            </Text>
            <Text style={styles.heroSub}>
              {activeLesson
                ? `Unit ${activeLesson.unitNumber} · ${activeLesson.unitTitle} — 10 soal, 5 hati`
                : 'Semua unit tuntas. Ulangi pelajaran favoritmu!'}
            </Text>
            <View style={styles.heroProgress}>
              <ProgressBar percent={(lessonsDone / TOTAL_LESSONS) * 100} color={colors.yellow} height={8} trackColor="rgba(255,255,255,0.35)" />
            </View>
            <TouchableOpacity
              style={styles.heroBtn}
              activeOpacity={0.85}
              onPress={() => activeLesson
                ? navigation.navigate('Lesson', { lessonId: activeLesson.id })
                : navigation.navigate('LessonPath')}
            >
              <Text style={styles.heroBtnText}>{activeLesson ? 'Lanjut pelajaran' : 'Lihat jalur'}</Text>
              <Feather name="arrow-right" size={19} color={colors.ink} />
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.8} onPress={() => navigation.navigate('LessonPath')} style={styles.heroMapLink}>
              <Feather name="map" size={15} color={colors.white} />
              <Text style={styles.heroMapText}>Lihat peta jalur</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.heroMascot} activeOpacity={0.9} onPress={() => navigation.navigate('Companion')} accessibilityLabel="Pilih teman belajar">
            <Mascot size={118} variant={profile.companionId} />
          </TouchableOpacity>
        </View>

        {/* Penguasaan Kana */}
        <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={() => navigation.navigate('ProgressTab')}>
          <View style={styles.cardHeader}>
            <View style={styles.kanaIcon}>
              <Text style={styles.kanaIconText}>あ</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Penguasaan Kana</Text>
              <Text style={styles.cardSub}>46 huruf dasar</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailText}>Detail</Text>
              <Feather name="arrow-right" size={16} color={colors.blue} />
            </View>
          </View>
          <View style={styles.kanaSplitRow}>
            <View style={styles.kanaCol}>
              <View style={styles.colHeader}>
                <Text style={styles.colName}>Hiragana</Text>
                <Text style={styles.colPercent}>{categoryStats.hiragana.percentage}%</Text>
              </View>
              <ProgressBar percent={categoryStats.hiragana.percentage} color={colors.blue} />
              <Text style={styles.colCount}>{categoryStats.hiragana.mastered} / 46 mahir</Text>
            </View>
            <View style={styles.kanaCol}>
              <View style={styles.colHeader}>
                <Text style={styles.colName}>Katakana</Text>
                <Text style={styles.colPercent}>{categoryStats.katakana.percentage}%</Text>
              </View>
              <ProgressBar percent={categoryStats.katakana.percentage} color={colors.orange} />
              <Text style={styles.colCount}>{categoryStats.katakana.mastered} / 46 mahir</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Misi Harian (ringkasan dari statistik asli) */}
        <TouchableOpacity style={styles.missionCard} activeOpacity={0.92} onPress={() => navigation.navigate('Missions')}>
          <View style={styles.missionHeader}>
            <Feather name="star" size={19} color={colors.amber} />
            <Text style={styles.missionTitle}>Misi Harian</Text>
            <View style={{ flex: 1 }} />
            <Feather name="clock" size={16} color={colors.muted} />
            <Text style={styles.missionClock}>Hari ini</Text>
          </View>
          <View style={styles.missionRow}>
            <View style={styles.missionItem}>
              <View style={[styles.missionIcon, { backgroundColor: colors.mint }]}>
                <Feather name="check" size={17} color={colors.green} />
              </View>
              <View style={styles.missionText}>
                <Text style={styles.missionLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Kana mahir</Text>
                <Text style={[styles.missionValue, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{stats.mastered}/{stats.total}</Text>
              </View>
            </View>
            <View style={styles.missionItem}>
              <View style={[styles.missionIcon, { backgroundColor: colors.lightBlue }]}>
                <Feather name="book-open" size={16} color={colors.blue} />
              </View>
              <View style={styles.missionText}>
                <Text style={styles.missionLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Kotoba</Text>
                <Text style={styles.missionValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{kotobaStats.mastered}/{kotobaStats.total}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.missionItem} activeOpacity={0.85} onPress={() => startPractice('weak_spot')}>
              <View style={[styles.missionIcon, { backgroundColor: colors.pink }]}>
                <Feather name="target" size={16} color={colors.rose} />
              </View>
              <View style={styles.missionText}>
                <Text style={styles.missionLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>Perlu ulang</Text>
                <Text style={styles.missionValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{weakCount} huruf</Text>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>

        {/* Mode Latihan */}
        <SectionHeader title="Mode Latihan" />
        <View style={styles.modeGrid}>
          {modes.map((m) => (
            <TouchableOpacity key={m.key} style={[styles.modeCard, { backgroundColor: m.bg }]} activeOpacity={0.85} onPress={m.onPress}>
              <View style={styles.modeTop}>
                <View style={styles.modeIconBox}>
                  <Feather name={m.icon} size={23} color={m.fg} />
                </View>
                {m.badge ? (
                  <View style={[styles.modeBadge, m.badgeBlue && { backgroundColor: colors.blue }]}>
                    <Text style={styles.modeBadgeText}>{m.badge}</Text>
                  </View>
                ) : (
                  <Feather name="arrow-right" size={19} color={m.fg} />
                )}
              </View>
              <Text style={styles.modeTitle}>{m.title}</Text>
              <Text style={[styles.modeDesc, { color: m.fg }]}>{m.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Flashcard Karakter */}
        <SectionHeader title="Flashcard Karakter" />
        <View style={styles.cardRow}>
          <TouchableOpacity style={styles.studyCard} activeOpacity={0.85} onPress={() => navigation.navigate('SessionSetup', { type: 'hiragana' })}>
            <Text style={[styles.nativeChar, { color: colors.blue }]}>あ</Text>
            <Text style={styles.cardLabel}>Hiragana</Text>
            <Text style={styles.cardCount}>46 Karakter</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.studyCard} activeOpacity={0.85} onPress={() => navigation.navigate('SessionSetup', { type: 'katakana' })}>
            <Text style={[styles.nativeChar, { color: colors.orange }]}>ア</Text>
            <Text style={styles.cardLabel}>Katakana</Text>
            <Text style={styles.cardCount}>46 Karakter</Text>
          </TouchableOpacity>
        </View>

        {/* Modul Lanjutan */}
        <SectionHeader title="Modul Lanjutan" />
        <TouchableOpacity style={[styles.banner, { backgroundColor: colors.lightBlue }]} activeOpacity={0.85} onPress={() => navigation.navigate('KotobaTab')}>
          <View style={styles.bannerIconBox}><Feather name="book-open" size={23} color={colors.blue} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Kosakata Kurikulum Minna</Text>
            <Text style={styles.bannerDesc}>Bab 1–50 bertahap dari pemula sampai menengah</Text>
          </View>
          <Feather name="arrow-right" size={20} color={colors.blue} />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.banner, { backgroundColor: colors.cream }]} activeOpacity={0.85} onPress={() => navigation.navigate('JLPTTab')}>
          <View style={styles.bannerIconBox}><Feather name="award" size={23} color="#C98A00" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>JLPT Training</Text>
            <Text style={styles.bannerDesc}>Latihan soal & simulasi ujian N5, N4, N3</Text>
          </View>
          <Feather name="arrow-right" size={20} color="#C98A00" />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },

  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.yellow, ...shadowSmall },
  avatarEye: { position: 'absolute', top: 20, width: 5, height: 8, borderRadius: 3, backgroundColor: colors.ink },
  avatarSmile: {
    position: 'absolute', alignSelf: 'center', top: 24, width: 20, height: 14, borderRadius: 10,
    borderBottomWidth: 2.5, borderColor: colors.ink,
  },
  avatarCheek: { position: 'absolute', top: 30, width: 9, height: 6, borderRadius: 3, backgroundColor: '#FF9EBB' },
  greetSmall: { fontSize: 14, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted },
  greetName: { fontSize: 21, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  streakPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, ...shadowSmall,
  },
  streakText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  bellBtn: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', ...shadowSmall,
  },

  heroCard: {
    backgroundColor: colors.blue, borderRadius: 32, padding: 22,
    flexDirection: 'row', overflow: 'hidden', marginBottom: 18, ...shadow,
  },
  heroCircle: {
    position: 'absolute', right: -50, top: -60, width: 190, height: 190,
    borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)',
  },
  heroKicker: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: 'rgba(255,255,255,0.85)', marginBottom: 6 },
  heroTitle: { fontSize: 27, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, lineHeight: 33, marginBottom: 8 },
  heroSub: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.9)', marginBottom: 16 },
  heroBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.yellow, borderRadius: radius.pill,
    paddingVertical: 14, paddingHorizontal: 20, alignSelf: 'stretch', marginRight: 4,
  },
  heroBtnText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  heroMascot: { justifyContent: 'center', marginLeft: 2 },
  heroProgress: { marginBottom: 16, marginRight: 4 },
  heroMapLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 13 },
  heroMapText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },

  card: { backgroundColor: colors.white, borderRadius: radius.card, padding: 20, marginBottom: 16, ...shadow },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  kanaIcon: {
    width: 48, height: 48, borderRadius: 16, backgroundColor: colors.lightBlue,
    alignItems: 'center', justifyContent: 'center',
  },
  kanaIconText: { fontSize: 24, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue, includeFontPadding: false },
  cardTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  cardSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  kanaSplitRow: { flexDirection: 'row', gap: 22 },
  kanaCol: { flex: 1 },
  colHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  colName: { fontSize: 13, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted },
  colPercent: { fontSize: 19, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  colCount: { fontSize: 12, color: colors.muted, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', marginTop: 7 },

  missionCard: {
    backgroundColor: colors.cream, borderRadius: radius.card, padding: 18,
    marginBottom: 24, borderWidth: 1, borderColor: '#FFE9A8',
  },
  missionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 14 },
  missionTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  missionClock: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginLeft: 5 },
  missionRow: { flexDirection: 'row', gap: 9 },
  missionItem: {
    flex: 1, minWidth: 0, backgroundColor: colors.white, borderRadius: 20, padding: 12,
    alignItems: 'flex-start', gap: 8, overflow: 'hidden',
  },
  missionIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  missionText: { width: '100%', minWidth: 0 },
  missionLabel: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  missionValue: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 2 },

  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 13, marginBottom: 26 },
  modeCard: { width: '48%', flexGrow: 1, borderRadius: 26, padding: 16, minHeight: 132 },
  modeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  modeIconBox: {
    width: 48, height: 48, borderRadius: 17, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  modeBadge: { backgroundColor: colors.rose, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  modeBadgeText: { fontSize: 10, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white },
  modeTitle: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 3 },
  modeDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', lineHeight: 16 },

  cardRow: { flexDirection: 'row', gap: 13, marginBottom: 26 },
  studyCard: {
    flex: 1, backgroundColor: colors.white, borderRadius: 26, paddingVertical: 18,
    alignItems: 'center', ...shadowSmall,
  },
  nativeChar: { fontSize: 46, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', includeFontPadding: false, marginBottom: 4 },
  cardLabel: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  cardCount: { fontSize: 12, color: colors.muted, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', marginTop: 2 },

  banner: {
    borderRadius: 26, padding: 17, flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: 12,
  },
  bannerIconBox: {
    width: 48, height: 48, borderRadius: 17, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  bannerTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 2 },
  bannerDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 16 },
});
