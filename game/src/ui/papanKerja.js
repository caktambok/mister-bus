// Peta kecil, uang, tujuan penumpang, ucapan, dan label di atas orang yang menunggu.
const el = (id) => document.getElementById(id);
const angka = new Intl.NumberFormat('id-ID');
const JANGKAU_LABEL = 45, MAKS_LABEL = 7;

export function buatPapanKerja(dunia) {
  const { blok, angkutan: a, bus } = dunia;

  // ---- Peta. Kecil: sekitar bus. Besar: seluruh kota.
  const kanvas = el('peta'), x = kanvas.getContext('2d');
  const batas = [1e9, -1e9, 1e9, -1e9];
  for (const j of blok.jalanDalam) for (const [p, q] of j.titik) {
    batas[0] = Math.min(batas[0], p); batas[1] = Math.max(batas[1], p); batas[2] = Math.min(batas[2], q); batas[3] = Math.max(batas[3], q);
  }
  const UKURAN_KECIL = [340, 440], SKALA_KECIL = 0.92; // piksel kanvas per meter
  let besar = false, W = 0, H = 0, S = 1, cx = 0, cz = 0, B = 1;
  const P = (p, q) => [W / 2 + (p - cx) * S, H / 2 + (q - cz) * S];
  function aturUkuran() {
    const r = kanvas.getBoundingClientRect();
    const [w, h] = besar ? [Math.round((r.width || 640) * 1.5), Math.round((r.height || 640) * 1.5)] : UKURAN_KECIL;
    if (kanvas.width !== w || kanvas.height !== h) { kanvas.width = w; kanvas.height = h; }
    W = w;
    H = h;
    // Kanvas diperkecil CSS di HP, jadi huruf dan titik dibesarkan sebanding
    B = besar ? 1.15 : Math.max(1, Math.min(2.1, (W / (r.width || W)) * 0.55));
    if (besar) {
      S = Math.min((W - 90) / (batas[1] - batas[0]), (H - 90) / (batas[3] - batas[2]));
      cx = (batas[0] + batas[1]) / 2;
      cz = (batas[2] + batas[3]) / 2;
    } else {
      S = SKALA_KECIL;
      cx = bus.x;
      cz = bus.z;
    }
  }

  let jedaPeta = 0;
  const HURUF = '"Avenir Next Condensed", "Arial Narrow", sans-serif';
  function gambarPeta() {
    aturUkuran();
    x.clearRect(0, 0, W, H);
    x.lineCap = x.lineJoin = 'round';
    for (const r of blok.data.rel.slice(0, 1)) {
      x.strokeStyle = '#d9b36a';
      x.lineWidth = 3 * B;
      x.setLineDash([7, 6]);
      x.beginPath();
      r.forEach(([p, q]) => x.lineTo(...P(p, q)));
      x.stroke();
      x.setLineDash([]);
    }
    for (const j of blok.jalanDalam) {
      x.strokeStyle = j.jenis === 'aspal' ? '#aeb6bb' : '#7c868d';
      x.lineWidth = Math.max(4, j.lebar * S * 1.5);
      x.beginPath();
      j.titik.forEach(([p, q]) => x.lineTo(...P(p, q)));
      x.stroke();
    }
    for (const l of dunia.perlintasan) if (l.menutup) {
      const [u, v] = P(l.x, l.z);
      x.strokeStyle = '#ff4a38';
      x.lineWidth = 4 * B;
      x.beginPath();
      x.moveTo(u - 7 * B, v - 7 * B); x.lineTo(u + 7 * B, v + 7 * B);
      x.moveTo(u + 7 * B, v - 7 * B); x.lineTo(u - 7 * B, v + 7 * B);
      x.stroke();
    }
    x.fillStyle = '#ffe07a';
    for (const p of a.tunggu) {
      if (p.keadaan === 'direbut') continue;
      x.beginPath();
      x.arc(...P(p.x, p.z), 4.5 * B, 0, 7);
      x.fill();
    }

    x.textAlign = 'center';
    const pinggir = 17 * B;
    const isi = a.tempat.map((t, i) => {
      const n = a.naik.filter((p) => p.ke === i).length;
      let [u, v] = P(t.x, t.z);
      const luar = u < 0 || v < 0 || u > W || v > H;
      return { t, n, u, v, luar };
    });
    const titik = [];
    for (const o of isi) {
      // Tujuan penumpang di luar peta kecil ditempel di tepi, ke arah tempatnya
      if (o.luar) {
        if (!o.n || besar) continue;
        const dx = o.u - W / 2, dy = o.v - H / 2;
        const k = Math.min((W / 2 - pinggir) / Math.abs(dx || 1e-6), (H / 2 - pinggir) / Math.abs(dy || 1e-6));
        o.u = W / 2 + dx * k;
        o.v = H / 2 + dy * k;
        // Yang searah digeser sedikit supaya tidak bertumpuk
        for (let c = 0; c < 6 && titik.some((q) => Math.hypot(q.u - o.u, q.v - o.v) < 25 * B); c++) {
          if (Math.abs(dx) / W > Math.abs(dy) / H) o.v += (o.v > H / 2 ? -1 : 1) * 26 * B; else o.u += (o.u > W / 2 ? -1 : 1) * 26 * B;
        }
      }
      titik.push(o);
    }
    for (const { t, n, u, v } of titik) {
      x.fillStyle = n ? '#ff8b3d' : t.nama === 'Pangkalan' ? '#3fd07a' : t.pom ? '#e8f4ff' : t.ngetem ? '#5fb2ff' : '#31404e';
      x.strokeStyle = '#fff';
      x.lineWidth = 2.5;
      x.beginPath();
      x.arc(u, v, (n ? 12 : 6.5) * B, 0, 7);
      x.fill();
      x.stroke();
      if (!n) continue;
      x.fillStyle = '#17222d';
      x.font = `800 ${17 * B}px sans-serif`;
      x.fillText(n, u, v + 6 * B);
    }
    x.font = `700 ${(besar ? 21 : 20) * B}px ${HURUF}`;
    x.strokeStyle = '#17222d';
    x.lineWidth = 5 * B;
    // Tujuan penumpang ditulis lebih dulu. Nama yang bertumpuk pindah sisi, atau tidak ditulis.
    const terisi = titik.map((o) => [o.u - 9 * B, o.v - 9 * B, o.u + 9 * B, o.v + 9 * B, o]);
    for (const o of [...titik].sort((p, q) => q.n - p.n)) {
      const { t, n, u, v, luar } = o;
      if (luar || (!besar && !n && !t.ngetem && !t.pom && t.nama !== 'Pangkalan')) continue;
      const w = x.measureText(t.nama).width / 2 + 4;
      const letak = { kanan: [16 * B + w, 7 * B], kiri: [-16 * B - w, 7 * B], atas: [0, -17 * B], bawah: [0, 30 * B] };
      let pilih = null;
      for (const sisi of [t.label, 'kanan', 'kiri', 'bawah', 'atas']) {
        const tx = Math.max(w, Math.min(W - w, u + letak[sisi][0])), ty = Math.max(20 * B, Math.min(H - 6, v + letak[sisi][1]));
        const k = [tx - w, ty - 16 * B, tx + w, ty + 4 * B];
        if (terisi.some((q) => q[4] !== o && k[0] < q[2] && k[2] > q[0] && k[1] < q[3] && k[3] > q[1])) continue;
        pilih = [tx, ty, k];
        break;
      }
      if (!pilih) continue;
      terisi.push(pilih[2]);
      x.strokeText(t.nama, pilih[0], pilih[1]);
      x.fillStyle = '#fff';
      x.fillText(t.nama, pilih[0], pilih[1]);
    }
    panah(dunia.lalulintas.saingan, '#ff4a38', B * 0.85);
    panah(bus, '#4fd3bf', B);
  }
  function panah(b, warna, k) {
    const [u, v] = P(b.x, b.z);
    if (u < -20 || v < -20 || u > W + 20 || v > H + 20) return;
    x.save();
    x.translate(u, v);
    x.scale(k, k);
    // z ke bawah di peta: maju = (sin, cos)
    x.rotate(Math.PI - b.arah);
    x.fillStyle = warna;
    x.strokeStyle = '#0d1720';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(0, -15);
    x.lineTo(10, 11);
    x.lineTo(0, 5);
    x.lineTo(-10, 11);
    x.closePath();
    x.stroke();
    x.fill();
    x.restore();
  }
  function gantiPeta() {
    besar = !besar;
    kanvas.classList.toggle('besar', besar);
    gambarPeta();
  }
  const tutupPeta = () => { if (besar) gantiPeta(); };
  kanvas.addEventListener('click', gantiPeta);

  // ---- Ucapan: yang penting menyela, yang lain mengantre sebentar
  let kini = null, sisa = 0;
  const antre = [];
  function tampilkan(e) {
    kini = e;
    sisa = 1.5 + e.teks.length * 0.045;
    el('kataSiapa').textContent = e.siapa === 'kernet' ? 'Kernet' : 'Penumpang';
    el('kataTeks').textContent = e.teks;
    el('kata').className = `tampil ${e.siapa} ${e.penting >= 3 ? 'mendesak' : ''}`;
  }
  function kejadian(e) {
    if (e.jenis !== 'kata') return;
    // Panduan mundur hanya berlaku saat itu juga: ganti langsung, jangan mengantre
    if (e.topik === 'mundur') {
      for (let i = antre.length - 1; i >= 0; i--) if (antre[i].topik === 'mundur') antre.splice(i, 1);
      if (!kini || kini.penting < 3 || kini.topik === 'mundur') tampilkan(e);
      return;
    }
    if (!kini || e.penting > kini.penting) {
      if (kini && kini.penting >= 2 && e.penting < 3) antre.push({ ...e, umur: 0 });
      else tampilkan(e);
    } else if (e.penting >= 2 || antre.length === 0) antre.push({ ...e, umur: 0 });
    if (antre.length > 2) antre.splice(0, antre.length - 2);
  }

  // ---- Label tujuan di atas kepala
  const label = Array.from({ length: MAKS_LABEL }, () => {
    const s = document.createElement('span');
    s.hidden = true;
    el('label').append(s);
    return s;
  });

  let tandaTujuan = '';
  function perbarui(dt, adegan) {
    if ((jedaPeta -= dt) <= 0) {
      jedaPeta = 0.12;
      gambarPeta();
      const per = new Map();
      for (const p of a.naik) {
        const t = per.get(p.ke) ?? { n: 0, kiri: false, sabar: 1 };
        t.n++;
        t.kiri ||= !!p.kiri;
        t.sabar = Math.min(t.sabar, p.sabar);
        per.set(p.ke, t);
      }
      const urut = [...per].sort((p, q) => q[1].kiri - p[1].kiri || q[1].n - p[1].n);
      const isi = urut.slice(0, 5).map(([i, t]) => `<span class="${t.kiri ? 'kiri' : t.sabar < 0.35 ? 'kesal' : ''}">${a.tempat[i].nama} ${t.n}</span>`)
        .join('') + (urut.length > 5 ? `<span>+${urut.length - 5} tujuan</span>` : '');
      if (isi !== tandaTujuan) el('tujuan').innerHTML = tandaTujuan = isi;
      const w = dunia.usaha, kurang = w.setoranHari - w.terbayar;
      const st = kurang > 0 ? `Setoran hari ini: ${angka.format(w.terbayar)} dari ${angka.format(w.setoranHari)}` : 'Setoran hari ini lunas';
      if (el('setorHud').textContent !== st) el('setorHud').textContent = st;
      el('setorHud').classList.toggle('lunas', kurang <= 0);
      el('bensinIsi').style.transform = `scaleX(${w.bensin.toFixed(3)})`;
      el('bensin').classList.toggle('tipis', w.bensin < 0.18);
      const u = `Rp ${angka.format(w.uang)}`;
      if (el('uang').textContent !== u) el('uang').textContent = u;
      const us = `Rp ${angka.format(dunia.lalulintas.saingan.uang)}`;
      if (el('uangSaingan').textContent !== us) el('uangSaingan').textContent = us;
      if (el('isiBus').textContent !== String(a.naik.length)) el('isiBus').textContent = a.naik.length;
    }

    for (const q of antre) q.umur += dt;
    if (kini && (sisa -= dt) <= 0) {
      kini = null;
      el('kata').classList.remove('tampil');
      while (antre.length && antre[0].umur > 4) antre.shift(); // sudah basi
      if (antre.length) tampilkan(antre.shift());
    }

    // Orang yang terlihat saja; pandangan diperiksa beberapa kali per detik
    const mata = adegan.kamera.position;
    const dekat = [];
    for (const p of a.tunggu) {
      if (p.keadaan === 'direbut') continue;
      const r = Math.hypot(p.x - bus.x, p.z - bus.z);
      if (r > JANGKAU_LABEL) continue;
      if ((p.jedaPandang = (p.jedaPandang ?? 0) - dt) <= 0) {
        p.jedaPandang = 0.25;
        p.tertutup = blok.terhalang(mata.x, mata.z, p.x, p.z);
      }
      if (p.tertutup) continue;
      // Rombongan dengan tujuan sama cukup satu label
      const kawan = dekat.find((q) => q.ke === p.ke && Math.hypot(q.x - p.x, q.z - p.z) < 2.2);
      if (kawan) { kawan.n++; continue; }
      const t = adegan.keLayar(p.x, 2.35, p.z);
      if (t) dekat.push({ r, t, n: 1, ke: p.ke, x: p.x, z: p.z });
    }
    dekat.sort((p, q) => p.r - q.r);
    label.forEach((s, i) => {
      const q = dekat[i];
      s.hidden = !q;
      if (!q) return;
      const t = q.t, nama = a.tempat[q.ke].nama + (q.n > 1 ? ` ×${q.n}` : '');
      if (s.textContent !== nama) s.textContent = nama;
      const k = Math.max(0.7, Math.min(1.15, 14 / q.r));
      s.style.transform = `translate(${t[0].toFixed(0)}px, ${t[1].toFixed(0)}px) translate(-50%, -100%) scale(${k.toFixed(2)})`;
    });
  }
  gambarPeta();
  return { perbarui, kejadian, gantiPeta, tutupPeta };
}
