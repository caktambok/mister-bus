// Syarat kalimat menurut isi bus
const penuhDuduk = (n, g) => n >= g.kursi;
const adaDuduk = (n, g) => n < g.kursi - 3;
const hampirPenuh = (n, g) => n >= g.kursi - 2;
export const pilihan = (daftar, n, g) => daftar.filter((d) => typeof d === 'string' || d[0](n, g)).map((d) => (typeof d === 'string' ? d : d[1]));

// Ucapan penumpang dan kernet. Logika hanya memilih kalimat; layar yang menampilkannya.
export const KATA = {
  naik: ['{t} ya, Bang.', 'Lewat {t} kan, Bang?', '{t}, {t}.', [penuhDuduk, 'Geser dikit dong, Mas.'], 'Hujan-hujan gini, untung ada bus.'],
  kiri: ['Kiri, Bang!', 'Kiri, kiri!', 'Depan kiri, Bang!', '{t}, kiri ya, Bang!'],
  turun: ['Makasih, Bang.', 'Pas ya, Bang.', 'Hati-hati, Bang, licin.', 'Yuk, duluan.'],
  tip: ['Kembaliannya ambil aja, Bang.', 'Enak nih bawanya. Lebihnya buat kopi.', 'Buat rokok, Bang. Eh, buat makan.'],
  kebablasan: ['Yah, Bang, kelewatan!', 'Jauh amat berhentinya. Bayar separuh, ya.', 'Saya bilang kiri dari tadi, Bang.'],
  bosan: ['Udah, Bang, saya turun sini aja. Muter-muter terus.', 'Kiri aja, Bang. Keburu tutup kantornya.', 'Ini mau ke mana sih, Bang? Kiri!'],
  kabur: ['Kelamaan ngetem. Mending naik ojek.', 'Saya jalan kaki aja, Bang.', 'Ngetem apa nginep, Bang?'],
  lamaNgetem: ['Lama amat ngetemnya, Bang.', 'Bang, jalan dong. Udah lama ini.', [penuhDuduk, 'Bang, jalan dong. Udah penuh ini.'], 'Panas, Bang. Ayo jalan.'],
  lamaJalan: ['Kok nggak sampai-sampai, Bang?', 'Bang, {t} masih jauh?', 'Tadi bukannya udah lewat sini?'],
  mual: ['Pusing saya, Bang. Bawanya kayak balapan.', 'Kopi saya tumpah semua, Bang.'],
};

const KERNET = {
  mulai: ['Pasar, stasiun, pasar, stasiun! Ayo, Bang, kita cari sewa.'],
  depanKanan: ['Sewa di kanan, Bang. Pelan, biar dia nyeberang.', 'Kanan, Bang, ada yang melambai. Tunggu dia nyeberang.'],
  nyeberang: ['Awas, Bang, ada yang nyeberang. Mau naik itu.', 'Pelan, Bang, sewa kita lagi nyeberang.'],
  pepet: ['Pepet kiri dulu, Bang. Pintunya di sebelah kiri!', 'Sewanya nggak bisa naik, Bang. Rapatin ke kiri.'],
  tahan: ['Berhenti dulu, Bang, baru kita urus.'],
  depan: ['Depan ada sewa, Bang! Kiri, kiri.', 'Tuh, melambai. Pelan, Bang.', 'Sewa, Bang, sewa! Ambil kiri.'],
  jalan: ['Tarik, Bang!', 'Yak, lanjut!', 'Aman, Bang. Tarik!', 'Terus, Bang!'],
  ngetem: ['{t}, ngetem dulu, Bang. Biar penuh.', 'Bentar, Bang, dari {t} biasanya banyak.'],
  panggil: [[adaDuduk, 'Ayo, ayo, masih kosong!'], 'Pasar, stasiun, sekolah! Langsung jalan!', [hampirPenuh, 'Satu lagi, satu lagi, berangkat!'], [adaDuduk, 'Kosong, kosong! Duduk, duduk!'], [penuhDuduk, 'Berdiri sebentar, dekat kok!'], 'Ayo, Bu, Pak, keburu deras!'],
  gelisah: ['Bang, sewa udah pada gelisah. Tarik aja.', 'Udah lumayan, Bang. Keburu kabur semua.'],
  penuh: ['Penuh, Bang! Tarik!', 'Udah nggak muat, Bang. Berangkat!'],
  tabrak: ['Waduh! Bodi, Bang, bodi!', 'Itu baru didempul kemarin, Bang.', 'Astaga. Rem, Bang, rem!', 'Gantian saya yang bawa apa gimana, Bang?'],
  motor: ['Motor orang itu, Bang! Gas, gas.', 'Pura-pura nggak lihat, Bang.'],
  oleng: ['Pelan, Bang! Ada yang berdiri.', 'Sewa pada jatuh, Bang. Halus dikit.', 'Pegangan, Bu, pegangan!'],
  kasar: ['Halus dikit, Bang. Sewa pada pucat.', 'Remnya jangan diinjak semua, Bang.', 'Bang, ini bawa orang, bukan bawa semen.'],
  lupa: ['Bang, ada yang minta kiri!', 'Kiri, Bang! Itu yang turun!'],
  direbut: ['Yah, diembat Si Merah, Bang!', 'Sewa kita itu! Kejar, Bang!', 'Si Merah lagi, Si Merah lagi.', 'Lambat dikit, hilang sewa, Bang.'],
  menang: ['Rasain! Telat dia, Bang.', 'Dapat duluan kita! Si Merah gigit jari.'],
  salip: ['Si Merah di depan, Bang. Salip!', 'Itu saingan kita, Bang. Jangan mau di belakang.'],
  disalip: ['Dia di belakang kita, Bang. Jangan kasih lewat!', 'Awas, Si Merah nempel di belakang.'],
  diklakson: ['Belakang udah klakson semua, Bang.', 'Sabar, Pak! Lagi cari sewa ini!', 'Macet gara-gara kita, Bang. Hehe.'],
  serempet: ['Waduh, kena orang, Bang! Jalan, jalan!', 'Maaf, Pak, maaf! Remnya blong dikit!', 'Lecet dikit, Bang. Aman.'],
  serempetSaingan: ['Nah! Biar tahu rasa dia, Bang.', 'Kena Si Merah! Pura-pura lurus aja, Bang.'],
  hujan: ['Hujan, Bang! Rezeki, orang pada cari bus.', 'Gerimis lagi. Pelan-pelan, licin.'],
  deras: ['Deras, Bang! Rezeki, orang pada cari bus.', 'Kayak ditumpahin dari ember ini, Bang.'],
  reda: ['Reda juga akhirnya. Awas masih licin, Bang.'],
  palang: ['Palang turun, Bang. Sabar, kereta mau lewat.', 'Kereta, Bang. Jangan diterobos.', 'Ngopi dulu kita, nunggu kereta.'],
  bahayaKereta: ['Kereta, Bang! Maju, maju, majuuu!', 'Bang! Di rel kita ini! Tancap!'],
  seberangRel: ['Wah, sampai seberang rel. Sewa sini tajir-tajir, Bang.', 'Daerah plaza ini, Bang. Jaga penampilan.'],
  bensinTipis: ['Bensin tipis, Bang. Mampir pangkalan atau pom.', 'Jarumnya udah nyentuh merah, Bang.'],
  bensinHabis: ['Habis bensinnya! Saya dorong, Bang. Atau panggil derek.'],
  lampuPecah: ['Lampunya pecah satu, Bang. Kayak bajak laut kita.'],
  remTipis: ['Remnya bunyi, Bang. Servis dulu, ngeri.', 'Rem udah tipis, Bang. Jaga jarak.'],
  setoran: ['Udah malam, Bang. Setoran belum lunas.', 'Jangan lupa setor, Bang. Juragan nggak tidur.'],
  hariBaruUtang: ['Hari baru. Setoran kemarin kurang, jadi utang, Bang.'],
  hariBaruLunas: ['Hari baru! Kemarin lunas, Bang. Juragan senyum.'],
  dekatPangkalan: ['Pangkalan, Bang. Mampir sekalian setor?'],
  dekatIsi: ['Pangkalan, Bang. Isi bensin dulu, udah kurang nih.'],
  nantiHari: ['Setor dulu, Bang, baru kita sambung besok.'],
  sepi: ['Coba ngetem di pasar, Bang. Sepi kalau muter doang.', 'Stasiun, Bang. Jam segini orang pulang.', 'Hujan begini enaknya makan bakso, Bang.'],
};
const JEDA_SAMA = 9; // detik sebelum topik yang sama boleh diulang

export function bilang(dunia, topik, penting, jeda = JEDA_SAMA, isi = {}) {
  const a = dunia.angkutan, m = a.kernet;
  if (dunia.waktu - (m.terakhir[topik] ?? -1e9) < jeda) return false;
  m.terakhir[topik] = dunia.waktu;
  const d = pilihan(KERNET[topik], a.naik.length, dunia.k.angkutan);
  // Jangan mengulang kalimat yang baru dipakai
  let i = Math.floor(a.acak() * d.length);
  if (d.length > 1 && d[i] === m[`akhir_${topik}`]) i = (i + 1) % d.length;
  m[`akhir_${topik}`] = d[i];
  dunia.kejadian.push({ jenis: 'kata', siapa: 'kernet', topik, teks: d[i].replace('{t}', isi.t ?? ''), penting });
  return true;
}

// Jarak bebas di belakang bus, 0..maks
function ruangBelakang(dunia, maks) {
  const { bus, blok, k } = dunia;
  const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
  for (let d = 0.2; d < maks; d += 0.4) {
    const m = k.bus.panjang / 2 + d;
    for (const n of [-0.9, 0, 0.9]) if (blok.padatDi(bus.x - s * m + c * n, bus.z - c * m - s * n)) return d;
  }
  return maks;
}

export function kataKernet(dunia, dt, { laju }) {
  const { angkutan: a, bus, k } = dunia;
  const m = a.kernet;
  if ((m.sabarBicara -= dt) > 0) return;
  m.sabarBicara = 0.25;
  if (!m.mulai) { m.mulai = true; bilang(dunia, 'mulai', 2); m.sabarBicara = 3; return; }

  // Memandu mundur
  if (bus.u < -0.25) {
    const d = ruangBelakang(dunia, 6);
    const kini = d < 1.1 ? 'hop' : d < 3 ? 'dikit' : 'terus';
    if (kini !== m.mundur || (kini === 'terus' && dunia.waktu - (m.kataMundur ?? 0) > 3)) {
      m.mundur = kini;
      m.kataMundur = dunia.waktu;
      dunia.kejadian.push({ jenis: 'kata', siapa: 'kernet', topik: 'mundur', teks: { hop: 'Hop! Hop! Stop, Bang!', dikit: 'Dikit lagi… dikit lagi…', terus: 'Terus… terus… kosong, Bang.' }[kini], penting: kini === 'hop' ? 3 : 2 });
    }
    return;
  }
  m.mundur = null;
  if (laju > 1.5) m.adaNaik = false;

  const muat = k.angkutan.kursi + k.angkutan.berdiri;
  const kiri = a.naik.filter((p) => p.kiri);
  if (kiri.some((p) => bus.jarak - p.jarakKiri > 26) && laju > 3) { bilang(dunia, 'lupa', 3, 6); return; }
  if (a.naik.some((p) => p.oleng && p.nyaman < 0.93)) {
    if (bilang(dunia, a.naik.some((p) => p.tempatDuduk >= k.angkutan.kursi) ? 'oleng' : 'kasar', 2, 12)) return;
  }

  // Baru selesai menaikkan orang
  if (a.diam > 1 && !a.ngetem) {
    const sibuk = a.tunggu.some((p) => p.keadaan === 'menuju' || (p.keadaan === 'nyeberang' && Math.hypot(p.x - bus.x, p.z - bus.z) < 20)) || kiri.length || a.jedaPintu > -0.4;
    if (!sibuk && m.adaNaik) { m.adaNaik = false; bilang(dunia, 'jalan', 2, 3); return; }
  }
  if (a.ngetem) {
    if (a.naik.length >= muat) { bilang(dunia, 'penuh', 2, 7); return; }
    if (a.naik.some((p) => p.sabar < 0.45) && bilang(dunia, 'gelisah', 2, 14)) return;
    if (m.ngetem !== a.ngetem) { m.ngetem = a.ngetem; m.panggil = 0; bilang(dunia, 'ngetem', 2, 5, { t: a.ngetem.nama }); return; }
    // Makin lama ngetem, makin jarang berteriak
    if (bilang(dunia, 'panggil', 1, Math.min(20, 6 + m.panggil * 3))) m.panggil++;
    return;
  }
  m.ngetem = null;
  if (a.salahSisi && a.diam > 1.5 && bilang(dunia, 'pepet', 2, 8)) return;

  // Ada yang melambai di depan
  if (laju > 1.5 && a.naik.length < muat) {
    const s = Math.sin(bus.arah), c = Math.cos(bus.arah);
    const kini = dunia.blok.jalanTerdekat(bus.x, bus.z).jalan;
    for (const p of a.tunggu) {
      if (p.disebut) continue;
      const dx = p.x - bus.x, dz = p.z - bus.z;
      const maju = dx * s + dz * c, ke = dx * c - dz * s;
      if (maju < 12 || maju > 40 || Math.abs(ke) > 9) continue;
      if (dunia.blok.jalanTerdekat(p.x, p.z).jalan.nama !== kini.nama) continue;
      const topik = ke > -1 ? 'depan' : 'depanKanan';
      if (bilang(dunia, topik, 2, 5)) { p.disebut = true; return; }
    }
  }
  // Urusan bus dan juragan
  const u = dunia.usaha;
  if (u.bensin < 0.18 && u.bensin > 0 && bilang(dunia, 'bensinTipis', 2, 45)) return;
  if (u.kondisi.rem < 0.25 && laju > 4 && bilang(dunia, 'remTipis', 1, 90)) return;
  if (dunia.alam.jam > 21.5 && u.terbayar < u.setoranHari && bilang(dunia, 'setoran', 1, 80)) return;
  if (laju < 2 && Math.hypot(bus.x - dunia.pangkalan.x, bus.z - dunia.pangkalan.z) < 20 && dunia.usaha.uang > 0
    && (u.bensin < 0.5 ? bilang(dunia, 'dekatIsi', 1, 90) : u.terbayar < u.setoranHari && bilang(dunia, 'dekatPangkalan', 1, 90))) return;

  if (!m.seberang && bus.x > 130) { m.seberang = true; bilang(dunia, 'seberangRel', 1, 600); return; }

  // Saingan di dekat kita
  const r = dunia.lalulintas.saingan, rx = r.x - bus.x, rz = r.z - bus.z;
  if (laju > 3 && r.v > 2 && Math.hypot(rx, rz) < 32 && Math.cos(r.arah - bus.arah) > 0.7) {
    const depan = rx * Math.sin(bus.arah) + rz * Math.cos(bus.arah) > 0;
    if (bilang(dunia, depan ? 'salip' : 'disalip', 1, 25)) return;
  }
  // Dari hujan yang benar-benar turun, dengan dua ambang supaya tidak bolak-balik
  const h = dunia.alam.hujan;
  if (m.hujan === undefined) m.hujan = h > 0.2;
  if (!m.hujan && h > 0.35) { m.hujan = true; bilang(dunia, dunia.alam.hujanMau > 0.75 ? 'deras' : 'hujan', 1, 5); return; }
  if (m.hujan && h < 0.06) { m.hujan = false; bilang(dunia, 'reda', 1, 5); return; }
  if (a.naik.length === 0 && dunia.waktu > 40) bilang(dunia, 'sepi', 1, 35);
}

export function tanggapiKernet(dunia, e) {
  if (e.jenis === 'tabrak' && e.keras > 2) bilang(dunia, 'tabrak', 2, 4);
  else if (e.jenis === 'senggol' && e.benda === 'motor') bilang(dunia, 'motor', 2, 8);
  else if (e.jenis === 'serempet') bilang(dunia, e.kendaraan === 'bus' ? 'serempetSaingan' : 'serempet', 2, 4);
  else if (e.jenis === 'palang') {
    if (Math.hypot(e.x - dunia.bus.x, e.z - dunia.bus.z) < 45) bilang(dunia, 'palang', 1, 40);
  } else if (e.jenis === 'bahayaKereta') bilang(dunia, 'bahayaKereta', 3, 3);
  else if (e.jenis === 'nyeberang') { if (e.jalan) bilang(dunia, 'nyeberang', 2, 12); }
  else if (e.jenis === 'bensinHabis') bilang(dunia, 'bensinHabis', 3, 5);
  else if (e.jenis === 'lampuPecah') bilang(dunia, 'lampuPecah', 3, 5);
  else if (e.jenis === 'hariBaru') bilang(dunia, e.kurang ? 'hariBaruUtang' : 'hariBaruLunas', 2, 5);
  else if (e.jenis === 'klaksonLain' && e.keBus) bilang(dunia, 'diklakson', 1, 16);
  else if (e.jenis === 'direbut') {
    if (Math.hypot(e.x - dunia.bus.x, e.z - dunia.bus.z) < 60) bilang(dunia, 'direbut', 2, 10);
  } else if (e.jenis === 'naik') {
    dunia.angkutan.kernet.adaNaik = true;
    const r = dunia.lalulintas.saingan;
    if (!dunia.angkutan.ngetem && Math.hypot(r.x - dunia.bus.x, r.z - dunia.bus.z) < 32) bilang(dunia, 'menang', 2, 20);
  }
}
