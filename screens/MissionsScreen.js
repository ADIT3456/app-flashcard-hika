// screens/MissionsScreen.js — preview 08-misi-hadiah
import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { ScreenHeader, SectionHeader, ProgressBar } from '../components/ui';
import { getProfileSummary, claimMissionXp, claimWeeklyChest, exchangeXpForStar, localDateKey } from '../db';

const DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function resetCountdown() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diff = Math.max(0, midnight - now);
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function MissionsScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [countdown, setCountdown] = useState(resetCountdown());

  const load = useCallback(() => {
    getProfileSummary().then(setProfile).catch(console.warn);
  }, []);
  useFocusEffect(load);
  useEffect(() => {
    const t = setInterval(() => setCountdown(resetCountdown()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.body}><ScreenHeader title="Misi & Hadiah" onBack={() => navigation.goBack()} /></View>
      </SafeAreaView>
    );
  }

  const todayKey = localDateKey();
  const missions = [
    {
      id: 'lesson_1', icon: 'map', bg: colors.cream, fg: '#C98A00',
      title: 'Selesaikan 1 pelajaran Jalur Belajar', desc: 'Satu node di peta pelajaran',
      done: Math.min(profile.today.lessonSessions || 0, 1), target: 1, xp: 40,
      onPress: () => navigation.navigate('LessonPath'),
    },
    {
      id: 'kana_session', icon: 'check', bg: colors.mint, fg: colors.green,
      title: 'Selesaikan 1 sesi Kana', desc: 'Sesi belajar atau timed',
      done: Math.min(profile.today.kanaSessions, 1), target: 1, xp: 30,
      onPress: () => navigation.navigate('KanaPractice', { mode: 'belajar', category: 'all' }),
    },
    {
      id: 'vocab_10', icon: 'layers', bg: colors.lightBlue, fg: colors.blue,
      title: 'Ulas 10 kosakata', desc: `${Math.min(profile.today.vocabItems, 10)} dari 10 kartu diulas`,
      done: Math.min(profile.today.vocabItems, 10), target: 10, xp: 20,
      onPress: () => navigation.navigate('KotobaTab'),
    },
    {
      id: 'jlpt_5', icon: 'target', bg: colors.pink, fg: colors.rose,
      title: 'Jawab 5 soal JLPT', desc: profile.today.jlptItems > 0 ? `${Math.min(profile.today.jlptItems, 5)} dari 5 soal dijawab` : 'Belum ada soal JLPT hari ini',
      done: Math.min(profile.today.jlptItems, 5), target: 5, xp: 50,
      onPress: () => navigation.navigate('JLPTTab'),
    },
  ];

  const claimMission = async (m) => {
    const ok = await claimMissionXp(m.id, m.xp);
    if (ok) {
      Alert.alert('XP didapat!', `+${m.xp} XP dari misi "${m.title}".`);
      load();
    }
  };

  const claimChest = async () => {
    if (profile.weekStamps < 5) {
      Alert.alert('Peti belum bisa dibuka', `Kumpulkan ${5 - profile.weekStamps} stempel lagi minggu ini (belajar di hari berbeda).`);
      return;
    }
    if (profile.chestClaimed) {
      Alert.alert('Sudah dibuka', 'Peti minggu ini sudah kamu klaim. Peti baru tersedia minggu depan.');
      return;
    }
    const ok = await claimWeeklyChest(profile.weekKey);
    if (ok) {
      Alert.alert('Peti Ajaib terbuka!', '+100 XP masuk ke saldo XP kamu.');
      load();
    }
  };

  const exchange = async () => {
    if (profile.xpBalance < 50) {
      Alert.alert('XP belum cukup', `Kamu punya ${profile.xpBalance} XP. Butuh 50 XP untuk 1 Bintang Hika.`);
      return;
    }
    const ok = await exchangeXpForStar(50);
    if (ok) {
      Alert.alert('Bintang Hika didapat!', '50 XP ditukar jadi 1 Bintang Hika koleksi.');
      load();
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="Misi & Hadiah"
          onBack={() => navigation.goBack()}
          right={(
            <View style={styles.streakPill}>
              <Feather name="droplet" size={17} color={colors.orange} />
              <Text style={styles.streakText}>{profile.streak}</Text>
            </View>
          )}
        />

        {/* Streak mingguan */}
        <View style={styles.streakCard}>
          <View style={styles.streakTop}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.streakTitle}>
                {profile.streak > 0 ? `${profile.streak} hari beruntun!` : 'Mulai streak hari ini!'}
              </Text>
              <Text style={styles.streakDesc}>
                {profile.today.answers > 0
                  ? 'Sudah belajar hari ini. Api tetap menyala!'
                  : 'Selesaikan 1 sesi hari ini untuk menjaga api tetap menyala.'}
              </Text>
            </View>
            <View style={styles.flameCircle}>
              <Feather name="droplet" size={42} color={colors.orange} />
            </View>
          </View>
          <View style={styles.weekRow}>
            {profile.weekDays.map((d, i) => (
              <View key={d.key} style={styles.weekCol}>
                <Text style={[styles.weekLabel, d.isToday && { color: colors.orange }]}>{DAY_LABELS[i]}</Text>
                <View style={[
                  styles.weekCircle,
                  d.active && styles.weekCircleDone,
                  d.isToday && !d.active && styles.weekCircleToday,
                ]}>
                  {d.active
                    ? <Feather name="check" size={19} color={colors.ink} />
                    : d.isToday
                      ? <Feather name="droplet" size={17} color={colors.white} />
                      : <View style={styles.weekDot} />}
                </View>
              </View>
            ))}
          </View>
        </View>

        <SectionHeader title="Misi Hari Ini" subtitle={null} />
        <Text style={styles.resetText}>Reset dalam {countdown}</Text>

        {missions.map((m) => {
          const complete = m.done >= m.target;
          const claimed = profile.claimedMissions.includes(`${todayKey}:${m.id}`);
          return (
            <TouchableOpacity key={m.id} style={styles.missionCard} activeOpacity={0.9} onPress={m.onPress}>
              <View style={[styles.missionIcon, { backgroundColor: complete ? colors.mint : m.bg }]}>
                <Feather name={complete ? 'check' : m.icon} size={24} color={complete ? colors.green : m.fg} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={styles.missionTitle}>{m.title}</Text>
                <Text style={styles.missionDesc}>{m.desc}</Text>
                <View style={{ marginTop: 9 }}>
                  <ProgressBar percent={(m.done / m.target) * 100} color={complete ? colors.green : m.fg} height={7} />
                </View>
              </View>
              {complete && !claimed ? (
                <TouchableOpacity style={styles.claimBtn} activeOpacity={0.85} onPress={() => claimMission(m)}>
                  <Text style={styles.claimText} numberOfLines={1}>Klaim +{m.xp} XP</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.xpBadge, { backgroundColor: complete ? colors.mint : m.bg }]}>
                  <Text style={[styles.xpBadgeText, { color: complete ? colors.green : m.fg }]}>
                    {claimed ? 'Diklaim' : `+${m.xp} XP`}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 10 }} />
        <SectionHeader title="Hadiah Mingguan" />
        <Text style={styles.resetText}>{profile.weekStamps}/7 stempel minggu ini</Text>

        <TouchableOpacity style={styles.chestCard} activeOpacity={0.9} onPress={claimChest}>
          <View style={styles.chestCircle} />
          <View style={styles.chestIcon}>
            <Feather name="gift" size={34} color={colors.white} />
          </View>
          <View style={{ flex: 1, minWidth: 0, zIndex: 1 }}>
            <Text style={styles.chestTitle}>Peti Ajaib Mingguan</Text>
            <Text style={styles.chestDesc}>
              {profile.chestClaimed
                ? 'Sudah dibuka minggu ini. Kembali lagi minggu depan!'
                : 'Kumpulkan 5 dari 7 stempel untuk membuka peti (+100 XP).'}
            </Text>
            <View style={styles.stampRow}>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} style={[styles.stamp, i < profile.weekStamps && styles.stampDone]}>
                  {i < profile.weekStamps && <Feather name="check" size={13} color={colors.ink} />}
                </View>
              ))}
            </View>
          </View>
          <View style={styles.chestArrow}>
            <Feather name="arrow-right" size={21} color={colors.ink} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.exchangeCard} activeOpacity={0.9} onPress={exchange}>
          <View style={styles.exchangeIcon}>
            <Feather name="gift" size={23} color={colors.blue} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.exchangeTitle}>Tukar XP</Text>
            <Text style={styles.exchangeDesc}>
              {profile.xpBalance.toLocaleString('id-ID')} XP siap ditukar · 50 XP = 1 Bintang Hika (punya {profile.stars})
            </Text>
          </View>
          <Feather name="arrow-right" size={20} color={colors.blue} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  streakPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, ...shadowSmall },
  streakText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  streakCard: { backgroundColor: colors.cream, borderRadius: 30, padding: 21, marginBottom: 24, borderWidth: 1, borderColor: '#FFE9A8' },
  streakTop: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 18 },
  streakTitle: { fontSize: 23, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 6 },
  streakDesc: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 19 },
  flameCircle: { width: 76, height: 76, flexShrink: 0, borderRadius: 38, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekCol: { alignItems: 'center', gap: 7 },
  weekLabel: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.muted },
  weekCircle: { width: 40, height: 40, borderRadius: 21, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#F3E3B3' },
  weekCircleDone: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  weekCircleToday: { backgroundColor: colors.orange, borderColor: colors.orange },
  weekDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E8D9AE' },
  resetText: { fontSize: 12, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.faint, marginTop: -8, marginBottom: 14 },
  missionCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: 26, padding: 16, marginBottom: 13, overflow: 'hidden', ...shadow },
  missionIcon: { width: 48, height: 48, flexShrink: 0, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  missionTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  missionDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 2 },
  xpBadge: { flexShrink: 0, paddingHorizontal: 10, paddingVertical: 8, borderRadius: radius.pill },
  xpBadgeText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  claimBtn: { flexShrink: 0, backgroundColor: colors.yellow, paddingHorizontal: 11, paddingVertical: 10, borderRadius: radius.pill, ...shadowSmall },
  claimText: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  chestCard: { flexDirection: 'row', alignItems: 'center', gap: 15, backgroundColor: colors.blue, borderRadius: 30, padding: 21, overflow: 'hidden', marginBottom: 14, ...shadow },
  chestCircle: { position: 'absolute', right: -45, top: -65, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.14)' },
  chestIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: 'rgba(255,255,255,0.20)', alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  chestTitle: { fontSize: 18, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.white, marginBottom: 4 },
  chestDesc: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: 'rgba(255,255,255,0.9)', lineHeight: 18 },
  stampRow: { flexDirection: 'row', gap: 7, marginTop: 13 },
  stamp: { width: 25, height: 25, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  stampDone: { backgroundColor: colors.yellow },
  chestArrow: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  exchangeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.lightBlue, borderRadius: 26, padding: 17 },
  exchangeIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  exchangeTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 2 },
  exchangeDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17 },
});
