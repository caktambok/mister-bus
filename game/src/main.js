import { KONFIG } from './config.js';
import data from './data/blok.json';
import { buatDunia, langkahDunia, mintaKembali, bisaMasukPangkalan, bisaIsiPom, derek } from './logic/dunia.js';
import { sisaSetoran, sifatBus, hargaBensin, tawaranBensin, isiBensin } from './logic/usaha.js';
import { bilang } from './logic/kernet.js';
import { muatSimpanan, tulisSimpanan, hapusSimpanan, awasiTabLain } from './simpanan.js';
import { buatPangkalan } from './ui/pangkalan.js';
import { campur } from './logic/acak.js';
import { buatAdegan } from './render/adegan.js';
import { lompatWaktu, gantiCuaca, namaCuaca } from './logic/alam.js';
import { buatKontrol } from './input/kontrol.js';
import { buatSuara } from './suara/suara.js';
import { buatPapanKerja } from './ui/papanKerja.js';

const el = (id) => document.getElementById(id);
const DT = KONFIG.langkah;
const URUTAN = ['tinggi', 'sedang', 'rendah'];

const simpanan = muatSimpanan();
const dunia = buatDunia(data, KONFIG, undefined, simpanan);
let adegan, suara = null;
const papanKerja = buatPapanKerja(dunia);
let layar = 'muat'; // 'muat' | 'siap' | 'main' | 'jeda' | 'pangkalan'
let pernahMain = false; // sebelum itu tidak ada yang perlu disimpan
let sentuh = matchMedia('(pointer: coarse)').matches;

function pindahKe(nama) {
  layar = nama;
  if (nama === 'main') pernahMain = true;
  else {
    papanKerja.tutupPeta();
    suara?.klakson(false);
  }
  kontrol.lihat = nama === 'pangkalan';
  kontrol.aktifkan(nama === 'main');
  el('hud').hidden = nama !== 'main';
  el('fps').hidden = nama === 'pangkalan';
  el('tirai').hidden = nama === 'main' || nama === 'pangkalan';
  aturSentuh();
  if (nama === 'main' || nama === 'pangkalan') {
    if (!suara) {
      suara = buatSuara();
      suara.aturKlakson(dunia.usaha.gaya.klakson);
    }
    suara.garasi(nama === 'pangkalan');
    suara.hidupkan();
  } else suara?.jeda();
}
function aturSentuh() {
  el('sentuh').hidden = !sentuh || layar !== 'main';
  document.body.classList.toggle('ada-sentuh', sentuh);
}
addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || sentuh) return;
  sentuh = true;
  aturSentuh();
}, true);

function kartu(judul, isi, tombol) {
  el('judul').textContent = judul;
  el('isi').innerHTML = isi;
  el('tombol').textContent = tombol;
  el('tombol').hidden = false;
  el('tombol').focus({ preventScroll: true });
}
const isiKontrol = () => (sentuh
  ? '<p>Tombol kiri dan kanan untuk setir, GAS dan REM di sisi lain. REM memundurkan bus setelah berhenti. Geser layar untuk menoleh.</p>'
  : `<dl>
      <dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></dt><dd>atau panah. Rem jadi mundur setelah berhenti</dd>
      <dt><kbd>Spasi</kbd></dt><dd>rem tangan</dd>
      <dt><kbd>C</kbd></dt><dd>ganti kamera: belakang, atas, kursi supir</dd>
      <dt><kbd>T</kbd></dt><dd>majukan jam</dd>
      <dt><kbd>N</kbd></dt><dd>ganti cuaca</dd>
      <dt><kbd>H</kbd><kbd>L</kbd><kbd>M</kbd></dt><dd>klakson, lampu, bisu</dd>
      <dt><kbd>Q</kbd></dt><dd>peta besar</dd>
      <dt><kbd>G</kbd></dt><dd>ganti mutu gambar</dd>
      <dt><kbd>R</kbd></dt><dd>kembali ke jalan kalau tersangkut</dd>
    </dl>`);

function jeda() {
  if (layar !== 'main') return;
  pindahKe('jeda');
  tulisSimpanan(dunia);
  kartu('Berteduh sebentar', `${isiKontrol()}<button type="button" id="ulangi">Mulai dari awal</button>`, 'Jalan lagi');
  // Dua kali tekan supaya tidak terhapus tanpa sengaja
  el('ulangi').addEventListener('click', () => {
    if (el('ulangi').dataset.yakin) {
      hapus = true;
      hapusSimpanan();
      location.reload();
    } else {
      el('ulangi').dataset.yakin = '1';
      el('ulangi').textContent = 'Yakin? Uang, utang, dan bus kembali ke awal. Tekan sekali lagi.';
    }
  });
}

// ---- Pangkalan
let hapus = false, jedaCoba = 0;
const pangkalan = buatPangkalan(dunia, {
  suara: () => suara,
  berubah() {
    dunia.bus.sifat = sifatBus(dunia.usaha);
    adegan.aturBus();
    suara?.aturKlakson(dunia.usaha.gaya.klakson);
    tulisSimpanan(dunia);
  },
  cobaKlakson() {
    suara?.aturKlakson(dunia.usaha.gaya.klakson);
    clearTimeout(jedaCoba);
    suara?.klakson(false);
    suara?.klakson(true);
    jedaCoba = setTimeout(() => suara?.klakson(false), 700);
  },
});
function masukPangkalan() {
  Object.assign(dunia.bus, { u: 0, w: 0, r: 0 });
  pindahKe('pangkalan');
  adegan.masukGarasi(true);
  pangkalan.buka();
  adegan.aturPanel(...pangkalan.ukuran());
  tulisSimpanan(dunia);
}
function keluarPangkalan() {
  pangkalan.tutup();
  adegan.masukGarasi(false);
  dunia.kejadian.length = 0;
  salin();
  pindahKe('main');
}
el('pKeluar').addEventListener('click', keluarPangkalan);
addEventListener('resize', () => { if (layar === 'pangkalan') adegan.aturPanel(...pangkalan.ukuran()); });

// Ajakan di tengah layar: masuk pangkalan, atau derek bila bensin habis
let ajakan = null, kunciAjakan = null;
function perbaruiAjakan() {
  const u = dunia.usaha;
  const mau = bisaMasukPangkalan(dunia) ? 'masuk' : bisaIsiPom(dunia) ? 'pom' : u.bensin <= 0 ? 'derek' : null;
  const kunci = mau === 'pom' ? `pom${u.uang}${hargaBensin(u, KONFIG)}` : mau;
  if (kunci === kunciAjakan) return;
  kunciAjakan = kunci;
  ajakan = mau;
  el('ajak').hidden = !mau;
  if (!mau) return;
  const t = sentuh ? '' : ' <kbd>E</kbd>';
  const b = tawaranBensin(u, KONFIG);
  if (mau === 'pom') el('ajak').innerHTML = !b.jumlah ? 'Uang belum cukup untuk bensin' : `${b.bon ? 'Bon bensin (masuk utang)' : 'Isi bensin'}, Rp ${b.jumlah.toLocaleString('id-ID')}${t}`;
  else el('ajak').innerHTML = mau === 'masuk' ? `Masuk pangkalan${t}` : `Panggil derek, Rp ${KONFIG.usaha.derek.toLocaleString('id-ID')}${t}`;
}
function terimaAjakan() {
  if (layar !== 'main') return;
  if (ajakan === 'pom' && bisaIsiPom(dunia)) {
    if (isiBensin(dunia.usaha, KONFIG)) suara?.kasir();
    else suara?.tolak();
    dunia.bus.sifat = sifatBus(dunia.usaha);
    tulisSimpanan(dunia);
    return;
  }
  if (ajakan === 'derek' && dunia.usaha.bensin <= 0 && !bisaMasukPangkalan(dunia)) derek(dunia);
  else if (!bisaMasukPangkalan(dunia)) return;
  masukPangkalan();
}
el('ajak').addEventListener('click', () => { el('ajak').blur(); terimaAjakan(); });

function tekan(aksi) {
  if (aksi === 'jeda' && layar === 'pangkalan') return keluarPangkalan();
  if (aksi === 'ajakan') return terimaAjakan();
  if (pindahTab) return;
  if (aksi === 'jeda') return layar === 'main' ? jeda() : layar === 'jeda' ? pindahKe('main') : undefined;
  if (layar !== 'main') return;
  if (aksi === 'peta') papanKerja.gantiPeta();
  else if (aksi === 'kamera') adegan.gantiKamera();
  else if (aksi === 'waktu') {
    // Tidak bisa kabur dari setoran dengan memajukan jam
    if (!lompatWaktu(dunia.alam, () => sisaSetoran(dunia.usaha) === 0)) bilang(dunia, 'nantiHari', 3, 2);
  }
  else if (aksi === 'cuaca') {
    gantiCuaca(dunia.alam, KONFIG);
    dunia.alam.hujan = dunia.alam.hujanMau;
  } else if (aksi === 'mutu') {
    mutuManual = true;
    adegan.aturMutu(URUTAN[(URUTAN.indexOf(adegan.ambilMutu()) + 1) % 3]);
  } else if (aksi === 'lampu') adegan.gantiLampu();
  else if (aksi === 'bisu') suara.bisukan();
  else if (aksi === 'kembali') { if (mintaKembali(dunia)) salin(); }
}

const kontrol = buatKontrol(el('sentuh'), el('kanvas'), {
  tekan,
  toleh: (dx, dy) => (dx === null ? adegan.luruskan() : adegan.tolehkan(dx, dy)),
});
let pindahTab = false;
el('tombol').addEventListener('click', () => {
  if (pindahTab) return location.reload();
  el('tombol').blur();
  pindahKe('main');
});
for (const t of document.querySelectorAll('[data-tekan]')) {
  t.addEventListener('click', () => { t.blur(); if (Date.now() - (t.sudah ?? 0) > 500) tekan(t.dataset.tekan); });
  // Ketukan jari kedua saat GAS ditahan umumnya tidak menghasilkan click
  t.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { t.sudah = Date.now(); tekan(t.dataset.tekan); } });
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  jeda();
  if (pernahMain && !hapus) tulisSimpanan(dunia);
});
addEventListener('pagehide', () => { if (pernahMain && !hapus) tulisSimpanan(dunia); });
awasiTabLain(() => {
  hapus = true;
  if (layar === 'pangkalan') { pangkalan.tutup(); adegan.masukGarasi(false); }
  pindahKe('jeda');
  kartu('Dibuka di tab lain', '<p>Permainan ini sedang berjalan di tab lain, jadi yang di sini dihentikan supaya simpanannya tidak tertimpa.</p>', 'Muat ulang di sini');
  pindahTab = true;
});
addEventListener('blur', jeda);

// ---- Loop: logika berlangkah tetap, gambar dihaluskan di antaranya
const HALUS = ['x', 'z', 'arah', 'naik', 'anguk', 'miring', 'setir'];
const lama = {}, gerak = {};
let sisa = 0;
function salin() { for (const n of HALUS) lama[n] = dunia.bus[n]; }
salin();

let sisaSimpan = 5;
let tempatLama = null, sisaTempat = 0, cekTempat = 0;
function papanNama(dt) {
  if ((cekTempat -= dt) <= 0) {
    cekTempat = 0.4;
    const j = dunia.blok.jalanTerdekat(dunia.bus.x, dunia.bus.z).jalan.nama;
    if (j !== tempatLama) {
      tempatLama = j;
      sisaTempat = 3.5;
      el('tempat').textContent = j;
    }
  }
  sisaTempat -= dt;
  el('tempat').classList.toggle('tampil', sisaTempat > 0);
}

const fps = { bingkai: 0, waktu: 0, terlama: 0, rata: 0, berat: -3 };
let mutuManual = false;
function catatFps(dt) {
  fps.bingkai++;
  fps.waktu += dt;
  fps.terlama = Math.max(fps.terlama, dt);
  if (fps.waktu < 1) return;
  fps.rata = fps.bingkai / fps.waktu;
  el('fps').textContent = `${Math.round(fps.rata)} FPS, terlama ${Math.round(fps.terlama * 1000)} ms, mutu ${adegan.ambilMutu()}`;
  // Turunkan mutu kalau 4 detik berturut-turut berat. Di bawah 5 FPS berarti halaman dibatasi sistem, bukan berat.
  // Selang yang rata di sekitar 30 FPS berarti dibatasi browser (hemat daya), bukan berat.
  const dibatasi = fps.rata > 27 && fps.rata < 33 && fps.terlama < 0.045;
  const berat = layar === 'main' && !mutuManual && !dibatasi && fps.rata < 38 && fps.rata > 5;
  fps.berat = berat ? fps.berat + 1 : Math.min(0, fps.berat + 1);
  if (fps.berat >= 4) {
    const i = URUTAN.indexOf(adegan.ambilMutu());
    if (i < URUTAN.length - 1) adegan.aturMutu(URUTAN[i + 1]);
    fps.berat = -2;
  }
  fps.bingkai = fps.waktu = fps.terlama = 0;
}

let terakhir = performance.now();
function bingkai(kini) {
  requestAnimationFrame(bingkai);
  const dt = Math.max(0, (kini - terakhir) / 1000);
  terakhir = kini;
  catatFps(dt);
  majuBingkai(Math.min(dt, 0.1));
}

const tulis = (id, t) => { const e = el(id); if (e.textContent !== t) e.textContent = t; };
function majuBingkai(dt) {
  if (layar === 'main') {
    sisa += dt;
    while (sisa >= DT) {
      salin();
      langkahDunia(dunia, kontrol.input, DT);
      sisa -= DT;
    }
    for (const e of dunia.kejadian.splice(0)) {
      if (e.jenis === 'pindah') salin();
      suara.kejadian(e, e.x === undefined ? 0 : Math.hypot(e.x - dunia.bus.x, e.z - dunia.bus.z));
      papanKerja.kejadian(e);
    }
    papanNama(dt);
    papanKerja.perbarui(dt, adegan);
    perbaruiAjakan();
    if ((sisaSimpan -= dt) <= 0) {
      sisaSimpan = 5;
      tulisSimpanan(dunia);
      adegan.aturBus(); // karat mengikuti keadaan bodi
    }
    const { bus } = dunia;
    tulis('angkaLaju', String(Math.round(Math.abs(bus.u) * 3.6)));
    tulis('gigi', bus.mundur ? 'R' : String(bus.gigi));
    const k = dunia.kereta;
    let dekat = 0;
    if (k.tunggu <= 0) {
      const L = dunia.panjangRel, s = Math.max(0, Math.min(L, k.arah > 0 ? k.s - 50 : L - k.s + 50));
      const p = dunia.blok.diJalan({ titik: data.rel[0] }, s);
      dekat = Math.max(0, 1 - Math.hypot(p.x - bus.x, p.z - bus.z) / 150) ** 1.6;
    }
    suara.klakson(kontrol.input.klakson);
    for (const l of dunia.perlintasan) if (l.menutup) suara.lonceng(Math.hypot(l.x - bus.x, l.z - bus.z));
    // Kendaraan lain yang paling terdengar
    const lain = { kuat: 0, motor: 0, laju: 0 };
    for (const v of dunia.lalulintas.semua) {
      const n = Math.max(0, 1 - Math.hypot(v.x - bus.x, v.z - bus.z) / 34) ** 2 * Math.min(1, 0.25 + v.v / 7);
      if (v.jenis === 'motor') lain.motor = Math.max(lain.motor, n);
      if (n > lain.kuat) { lain.kuat = n; lain.laju = v.v; }
    }
    suara.perbarui(bus, adegan.kini.jenis === 'kabin', dekat, dunia.alam.hujan, lain);
    const jam = dunia.alam.jam;
    tulis('namaWaktu', `${String(Math.floor(jam)).padStart(2, '0')}.${String(Math.floor((jam % 1) * 60)).padStart(2, '0')}`);
    tulis('namaCuaca', namaCuaca(dunia.alam.hujan));
  }
  const t = layar === 'main' ? sisa / DT : 1;
  for (const n of HALUS) gerak[n] = campur(lama[n], dunia.bus[n], t);
  adegan.gambar(gerak, layar === 'jeda' ? 0 : dt, (1 - t) * DT);
}

try {
  adegan = await buatAdegan(el('kanvas'), dunia, sentuh ? 'rendah' : 'tinggi', (n) => { el('muat').style.width = `${n * 100}%`; });
} catch (galat) {
  el('judul').textContent = 'Tampilan 3D tidak bisa dibuka';
  el('isi').innerHTML = '<p>Pastikan akselerasi grafis di browser menyala dan koneksi tidak terputus, lalu muat ulang halaman.</p>';
  throw galat;
}
pindahKe('siap');
const lanjutan = simpanan && (dunia.usaha.uang || dunia.usaha.utang || dunia.usaha.hari > 1);
const rupiah = (n) => `Rp ${n.toLocaleString('id-ID')}`;
if (lanjutan) kartu(`Hari ke-${dunia.usaha.hari}`, `<p>Uang di tangan ${rupiah(dunia.usaha.uang)}. ${sisaSetoran(dunia.usaha) ? `Setoran kurang ${rupiah(sisaSetoran(dunia.usaha))}.` : 'Setoran hari ini lunas.'}${dunia.usaha.utang ? ` Utang ${rupiah(dunia.usaha.utang)}.` : ''}</p>${isiKontrol()}`, 'Lanjut narik');
else kartu('Sore, hujan, dan bus tua', `<p>Berhenti di dekat orang yang melambai, lalu turunkan mereka saat minta "Kiri, Bang!". Mau cepat penuh? Ngetem di Pasar atau Stasiun, tetapi jangan kelamaan. Awas Si Merah, bus saingan yang merebut penumpangmu.</p><p>Setor ke juragan dan isi bensin di Pangkalan, titik hijau di peta.</p>${isiKontrol()}`, 'Nyalakan mesin');
requestAnimationFrame(bingkai);

// Hanya di versi pengembangan: pintu masuk untuk skrip uji di pane preview
if (import.meta.env.DEV) window.__uji = { dunia, adegan, input: kontrol.input, fps, majuBingkai, ambilLayar: () => layar, salin, masukPangkalan, keluarPangkalan };
