// screens/ProfileScreen.js — preview 06-profil
import React, { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import Mascot from '../components/Mascot';
import { ScreenHeader, SectionHeader } from '../components/ui';
import UserAvatar from '../components/Avatar';
import { getCompanion } from '../components/companions';
import { getProfileSummary, getProgressSummary, setSetting, localDateKey } from '../db';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function heatColor(activity) {
  if (!activity) return '#E4EEFD';
  const n = activity.answers || activity.sessions || 0;
  if (n >= 30) return colors.blue;
  if (n >= 15) return '#6FA0F7';
  if (n >= 5) return '#A9C6FA';
  return '#CFE0FC';
}

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [kana, setKana] = useState({ mastered: 0, total: 92 });
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  const load = useCallback(() => {
    getProfileSummary().then((p) => { setProfile(p); setNameDraft(p.name || ''); }).catch(console.warn);
    getProgressSummary('kana', 92).then(setKana).catch(console.warn);
  }, []);
  useFocusEffect(load);

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.body}><ScreenHeader title="Profil" onBack={() => navigation.goBack()} /></View>
      </SafeAreaView>
    );
  }

  const companion = getCompanion(profile.companionId);
  const displayName = profile.name || 'Teman Hika';
  const handle = '@' + displayName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  const joined = profile.joinedAt ? new Date(profile.joinedAt) : new Date();
  const accuracy = profile.totalAnswers > 0 ? Math.round((profile.totalCorrect / profile.totalAnswers) * 100) : 0;

  const last60 = Array.from({ length: 60 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (59 - i));
    const key = localDateKey(d);
    return { key, activity: profile.activityByDate[key] };
  });
  const activeLast60 = last60.filter((d) => d.activity).length;

  const badges = [
    { icon: 'droplet', bg: colors.cream, fg: colors.orange, title: 'Api Semangat', desc: `${Math.min(profile.longestStreak, 7)} dari 7 hari beruntun`, done: profile.longestStreak >= 7 },
    { icon: 'layers', bg: colors.lightBlue, fg: colors.blue, title: 'Kolektor Kana', desc: `${kana.mastered} dari 46 kana mahir`, done: kana.mastered >= 35 },
    { icon: 'target', bg: colors.pink, fg: colors.rose, title: 'Suara Jernih', desc: profile.sessions > 0 ? `Akurasi sesi ${accuracy}%` : 'Selesaikan sesi pertamamu', done: accuracy >= 90 && profile.sessions >= 5 },
    { icon: 'map', bg: colors.cream, fg: '#C98A00', title: 'Penjelajah Jalur', desc: `${profile.lessonsCompleted || 0} dari 32 pelajaran selesai`, done: (profile.lessonsCompleted || 0) >= 8 },
  ];

  const saveName = async () => {
    await setSetting('profile_name', nameDraft.trim());
    setEditing(false);
    load();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="Profil"
          onBack={() => navigation.goBack()}
          right={(
            <TouchableOpacity style={styles.iconBtn} activeOpacity={0.85} onPress={() => navigation.navigate('Settings')} accessibilityLabel="Pengaturan nama dan avatar">
              <Feather name="sliders" size={20} color={colors.ink} />
            </TouchableOpacity>
          )}
        />

        {/* Kartu biru + maskot teman terpilih */}
        <View style={[styles.hero, { backgroundColor: companion.cardBg }]}>
          <View style={styles.heroCircle} />
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>
              {profile.streak > 0 ? `Hari ke-${profile.streak} beruntun!` : 'Mulai streak hari ini!'}
            </Text>
            <Feather name="star" size={15} color={colors.amber} />
          </View>
          <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Companion')}>
            <Mascot size={132} variant={companion.id} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.avatarWrap} activeOpacity={0.9} onPress={() => navigation.navigate('Settings')} accessibilityLabel="Atur nama dan avatar">
          <UserAvatar size={92} avatarId={profile.avatarId} name={profile.name} photoUri={profile.avatarPhoto} />
          <View style={styles.onlineDot} />
          <View style={styles.avatarEditBadge}>
            <Feather name="camera" size={14} color={colors.ink} />
          </View>
        </TouchableOpacity>

        {editing ? (
          <View style={styles.editRow}>
            <TextInput
              style={styles.nameInput}
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="Nama kamu"
              placeholderTextColor={colors.faint}
              maxLength={30}
              autoFocus
            />
            <TouchableOpacity style={styles.saveBtn} onPress={saveName} activeOpacity={0.85}>
              <Feather name="check" size={19} color={colors.ink} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.nameRow} onPress={() => setEditing(true)} activeOpacity={0.8}>
            <Text style={styles.name}>{displayName}</Text>
            <Feather name="edit-2" size={16} color={colors.faint} />
          </TouchableOpacity>
        )}
        <Text style={styles.handle}>{handle} · Bergabung {MONTHS[joined.getMonth()]} {joined.getFullYear()} · Teman: {companion.name}</Text>

        {/* Statistik asli */}
        <View style={styles.statsCard}>
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{profile.streak}</Text>
            <Text style={styles.statLabel}>Hari beruntun</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{profile.sessions}</Text>
            <Text style={styles.statLabel}>Sesi selesai</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNum}>{profile.totalXp.toLocaleString('id-ID')}</Text>
            <Text style={styles.statLabel}>Total XP</Text>
          </View>
        </View>

        {/* Aktivitas belajar 60 hari */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Aktivitas Belajar</Text>
          <Text style={styles.cardSub}>60 hari terakhir · {activeLast60} hari aktif</Text>
          <View style={styles.heatGrid}>
            {last60.map((d) => (
              <View key={d.key} style={[styles.heatCell, { backgroundColor: heatColor(d.activity) }]} />
            ))}
          </View>
          <View style={styles.heatLegend}>
            <Text style={styles.legendText}>Sedikit</Text>
            {['#E4EEFD', '#CFE0FC', '#A9C6FA', '#6FA0F7', colors.blue].map((c) => (
              <View key={c} style={[styles.legendCell, { backgroundColor: c }]} />
            ))}
            <Text style={styles.legendText}>Banyak</Text>
            <View style={{ flex: 1 }} />
            <Text style={styles.legendBlue}>Terpanjang: {profile.longestStreak} hari</Text>
          </View>
        </View>

        <SectionHeader title="Lencana" actionLabel="Misi" onAction={() => navigation.navigate('Missions')} />
        <View style={styles.badgeRow}>
          {badges.map((b) => (
            <View key={b.title} style={[styles.badgeCard, !b.done && styles.badgeLocked]}>
              <View style={[styles.badgeIcon, { backgroundColor: b.bg }]}>
                <Feather name={b.icon} size={24} color={b.fg} />
              </View>
              <Text style={styles.badgeTitle}>{b.title}</Text>
              <Text style={styles.badgeDesc}>{b.desc}</Text>
              <Text style={[styles.badgeStatus, { color: b.done ? colors.green : colors.faint }]}>
                {b.done ? 'Terbuka' : 'Belum terbuka'}
              </Text>
            </View>
          ))}
        </View>

        <TouchableOpacity style={styles.cta} activeOpacity={0.85} onPress={() => navigation.navigate('Missions')}>
          <Text style={styles.ctaText}>Lihat Misi & Hadiah</Text>
          <Feather name="arrow-right" size={20} color={colors.ink} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  iconBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadowSmall },
  hero: { borderRadius: 32, padding: 20, minHeight: 168, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden', ...shadow },
  heroCircle: { position: 'absolute', left: -46, bottom: -70, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.14)' },
  bubble: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.white, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 13, maxWidth: '58%', ...shadowSmall },
  bubbleText: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  avatarWrap: { alignSelf: 'center', marginTop: -46, borderWidth: 5, borderColor: colors.bg, borderRadius: 56 },
  onlineDot: { position: 'absolute', right: 2, bottom: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: '#22C55E', borderWidth: 4, borderColor: colors.white },
  avatarEditBadge: { position: 'absolute', left: 0, bottom: 0, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 10 },
  name: { fontSize: 26, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center' },
  handle: { fontSize: 13, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', marginTop: 4, marginBottom: 20 },
  editRow: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 12, paddingHorizontal: 24 },
  nameInput: { flex: 1, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 13, fontSize: 16, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink, ...shadowSmall },
  saveBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  statsCard: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.card, paddingVertical: 20, marginBottom: 16, ...shadow },
  statCol: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: colors.line },
  statNum: { fontSize: 22, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  statLabel: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 3 },
  card: { backgroundColor: colors.white, borderRadius: radius.card, padding: 20, marginBottom: 24, ...shadow },
  cardTitle: { fontSize: 17, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  cardSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 3, marginBottom: 16 },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heatCell: { width: '7%', aspectRatio: 1, borderRadius: 5, flexGrow: 1 },
  heatLegend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 14 },
  legendText: { fontSize: 11, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted },
  legendCell: { width: 13, height: 13, borderRadius: 4 },
  legendBlue: { fontSize: 12, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  badgeCard: { width: '47%', flexGrow: 1, backgroundColor: colors.white, borderRadius: 26, padding: 15, alignItems: 'center', ...shadowSmall },
  badgeLocked: { opacity: 0.72 },
  badgeIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  badgeTitle: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, textAlign: 'center' },
  badgeDesc: { fontSize: 11, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, textAlign: 'center', marginTop: 3, lineHeight: 15 },
  badgeStatus: { fontSize: 11, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', marginTop: 7 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: colors.yellow, borderRadius: radius.pill, paddingVertical: 17, ...shadowSmall },
  ctaText: { fontSize: 16, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
});
