// utils/speech.js
// Suara Jepang offline:
// 1) File audio VOICEVOX:四国めたん yang dibundel di assets/audio (offline penuh),
//    diputar dengan expo-audio. Indeks teks -> file ada di assets/audio/index.js
//    dan dicatat juga di tabel SQLite audio_assets.
// 2) Bila teks tidak ada di paket audio, fallback ke TTS HP (expo-speech)
//    dengan voice ja-JP terbaik yang terpasang (utamakan Enhanced + lokal/offline).
// Pilihan pengguna dari Pengaturan disimpan di SQLite (app_meta: voice_id, speech_rate).
import * as Speech from 'expo-speech';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { getSetting } from '../db';
import { AUDIO_INDEX } from '../assets/audio/index';

let cachedVoices = null;
let currentPlayer = null;
let audioModeReady = false;

const PREFERRED_NAMES = ['nanami', 'ayumi', 'kyoko', 'haruka', 'mizuki', 'otoya', 'sayaka', 'ichiro'];

export async function getJapaneseVoices() {
  if (cachedVoices) return cachedVoices;
  try {
    const all = await Speech.getAvailableVoicesAsync();
    cachedVoices = (all || [])
      .filter((v) => (v.language || '').toLowerCase().startsWith('ja'))
      .sort((a, b) => voiceScore(b) - voiceScore(a));
  } catch (e) {
    cachedVoices = [];
  }
  return cachedVoices;
}

function voiceScore(v) {
  const name = `${v.name || ''} ${v.identifier || ''}`.toLowerCase();
  let score = 0;
  if (String(v.quality).toLowerCase().includes('enhanced')) score += 40;
  // Voice lokal = jalan offline; voice jaringan butuh internet.
  if (name.includes('local')) score += 30;
  if (name.includes('network')) score -= 30;
  const idx = PREFERRED_NAMES.findIndex((n) => name.includes(n));
  if (idx >= 0) score += 20 - idx;
  if ((v.language || '').toLowerCase() === 'ja-jp') score += 5;
  return score;
}

function stopPlayer() {
  if (currentPlayer) {
    try { currentPlayer.pause(); } catch (e) {}
    try { currentPlayer.remove(); } catch (e) {}
    currentPlayer = null;
  }
}

async function playBundled(source, rate) {
  if (!audioModeReady) {
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false });
    } catch (e) {}
    audioModeReady = true;
  }
  const player = createAudioPlayer(source);
  currentPlayer = player;
  // speech_rate adalah rate TTS (0.8/0.92/1.05); petakan ke playback rate file.
  const playbackRate = Math.min(1.5, Math.max(0.5, rate / 0.92));
  try { player.setPlaybackRate(playbackRate, 'high'); } catch (e) {}
  player.addListener('playbackStatusUpdate', (status) => {
    if (status.didJustFinish && currentPlayer === player) stopPlayer();
  });
  player.play();
}

export async function speakJapanese(text, options = {}) {
  const clean = String(text || '').trim();
  if (!clean) return;
  stopSpeaking();

  const savedRate = await getSetting('speech_rate', '').catch(() => '');
  const rate = options.rate || parseFloat(savedRate) || 0.92;

  const bundled = AUDIO_INDEX[clean];
  if (bundled) {
    try {
      await playBundled(bundled, rate);
      return;
    } catch (e) {
      // Gagal putar file -> lanjut fallback TTS di bawah.
      stopPlayer();
    }
  }

  const [savedVoiceId, voices] = await Promise.all([
    getSetting('voice_id', '').catch(() => ''),
    getJapaneseVoices(),
  ]);
  const chosen = voices.find((v) => v.identifier === savedVoiceId) || voices[0];
  Speech.speak(clean, {
    language: 'ja-JP',
    voice: chosen ? chosen.identifier : undefined,
    pitch: 1.0,
    rate,
  });
}

export function stopSpeaking() {
  stopPlayer();
  Speech.stop();
}
