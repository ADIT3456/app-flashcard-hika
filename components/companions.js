// components/companions.js
// Empat teman belajar (preview 07 + sistem desain 09).
export const COMPANIONS = [
  {
    id: 'hika',
    name: 'Hika',
    trait: 'Api',
    title: 'Si Api Semangat',
    desc: 'Suka membakar semangatmu. Memberi combo bonus saat jawabanmu benar beruntun.',
    chips: [
      { icon: 'zap', label: 'Combo +20%' },
      { icon: 'clock', label: 'Sesi 5 mnt' },
    ],
    fit: 'Kamu paling cepat naik level lewat sesi singkat dan combo beruntun.',
    cardBg: '#2563EB',
    cardBgSoft: '#4A86F5',
    accent: '#FFC83D',
    palette: { face: '#FFC83D', ear: '#FF9F2E', earInner: '#FFE3D6', belly: '#FFF3D6', cheek: '#FF9E7A', foot: '#FF9F2E' },
  },
  {
    id: 'mochi',
    name: 'Mochi',
    trait: 'Tenang',
    title: 'Si Tenang Konsisten',
    desc: 'Belajar pelan tapi pasti. Mengingatkanmu mengulang sedikit demi sedikit setiap hari.',
    chips: [
      { icon: 'repeat', label: 'Ulang santai' },
      { icon: 'moon', label: 'Tanpa buru-buru' },
    ],
    fit: 'Cocok kalau kamu suka ritme tenang dan pengulangan yang teratur.',
    cardBg: '#7C5CD6',
    cardBgSoft: '#9B82E8',
    accent: '#E4DBFF',
    palette: { face: '#B9A7F2', ear: '#8B76E8', earInner: '#EFE9FF', belly: '#F1ECFF', cheek: '#FFB3D1', foot: '#8B76E8' },
  },
  {
    id: 'kumo',
    name: 'Kumo',
    trait: 'Awan',
    title: 'Si Awan Lembut',
    desc: 'Ringan dan sabar. Membantumu menghafal kosakata lewat contoh yang dekat dengan keseharian.',
    chips: [
      { icon: 'book-open', label: 'Kotoba harian' },
      { icon: 'headphones', label: 'Dengar & tiru' },
    ],
    fit: 'Cocok kalau fokusmu kosakata dan mendengar pelafalan yang benar.',
    cardBg: '#12936B',
    cardBgSoft: '#2FBF8F',
    accent: '#DDF7E9',
    palette: { face: '#5ED6A5', ear: '#2FBF8F', earInner: '#E2FFF1', belly: '#EFFFF6', cheek: '#FFB3A7', foot: '#2FBF8F' },
  },
  {
    id: 'tora',
    name: 'Tora',
    trait: 'Berani',
    title: 'Si Berani Tantangan',
    desc: 'Suka tantangan dan simulasi ujian. Mendorongmu berani mencoba soal JLPT yang lebih sulit.',
    chips: [
      { icon: 'target', label: 'Simulasi JLPT' },
      { icon: 'award', label: 'Target skor' },
    ],
    fit: 'Cocok kalau kamu sedang mengejar target JLPT dan suka diuji.',
    cardBg: '#D6336C',
    cardBgSoft: '#F06595',
    accent: '#FFE3EE',
    palette: { face: '#FF9EBB', ear: '#F06595', earInner: '#FFF0F5', belly: '#FFF5F8', cheek: '#FF7A9E', foot: '#F06595' },
  },
];

export function getCompanion(id) {
  return COMPANIONS.find((c) => c.id === id) || COMPANIONS[0];
}
