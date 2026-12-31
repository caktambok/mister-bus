// Papan informasi di atas dunia 3D, pesan singkat, dan kartu awal/jeda/hasil.
const el = (id) => document.getElementById(id);
const angka = new Intl.NumberFormat('id-ID');
export const rupiah = (n) => `Rp ${angka.format(Math.round(n))}`;
const persen = (x) => `${Math.round(x * 100)}%`;
const jamMenit = (detik) => {
  const d = Math.ceil(detik);
  return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
};

const PESAN_OLENG = {
  rem: 'Penumpang oleng: rem terlalu dalam',
  gas: 'Penumpang oleng: gas terlalu dalam',
  belok: 'Penumpang oleng: belok terlalu kencang',
  trotoar: 'Bus menggesek trotoar! Penumpang terguncang',
};
const PETUNJUK = {
  maju: 'Maju sedikit lagi',
  jauh: 'Halte ada di kiri. Maju pelan sambil merapat.',
  lepas: 'Sudah tidak bisa merapat. Lanjut ke halte berikutnya.',
};
const JEDA_PESAN_OLENG = 3; // detik antar peringatan

export function buatLayar() {
  // Elemen dan nilai terakhirnya, supaya DOM hanya disentuh saat berubah
  const nilai = new Map();
  function tulis(id, teks) {
    if (nilai.get(id) === teks) return;
    nilai.set(id, teks);
    el(id).textContent = teks;
  }
  function skala(id, x, sumbu = 'X') {
    const t = `scale${sumbu}(${Math.max(0, Math.min(1, x)).toFixed(3)})`;
    if (nilai.get(id) === t) return;
    nilai.set(id, t);
    el(id).style.transform = t;
  }

  let tandaHalte = [];
  let sisaPesan = 0;
  let sisaOleng = 0;
  let aksiKartu = null;
  let kartuSiap = 0;
  let tekanSah = false;

  function pesan(teks, gaya = '', lama = 2) {
    const p = el('pesan');
    p.textContent = teks;
    p.className = `tampil ${gaya}`;
    sisaPesan = lama;
  }

  function siapkan(hari) {
    for (const t of tandaHalte) t.remove();
    const a = hari.halte[0].s;
    const b = hari.halte.at(-1).s;
    tandaHalte = hari.halte.map((h) => {
      const t = document.createElement('b');
      t.style.left = `${((h.s - a) / (b - a)) * 100}%`;
      el('garis').append(t);
      return t;
    });
    tulis('setoran', `Setoran ${rupiah(hari.setoran)}`);
    el('pesan').className = '';
    sisaPesan = 0;
    sisaOleng = 0;
  }

  function perbarui(hari, dt) {
    const { bus, halte, k } = hari;
    tulis('uang', rupiah(hari.uang));
    skala('uangIsi', hari.uang / hari.setoran);
    el('uangIsi').parentElement.classList.toggle('cukup', hari.uang >= hari.setoran);
    tulis('waktu', jamMenit(hari.sisaWaktu));
    document.querySelector('.waktu').classList.toggle('genting', hari.sisaWaktu < 30);

    const h = halte[hari.berikut];
    const jarak = h.s - bus.s;
    tulis('tujuanNama', h.nama);
    tulis('tujuanJarak', hari.fase === 'layan' ? 'berhenti' : `${Math.max(0, Math.round(jarak))} m`);
    const maju = Math.max(0, Math.min(1, (bus.s - halte[0].s) / (halte.at(-1).s - halte[0].s)));
    el('titikBus').style.left = `${(maju * 100).toFixed(1)}%`;
    halte.forEach((x, i) => {
      if (tandaHalte[i].className !== x.status) tandaHalte[i].className = x.status;
    });

    tulis('laju', String(Math.round(bus.v * 3.6)));
    skala('pedalGas', bus.gas, 'Y');
    skala('pedalRem', bus.rem, 'Y');

    const n = hari.naik.length;
    let depan = 0, kiri = 0, nyaman = 0, oleng = false;
    for (const p of hari.naik) {
      depan += p.condongDepan / n;
      kiri += p.condongKiri / n;
      nyaman += p.nyaman / n;
      oleng ||= p.oleng;
    }
    // Lingkar hijau (24) = ambang oleng rata-rata
    const f = 24 / k.penumpang.ambangOleng;
    const jauh = Math.hypot(depan, kiri) * f;
    const tahan = jauh > 38 ? 38 / jauh : 1;
    el('gundu').setAttribute('transform', `translate(${(-kiri * f * tahan).toFixed(1)} ${(-depan * f * tahan).toFixed(1)})`);
    el('cawan').classList.toggle('oleng', oleng);
    tulis('nyaman', n ? persen(nyaman) : '–');
    el('nyaman').parentElement.classList.toggle('turun', oleng);
    tulis('isiBus', String(n));

    const l = hari.layanan;
    el('pintu').hidden = !l;
    if (l) {
      tulis('pintuTeks', l.menutup ? 'Pintu menutup…' : l.turun.length ? 'Penumpang turun…' : 'Penumpang naik…');
      skala('pintuIsi', l.total ? l.selesai / l.total : 1);
    }

    sisaOleng -= dt;
    if (hari.petunjuk) pesan(PETUNJUK[hari.petunjuk], hari.petunjuk === 'maju' ? '' : 'buruk', 0.3);
    if (sisaPesan > 0 && (sisaPesan -= dt) <= 0) el('pesan').classList.remove('tampil');
  }

  function kejadian(e, hari) {
    if (e.jenis === 'oleng' && sisaOleng <= 0) {
      sisaOleng = JEDA_PESAN_OLENG;
      pesan(PESAN_OLENG[e.sebab], 'buruk', 1.6);
    } else if (e.jenis === 'berhenti' && e.halte > 0) {
      const { mutuPas, mutuCukup } = hari.k.halte;
      const cukup = e.mutu >= mutuCukup;
      pesan(e.mutu >= mutuPas ? 'Berhenti pas!' : cukup ? 'Berhenti cukup pas' : 'Kurang pas, naik-turun jadi lambat', cukup ? 'baik' : '', 1.4);
    } else if (e.jenis === 'berangkat') {
      if (e.membayar) pesan(`+${rupiah(e.uang)} · nyaman ${persen(e.nyaman)}`, 'baik', 2.2);
      else if (e.halte === 0) pesan('Berangkat!', 'baik', 1.4);
    } else if (e.jenis === 'terlewat') {
      pesan(`${hari.halte[e.halte].nama} terlewat. Penumpangnya tidak membayar.`, 'buruk', 2.6);
    }
  }

  // `tahan`: detik sebelum tombol menerima input, supaya rem yang masih ditekan tidak menutup kartu
  function kartu({ judul, isi, tombol, aksi, tahan = 0 }) {
    el('kartuJudul').textContent = judul;
    el('kartuIsi').innerHTML = isi;
    const t = el('kartuTombol');
    t.hidden = false;
    t.textContent = tombol;
    aksiKartu = aksi;
    kartuSiap = performance.now() + tahan * 1000;
    tekanSah = false;
    el('tirai').hidden = false;
    t.focus({ preventScroll: true });
  }

  function tutupKartu() {
    aksiKartu = null;
    el('kartuTombol').blur();
    el('tirai').hidden = true;
  }

  const siap = () => performance.now() >= kartuSiap;
  el('kartuTombol').addEventListener('click', () => { if (siap()) aksiKartu?.(); });
  // Spasi atau Enter yang sudah ditekan sebelum kartu muncul tidak dihitung
  el('kartuTombol').addEventListener('keydown', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (e.repeat || !siap()) e.preventDefault();
    else tekanSah = true;
  });
  el('kartuTombol').addEventListener('keyup', (e) => {
    if (e.code === 'Space' && !tekanSah) e.preventDefault();
    tekanSah = false;
  });

  return { siapkan, perbarui, kejadian, kartu, tutupKartu, tampilkanHud: (ya) => { el('hud').hidden = !ya; } };
}

export function isiAwal(hari, tabungan, sentuh) {
  const tombol = sentuh
    ? '<p>Tombol kiri dan kanan untuk setir. Tahan <b>GAS</b> atau <b>REM</b> lebih lama untuk menginjak lebih dalam. Lebih enak dengan HP mendatar.</p>'
    : '<p><kbd>↑</kbd> gas, <kbd>↓</kbd> atau <kbd>Spasi</kbd> rem, <kbd>←</kbd> <kbd>→</kbd> setir. Bisa juga WASD. Tahan lebih lama untuk menginjak lebih dalam.</p>';
  return `
    <dl>
      <dt>Setoran hari ini</dt><dd>${rupiah(hari.setoran)}</dd>
      <dt>Tabungan</dt><dd>${rupiah(tabungan)}</dd>
    </dl>
    <ul>
      <li>Berhenti di kotak kuning, rapat ke trotoar kiri.</li>
      <li>Rem, gas, dan belok yang halus menjaga ongkos tetap penuh.</li>
      <li>Kejar setoran sebelum waktu habis.</li>
    </ul>
    ${tombol}`;
}

export function isiHasil(hasil, tabungan) {
  const sebab = {
    sampai: '',
    waktu: '<p>Waktu habis sebelum sampai terminal akhir.</p>',
    lewat: '<p>Terminal akhir terlewat, jadi penumpang terakhir tidak membayar.</p>',
  }[hasil.alasan];
  return `${sebab}
    <dl>
      <dt>Penumpang diantar</dt><dd>${hasil.diantar} dari ${hasil.jumlahPenumpang}</dd>
      <dt>Rata-rata nyaman</dt><dd>${hasil.diantar ? persen(hasil.nyaman) : '–'}</dd>
      <dt>Hilang karena oleng</dt><dd>${rupiah(hasil.hilang)}</dd>
      <dt>Uang hari ini</dt><dd>${rupiah(hasil.uang)}</dd>
      <dt>Setoran</dt><dd>${rupiah(hasil.setoran)}</dd>
      ${hasil.menang
        ? `<dt class="jumlah">Masuk tabungan</dt><dd class="jumlah">${rupiah(hasil.sisa)}</dd>`
        : `<dt class="jumlah">Kurang</dt><dd class="jumlah">${rupiah(hasil.setoran - hasil.uang)}</dd>`}
      <dt>Tabungan</dt><dd>${rupiah(tabungan)}</dd>
    </dl>`;
}
