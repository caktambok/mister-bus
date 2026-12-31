import * as U from '../logic/usaha.js';

// Panel pangkalan: setoran dan utang, perawatan, peningkatan, dan gaya.
const el = (id) => document.getElementById(id);
const angka = new Intl.NumberFormat('id-ID');
const rp = (n) => `Rp ${angka.format(n)}`;
const TAB = { kas: 'Setoran', rawat: 'Rawat', tingkat: 'Tingkatkan', gaya: 'Gaya' };
const NAMA = {
  ban: ['Ban', 'Cengkeraman di jalan licin'], rem: ['Rem', 'Jarak berhenti'], mesin: ['Mesin', 'Tarikan'],
  bodi: ['Bodi', 'Penyok dan karat. Bodi mulus lebih sering dapat tip'], lampuKiri: ['Lampu kiri', 'Penerangan malam'], lampuKanan: ['Lampu kanan', 'Penerangan malam'],
};
const MODIF = {
  mesin: ['Mesin bor ulang', 'Tarikan lebih kuat'], rem: ['Rem angin', 'Berhenti lebih pendek, lebih halus'],
  suspensi: ['Per dan sokbreker', 'Penumpang tidak oleng, jadi tipnya lebih besar'], kursi: ['Kursi empuk', 'Penumpang lebih sabar menunggu'],
};
const GAYA = { cat: 'Cat', stiker: 'Stiker kaca belakang', kabin: 'Lampu kabin', klakson: 'Klakson' };

export function buatPangkalan(dunia, { berubah, suara, cobaKlakson }) {
  const { usaha: u, k } = dunia;
  let tab = 'kas';
  el('pTab').setAttribute('role', 'tablist');
  el('pTab').innerHTML = Object.entries(TAB).map(([n, t]) => `<button type="button" role="tab" data-tab="${n}">${t}</button>`).join('');

  function kataJuragan() {
    const sisa = U.sisaSetoran(u);
    if (U.terkunci(u, k)) return `Utangmu sudah lewat ${rp(k.usaha.batasUtang)}. Jangan dandani bus dulu, cicil utangnya.`;
    if (sisa > 0 && u.uang === 0 && !u.buku.ongkos && !u.terbayar) return 'Belum dapat uang? Isi bensin, lalu cari sewa di Pasar atau Stasiun.';
    if (sisa > 0) return `Setoran masih kurang ${rp(sisa)}. Kalau lewat jam 4 pagi belum lunas, jadi utang.`;
    if (u.utang > 0) return 'Setoran hari ini beres. Utang lamanya jangan lupa.';
    return 'Lunas semua. Busnya boleh kamu dandani sesukamu, asal setoran lancar.';
  }

  const tombolBayar = (aksi, maks) => {
    const n = [10000, 25000].filter((q) => q < maks && q <= u.uang);
    const penuh = Math.min(maks, u.uang);
    return `<div class="pAksi">${n.map((q) => `<button type="button" data-aksi="${aksi}" data-n="${q}">${rp(q)}</button>`).join('')}
      <button type="button" data-aksi="${aksi}" data-n="${penuh}" ${penuh ? '' : 'disabled'}>${penuh ? (penuh === maks ? `Lunasi ${rp(penuh)}` : `Semua uang, ${rp(penuh)}`) : 'Belum ada uang'}</button></div>`;
  };
  // Baris bernilai nol tidak ditampilkan, kecuali yang selalu penting
  const baris = (nama, n, tanda = '') => (n ? `<dt>${nama}</dt><dd>${tanda}${angka.format(n)}</dd>` : '');
  function buku(b, akhir) {
    return `<dl><dt>Uang di awal hari</dt><dd>${angka.format(b.saldoAwal)}</dd>
      <dt>Ongkos penumpang</dt><dd>+${angka.format(b.ongkos)}</dd>
      ${baris('Ditalangi juragan (jadi utang)', b.talangan, '+')}${baris('Bensin', b.bensin, '−')}${baris('Servis', b.servis, '−')}${baris('Modifikasi', b.modif, '−')}${baris('Derek', b.derek, '−')}
      ${baris('Bayar setoran', b.setoran, '−')}${baris('Bayar utang lama', b.bayarUtang, '−')}
      <dt class="jumlah">Uang di tangan</dt><dd class="jumlah">${angka.format(akhir)}</dd></dl>`;
  }

  const ISI = {
    kas() {
      const sisa = U.sisaSetoran(u), q = u.kemarin;
      return `<h3>Setoran hari ini: ${angka.format(u.terbayar)} dari ${angka.format(u.setoranHari)}</h3>
        ${sisa ? tombolBayar('setoran', sisa) : '<p>Lunas.</p>'}
        <h3>Utang ke juragan: ${rp(u.utang)}</h3>
        ${u.utang ? tombolBayar('utang', u.utang) : '<p>Tidak ada utang.</p>'}
        <h3>Buku hari ke-${u.hari}</h3>${buku(u.buku, u.uang)}
        ${q ? `<h3>Kemarin, hari ke-${q.hari}</h3>${buku(q, q.saldoAkhir)}${q.jadiUtang ? `<p>Setoran kurang ${rp(q.jadiUtang)}, masuk utang.</p>` : '<p>Setoran lunas.</p>'}` : ''}`;
    },
    rawat() {
      const h = U.hargaBensin(u, k), bisa = u.uang >= 500;
      const bon = !bisa && u.bensin < 0.1;
      const teks = h < 500 ? 'Penuh' : bon ? 'Bon seperempat' : u.uang >= h ? rp(h) : bisa ? `Isi ${rp(Math.floor(u.uang / 500) * 500)}` : `Kurang uang`;
      const ukur = (c) => `<div class="pUkur ${c < 0.35 ? 'buruk' : ''}"><i style="width:${Math.round(c * 100)}%"></i></div>`;
      return `<div class="pBaris"><strong>Bensin</strong>${ukur(u.bensin)}<small>${bon ? 'Dibonkan juragan, masuk utang' : `Tangki ${Math.round(u.bensin * 100)}%`}</small>
          <button type="button" data-aksi="bensin" ${h < 500 || (!bisa && !bon) ? 'disabled' : ''}>${teks}</button></div>
        ${U.BAGIAN.map((n) => {
          const harga = U.hargaServis(u, k, n), c = u.kondisi[n];
          return `<div class="pBaris"><strong>${NAMA[n][0]}</strong>${ukur(c)}<small>${n.startsWith('lampu') && c < 0.5 ? 'Pecah' : NAMA[n][1]}</small>
            <button type="button" data-aksi="servis" data-n="${n}" ${harga <= 0 || u.uang < harga ? 'disabled' : ''}>${harga <= 0 ? 'Bagus' : rp(harga)}</button></div>`;
        }).join('')}`;
    },
    tingkat() {
      const kunci = U.terkunci(u, k);
      return Object.entries(MODIF).map(([n, [nama, guna]]) => {
        const h = U.hargaModif(u, k, n);
        return `<div class="pBaris"><strong>${nama}</strong><div class="pTingkat" aria-label="Tingkat ${u.modif[n]} dari 3">${[0, 1, 2].map((i) => `<i class="${i < u.modif[n] ? 'isi' : ''}"></i>`).join('')}</div><small>${guna}</small>
          <button type="button" data-aksi="modif" data-n="${n}" ${h === null || kunci || u.uang < h ? 'disabled' : ''}>${h === null ? 'Mentok' : rp(h)}</button></div>`;
      }).join('') + (kunci ? '<p>Dikunci sampai utang turun.</p>' : '');
    },
    gaya() {
      const kunci = U.terkunci(u, k), hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
      return Object.entries(GAYA).map(([j, nama]) => `<h3>${nama}</h3><div class="pPilih">${k.usaha.gaya[j].map((g) => {
        const ada = u.punya[j].includes(g.id), pakai = u.gaya[j] === g.id;
        const contoh = j === 'cat' ? `<span class="pCat">${[g.atas, g.garis, g.bawah].map((c) => `<i style="background:${hex(c)}"></i>`).join('')}</span>` : j === 'kabin' ? `<span class="pCat"><i style="background:${hex(g.warna)}"></i></span>` : '';
        return `<button type="button" data-aksi="gaya" data-j="${j}" data-n="${g.id}" aria-pressed="${pakai}" ${!ada && (kunci || u.uang < g.harga) ? 'disabled' : ''}>${contoh}${g.nama}<small>${pakai ? 'Dipakai' : ada ? 'Sudah punya' : rp(g.harga)}</small></button>`;
      }).join('')}</div>`).join('');
    },
  };

  function gambar() {
    el('pUang').innerHTML = `<small>Uang di tangan</small>${rp(u.uang)}`;
    el('pJuragan').innerHTML = `<b>Juragan:</b> ${kataJuragan()}`;
    for (const t of el('pTab').children) t.setAttribute('aria-selected', String(t.dataset.tab === tab));
    const gulir = el('pIsi').scrollTop;
    el('pIsi').innerHTML = ISI[tab]();
    el('pIsi').scrollTop = gulir;
  }

  el('pTab').addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]');
    if (!t) return;
    tab = t.dataset.tab;
    el('pIsi').scrollTop = 0;
    gambar();
  });
  el('pIsi').addEventListener('click', (e) => {
    const t = e.target.closest('[data-aksi]');
    if (!t || t.disabled) return;
    const { aksi, n, j } = t.dataset;
    const hasil = {
      setoran: () => U.bayarSetoran(u, Number(n)), utang: () => U.bayarUtang(u, Number(n)), bensin: () => U.isiBensin(u, k),
      servis: () => U.servis(u, k, n), modif: () => U.pasangModif(u, k, n), gaya: () => U.pakaiGaya(u, k, j, n),
    }[aksi]();
    if (!hasil) suara()?.tolak();
    else if (aksi === 'gaya' && j === 'klakson') cobaKlakson();
    else if (aksi === 'servis' || aksi === 'modif') suara()?.bengkel();
    else suara()?.kasir();
    gambar();
    berubah();
    // Tombol yang ditekan digambar ulang: kembalikan fokusnya untuk pemakai keyboard
    const sama = [...el('pIsi').querySelectorAll('[data-aksi]')].find((q) => q.dataset.aksi === aksi && q.dataset.n === n && q.dataset.j === j && !q.disabled);
    (sama ?? el('pTab').querySelector('[aria-selected=true]')).focus({ preventScroll: true });
  });

  return {
    buka() {
      el('pangkalan').hidden = false;
      // Mulai dari yang paling mendesak
      tab = u.bensin < 0.25 ? 'rawat' : 'kas';
      el('pIsi').scrollTop = 0;
      gambar();
      el('pKeluar').focus({ preventScroll: true });
    },
    tutup() { el('pangkalan').hidden = true; },
    // Bagian layar yang tertutup panel, untuk menggeser kamera
    ukuran() {
      const r = el('pangkalan').getBoundingClientRect();
      return r.width > innerWidth * 0.8 ? [0, r.height] : [r.right, 0];
    },
  };
}
