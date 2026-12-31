import { KONFIG } from './config.js';
import { buatHari, langkahHari } from './logic/hari.js';
import { campur } from './logic/acak.js';
import { buatAdegan } from './render/adegan.js';
import { buatKontrol } from './input/kontrol.js';
import { buatLayar, isiAwal, isiHasil } from './ui/layar.js';
import { muatSimpanan, tulisSimpanan, terapkanHasil } from './simpanan.js';

const el = (id) => document.getElementById(id);
const DT = KONFIG.langkah;
const MAKS_BINGKAI = 0.1; // bingkai yang lebih lama dari ini dianggap tersendat
const JEDA_HASIL = 1.1; // detik antara hari selesai dan kartu hasil

let simpanan = muatSimpanan();
let hari = buatHari(simpanan.hari);
let layarKini = 'siap'; // 'siap' | 'main' | 'jeda' | 'usai' | 'hasil'
let sisaJedaHasil = 0;
let sisaLangkah = 0;
const sebelum = { s: 0, d: 0, psi: 0 };
const gerak = { s: 0, d: 0, psi: 0 };

const layar = buatLayar();
const kontrol = buatKontrol(el('sentuh'));
let adegan;
try {
  adegan = buatAdegan(el('kanvas'), hari.rute, KONFIG);
} catch (galat) {
  el('kartuJudul').textContent = 'Tampilan 3D tidak bisa dibuka';
  el('kartuIsi').innerHTML = '<p>Browser ini tidak bisa memakai WebGL 2. Nyalakan akselerasi grafis di pengaturan browser, atau coba browser lain.</p>';
  throw galat;
}

let sentuh = matchMedia('(pointer: coarse)').matches;
function aturSentuh() {
  el('sentuh').hidden = !sentuh || layarKini !== 'main';
  document.body.classList.toggle('ada-sentuh', sentuh);
}
addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || sentuh) return;
  sentuh = true;
  aturSentuh();
}, true);

function salinGerak() {
  const { s, d, psi } = hari.bus;
  Object.assign(sebelum, { s, d, psi });
}

function pindahKe(nama) {
  layarKini = nama;
  kontrol.aktifkan(nama === 'main');
  layar.tampilkanHud(nama !== 'siap');
  aturSentuh();
}

function siapkanHari() {
  hari = buatHari(simpanan.hari);
  sisaLangkah = 0;
  salinGerak();
  layar.siapkan(hari);
  adegan.mulaiUlang();
  pindahKe('siap');
  layar.kartu({
    judul: `Hari ${hari.nomor}`,
    isi: isiAwal(hari, simpanan.tabungan, sentuh),
    tombol: 'Berangkat',
    aksi: mulai,
  });
}

function mulai() {
  layar.tutupKartu();
  pindahKe('main');
}

function jeda() {
  if (layarKini !== 'main') return;
  pindahKe('jeda');
  layar.kartu({ judul: 'Istirahat dulu', isi: '<p>Waktu berhenti selama jeda.</p>', tombol: 'Lanjutkan', aksi: mulai });
}

function tampilkanHasil() {
  pindahKe('hasil');
  const { hasil } = hari;
  layar.kartu({
    judul: hasil.menang ? 'Setoran tercapai!' : 'Setoran belum tercapai',
    isi: isiHasil(hasil, simpanan.tabungan),
    tombol: hasil.menang ? `Lanjut ke hari ${simpanan.hari}` : 'Ulangi hari ini',
    aksi: siapkanHari,
    tahan: 0.5,
  });
}

el('tombolJeda').addEventListener('click', jeda);
// Ketukan jari kedua saat GAS ditahan umumnya tidak menghasilkan click
el('tombolJeda').addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') jeda(); });
addEventListener('blur', jeda);
document.addEventListener('visibilitychange', () => { if (document.hidden) jeda(); });
addEventListener('keydown', (e) => {
  if (e.repeat || (e.code !== 'Escape' && e.code !== 'KeyP')) return;
  if (layarKini === 'main') jeda();
  else if (layarKini === 'jeda') mulai();
});

function majukan(dt) {
  sisaLangkah += dt;
  while (sisaLangkah >= DT) {
    salinGerak();
    langkahHari(hari, kontrol.input, DT);
    sisaLangkah -= DT;
  }
  for (const e of hari.kejadian.splice(0)) {
    adegan.kejadian(e, hari);
    layar.kejadian(e, hari);
    if (e.jenis === 'selesai') {
      // Disimpan saat itu juga, supaya menutup halaman tidak menghapus hasil
      simpanan = terapkanHasil(simpanan, hari.hasil);
      tulisSimpanan(simpanan);
      sisaJedaHasil = JEDA_HASIL;
      pindahKe('usai');
    }
  }
}

// FPS: rata-rata dan bingkai terlama per setengah detik
const fps = { bingkai: 0, waktu: 0, terlama: 0, rata: 0 };
function catatFps(dt) {
  fps.bingkai++;
  fps.waktu += dt;
  fps.terlama = Math.max(fps.terlama, dt);
  if (fps.waktu < 0.5) return;
  fps.rata = fps.bingkai / fps.waktu;
  el('fps').textContent = `${Math.round(fps.rata)} FPS, terlama ${Math.round(fps.terlama * 1000)} ms`;
  fps.bingkai = fps.waktu = fps.terlama = 0;
}

let terakhir = performance.now();
function bingkai(kini) {
  requestAnimationFrame(bingkai);
  const mentah = Math.max(0, (kini - terakhir) / 1000);
  terakhir = kini;
  catatFps(mentah);
  majuBingkai(Math.min(mentah, MAKS_BINGKAI));
}

function majuBingkai(dt) {
  if (layarKini === 'main') majukan(dt);
  else if (layarKini === 'usai' && (sisaJedaHasil -= dt) <= 0) tampilkanHasil();

  const t = layarKini === 'main' ? sisaLangkah / DT : 1;
  gerak.s = campur(sebelum.s, hari.bus.s, t);
  gerak.d = campur(sebelum.d, hari.bus.d, t);
  gerak.psi = campur(sebelum.psi, hari.bus.psi, t);
  const dtGambar = layarKini === 'jeda' ? 0 : dt;
  adegan.gambar(hari, gerak, dtGambar);
  layar.perbarui(hari, dtGambar);
}

siapkanHari();
requestAnimationFrame(bingkai);

// Hanya di versi pengembangan: pintu masuk untuk skrip uji di pane preview
if (import.meta.env.DEV) {
  window.__uji = { ambilHari: () => hari, ambilLayar: () => layarKini, input: kontrol.input, fps, info: adegan.info, majuBingkai };
}
