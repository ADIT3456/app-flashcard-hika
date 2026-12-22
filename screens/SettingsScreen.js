// screens/SettingsScreen.js — Pengaturan nama & avatar pengguna
import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { colors, radius, shadow, shadowSmall, TAB_BAR_CLEARANCE } from '../components/theme';
import { ScreenHeader, SectionHeader, PillButton } from '../components/ui';
import UserAvatar, { AVATAR_PRESETS } from '../components/Avatar';
import { getProfileSummary, setSetting, getSetting } from '../db';
import { getJapaneseVoices, speakJapanese } from '../utils/speech';

export default function SettingsScreen({ navigation }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState('face-yellow');
  const [photoUri, setPhotoUri] = useState('');
  const [voices, setVoices] = useState([]);
  const [voiceId, setVoiceId] = useState('');
  const [speechRate, setSpeechRate] = useState('0.92');

  const load = useCallback(() => {
    getProfileSummary()
      .then((p) => {
        setName(p.name || '');
        setAvatarId(p.avatarId || 'face-yellow');
        setPhotoUri(p.avatarPhoto || '');
      })
      .catch(console.warn)
      .finally(() => setLoading(false));
    getJapaneseVoices().then(setVoices).catch(() => {});
    getSetting('voice_id', '').then((v) => setVoiceId(v || '')).catch(() => {});
    getSetting('speech_rate', '0.92').then((v) => setSpeechRate(v || '0.92')).catch(() => {});
  }, []);
  useFocusEffect(load);

  const pickPreset = async (id) => {
    setAvatarId(id);
    setPhotoUri('');
    await setSetting('avatar_id', id);
    await setSetting('avatar_photo', '');
  };

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Izin dibutuhkan', 'Izinkan akses galeri supaya kamu bisa memilih foto avatar.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const src = result.assets[0].uri;
      let uri = src;
      // Salin ke penyimpanan aplikasi supaya foto tetap ada setelah restart.
      if (FileSystem.documentDirectory) {
        const ext = (src.split('.').pop() || 'jpg').split('?')[0].slice(0, 5);
        const dest = `${FileSystem.documentDirectory}avatar-${Date.now()}.${ext}`;
        await FileSystem.copyAsync({ from: src, to: dest });
        uri = dest;
      }
      setPhotoUri(uri);
      await setSetting('avatar_photo', uri);
    } catch (e) {
      console.warn(e);
      Alert.alert('Gagal memilih foto', 'Coba lagi, atau pakai avatar bawaan di bawah.');
    }
  };

  const removePhoto = async () => {
    setPhotoUri('');
    await setSetting('avatar_photo', '');
  };

  const save = async () => {
    setSaving(true);
    try {
      await setSetting('profile_name', name.trim());
      await setSetting('avatar_id', avatarId);
      await setSetting('avatar_photo', photoUri || '');
      Alert.alert('Tersimpan', 'Nama dan avatar kamu sudah diperbarui.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.body}>
          <ScreenHeader title="Pengaturan" onBack={() => navigation.goBack()} />
          <ActivityIndicator size="large" color={colors.blue} style={{ marginTop: 40 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Pengaturan" onBack={() => navigation.goBack()} />

        {/* Pratinjau */}
        <View style={styles.previewCard}>
          <UserAvatar size={96} avatarId={avatarId} name={name} photoUri={photoUri} />
          <Text style={styles.previewName} numberOfLines={1}>{name.trim() || 'Teman Hika'}</Text>
          <Text style={styles.previewSub}>Begini tampilanmu di Beranda dan Profil</Text>
          <View style={styles.photoRow}>
            <TouchableOpacity style={styles.photoBtn} activeOpacity={0.85} onPress={pickPhoto}>
              <Feather name="image" size={17} color={colors.blue} />
              <Text style={styles.photoBtnText}>Foto dari galeri</Text>
            </TouchableOpacity>
            {!!photoUri && (
              <TouchableOpacity style={[styles.photoBtn, styles.photoBtnDanger]} activeOpacity={0.85} onPress={removePhoto}>
                <Feather name="trash-2" size={17} color={colors.rose} />
                <Text style={[styles.photoBtnText, { color: colors.rose }]}>Hapus foto</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Nama */}
        <SectionHeader title="Nama Kamu" />
        <View style={styles.card}>
          <Text style={styles.label}>Nama tampilan</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Asep"
            placeholderTextColor={colors.faint}
            maxLength={30}
            returnKeyType="done"
          />
          <Text style={styles.hint}>Dipakai untuk sapaan di Beranda dan nama di Profil. Maksimal 30 karakter.</Text>
        </View>

        {/* Avatar bawaan */}
        <SectionHeader title="Pilih Avatar" />
        <View style={styles.card}>
          <View style={styles.avatarGrid}>
            {AVATAR_PRESETS.map((a) => {
              const active = !photoUri && avatarId === a.id;
              return (
                <TouchableOpacity
                  key={a.id}
                  style={[styles.avatarCell, active && styles.avatarCellActive]}
                  activeOpacity={0.85}
                  onPress={() => pickPreset(a.id)}
                  accessibilityLabel={`Avatar ${a.label}`}
                >
                  <UserAvatar size={56} avatarId={a.id} name={name} />
                  <Text style={[styles.avatarLabel, active && styles.avatarLabelActive]} numberOfLines={1}>{a.label}</Text>
                  {active && (
                    <View style={styles.checkBadge}>
                      <Feather name="check" size={13} color={colors.ink} />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          {!!photoUri && (
            <Text style={styles.hint}>Foto galeri sedang dipakai. Ketuk salah satu avatar di atas untuk beralih dari foto.</Text>
          )}
        </View>

        {/* Teman belajar */}
        <TouchableOpacity style={styles.linkCard} activeOpacity={0.85} onPress={() => navigation.navigate('Companion')}>
          <View style={[styles.linkIcon, { backgroundColor: colors.cream }]}>
            <Feather name="heart" size={21} color={colors.amber} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.linkTitle}>Teman Belajar</Text>
            <Text style={styles.linkDesc}>Ganti maskot yang menemanimu: Hika, Mochi, Kumo, atau Tora</Text>
          </View>
          <Feather name="chevron-right" size={21} color={colors.faint} />
        </TouchableOpacity>

        {/* Suara */}
        <SectionHeader title="Suara Jepang" />
        <View style={styles.card}>
          <Text style={styles.label}>Suara karakter (offline)</Text>
          <Text style={styles.hint}>
            Semua audio kana, kosakata, dan contoh kalimat memakai suara karakter
            VOICEVOX:四国めたん yang dibundel di aplikasi, jadi tetap jalan tanpa internet.
            Suara karakter dipakai dengan kredit sesuai ketentuan VOICEVOX.
            Pilihan suara HP di bawah hanya dipakai sebagai cadangan untuk teks
            yang tidak ada di paket audio.
          </Text>
          <Text style={[styles.label, { marginTop: 18 }]}>Kecepatan bicara</Text>
          <View style={styles.rateRow}>
            {[
              { id: '0.8', label: 'Pelan' },
              { id: '0.92', label: 'Normal' },
              { id: '1.05', label: 'Cepat' },
            ].map((r) => {
              const active = speechRate === r.id;
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.rateBtn, active && styles.rateBtnActive]}
                  activeOpacity={0.85}
                  onPress={async () => { setSpeechRate(r.id); await setSetting('speech_rate', r.id); }}
                >
                  <Text style={[styles.rateText, active && styles.rateTextActive]}>{r.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { marginTop: 18 }]}>Suara di HP ini</Text>
          {voices.length === 0 ? (
            <Text style={styles.hint}>
              Belum ada suara Jepang terpasang di HP ini. Pasang data suara Jepang di pengaturan
              Text-to-Speech HP (Google TTS) supaya suara jalan offline dan tidak kaku.
            </Text>
          ) : (
            voices.slice(0, 8).map((v) => {
              const active = voiceId === v.identifier || (!voiceId && v === voices[0]);
              const isNetwork = `${v.name} ${v.identifier}`.toLowerCase().includes('network');
              return (
                <TouchableOpacity
                  key={v.identifier}
                  style={[styles.voiceRow, active && styles.voiceRowActive]}
                  activeOpacity={0.85}
                  onPress={async () => {
                    setVoiceId(v.identifier);
                    await setSetting('voice_id', v.identifier);
                    speakJapanese('こんにちは。いっしょに日本語を勉強しましょう。');
                  }}
                >
                  <Feather name="volume-2" size={18} color={active ? colors.blue : colors.muted} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.voiceName} numberOfLines={1}>{v.name}</Text>
                    <Text style={styles.voiceMeta}>
                      {isNetwork ? 'Butuh internet' : 'Offline'} · {String(v.quality)}
                    </Text>
                  </View>
                  {active && <Feather name="check-circle" size={20} color={colors.blue} />}
                </TouchableOpacity>
              );
            })
          )}
          <TouchableOpacity
            style={styles.previewVoiceBtn}
            activeOpacity={0.85}
            onPress={() => speakJapanese('ありがとうございます。今日もがんばりましょう。')}
          >
            <Feather name="play" size={17} color={colors.blue} />
            <Text style={styles.photoBtnText}>Dengar contoh suara</Text>
          </TouchableOpacity>
          <Text style={styles.hint}>
            Ketuk suara untuk memilih sekaligus mendengar contohnya. Suara bertanda Offline tetap
            jalan tanpa internet.
          </Text>
        </View>

        <PillButton
          label={saving ? 'Menyimpan…' : 'Simpan Pengaturan'}
          icon="check"
          onPress={save}
          disabled={saving}
          style={{ marginTop: 6 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: TAB_BAR_CLEARANCE },
  previewCard: {
    backgroundColor: colors.white, borderRadius: 30, padding: 22, alignItems: 'center',
    marginBottom: 24, ...shadow,
  },
  previewName: { fontSize: 23, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginTop: 14, maxWidth: '100%' },
  previewSub: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, marginTop: 3 },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 16 },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.lightBlue,
    paddingHorizontal: 16, paddingVertical: 11, borderRadius: radius.pill,
  },
  photoBtnDanger: { backgroundColor: colors.pink },
  photoBtnText: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.blue },
  card: { backgroundColor: colors.white, borderRadius: radius.card, padding: 18, marginBottom: 24, ...shadow },
  label: { fontSize: 13, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink, marginBottom: 9 },
  input: {
    backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.line, borderRadius: 18,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 16,
    fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.ink,
  },
  hint: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17, marginTop: 10 },
  avatarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  avatarCell: {
    width: '22%', flexGrow: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4,
    borderRadius: 22, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.bg,
  },
  avatarCellActive: { borderColor: colors.blue, backgroundColor: colors.lightBlue },
  avatarLabel: { fontSize: 11, fontWeight: '700', fontFamily: 'Figtree_700Bold', color: colors.muted, marginTop: 7 },
  avatarLabelActive: { color: colors.blue, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold' },
  checkBadge: {
    position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center',
  },
  linkCard: {
    flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.white,
    borderRadius: radius.card, padding: 17, marginBottom: 20, ...shadowSmall,
  },
  linkIcon: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  linkTitle: { fontSize: 15, fontWeight: '800', fontFamily: 'Figtree_800ExtraBold', color: colors.ink },
  linkDesc: { fontSize: 12, fontWeight: '600', fontFamily: 'Figtree_600SemiBold', color: colors.muted, lineHeight: 17, marginTop: 2 },
});
