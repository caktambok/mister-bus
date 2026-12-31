// Semua suara dibuat di tempat dengan Web Audio, tanpa berkas.
export function buatSuara() {
  const c = new (window.AudioContext ?? window.webkitAudioContext)();
  const induk = c.createGain();
  const batas = c.createDynamicsCompressor();
  induk.gain.value = 0.8;
  induk.connect(batas).connect(c.destination);

  // Suara yang terus-menerus lewat simpul ini, supaya bisa dibisukan di pangkalan
  const terus = c.createGain();
  terus.connect(induk);

  const derau = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
  const d = derau.getChannelData(0);
  for (let i = 0, l = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    l = 0.6 * l + 0.4 * w;
    d[i] = l;
  }
  function putar(jenis, frek, q = 0.7) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = derau;
    s.loop = true;
    f.type = jenis;
    f.frequency.value = frek;
    f.Q.value = q;
    g.gain.value = 0;
    s.connect(f).connect(g).connect(terus);
    s.start(0, Math.random() * 2);
    return { f, g };
  }
  const ke = (p, n, t = 0.06) => p.setTargetAtTime(n, c.currentTime, t);

  // Mesin diesel: gelombang gergaji berdenyut lewat saringan rendah, ditambah ketukan
  const mesin = c.createGain(), saring = c.createBiquadFilter(), denyut = c.createGain(), ayun = c.createOscillator(), dalamAyun = c.createGain();
  saring.type = 'lowpass';
  saring.Q.value = 1.2;
  mesin.gain.value = 0;
  denyut.gain.value = 0.65;
  dalamAyun.gain.value = 0.35;
  ayun.type = 'square';
  ayun.connect(dalamAyun).connect(denyut.gain);
  const nada = [1, 2.01, 0.5, 3.02].map((r, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = i === 2 ? 'triangle' : 'sawtooth';
    g.gain.value = [0.34, 0.16, 0.42, 0.07][i];
    o.connect(g).connect(denyut);
    o.start();
    return { o, r };
  });
  ayun.start();
  denyut.connect(saring).connect(mesin).connect(terus);
  const ketuk = putar('bandpass', 1400, 2.2), knalpot = putar('lowpass', 160, 0.8);

  const hujanLuar = putar('highpass', 1900, 0.3), hujanJauh = putar('bandpass', 520, 0.4), atap = putar('bandpass', 950, 0.9);
  const ban = putar('bandpass', 1100, 0.5), decit = putar('bandpass', 1900, 14), kereta = putar('lowpass', 210, 0.9);
  const angin = putar('lowpass', 420, 0.5), deru = putar('bandpass', 300, 0.6), knalpotMotor = putar('bandpass', 420, 6);

  // Klakson dua nada
  const klakson = c.createGain(), kf = c.createBiquadFilter();
  klakson.gain.value = 0;
  kf.type = 'lowpass';
  kf.frequency.value = 2300;
  const NADA_KLAKSON = { biasa: [311, 392], kapal: [116, 155], cempreng: [880, 1108], lagu: [392, 392] };
  const LAGU = [[392, 0.13], [494, 0.13], [587, 0.13], [494, 0.13], [659, 0.3]];
  let jenisKlakson = 'biasa', klaksonDitekan = false;
  const pipa = NADA_KLAKSON.biasa.map((f) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    o.connect(kf);
    o.start();
    return o;
  });
  kf.connect(klakson).connect(induk);

  function letup(frek, q, keras, lama, jenis = 'bandpass', turun = 1) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = derau;
    f.type = jenis;
    f.frequency.setValueAtTime(frek, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(frek * turun, c.currentTime + lama);
    f.Q.value = q;
    g.gain.setValueAtTime(keras, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + lama);
    s.connect(f).connect(g).connect(induk);
    s.start(0, Math.random() * 2, lama + 0.05);
  }
  function dentum(frek, keras, lama) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(frek, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(frek * 0.4, c.currentTime + lama);
    g.gain.setValueAtTime(keras, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, c.currentTime + lama);
    o.connect(g).connect(induk);
    o.start();
    o.stop(c.currentTime + lama + 0.05);
  }

  // Koin diketuk ke tiang (minta turun) dan telapak kernet di bodi (tanda jalan)
  function koin() {
    for (const t of [0, 0.13, 0.26]) setTimeout(() => { nadaPendek(3150, 0.1, 0.07); nadaPendek(4720, 0.05, 0.05); }, t * 1000);
  }
  function tepuk() {
    for (const t of [0, 0.19]) setTimeout(() => { dentum(165, 0.34, 0.1); letup(820, 2.5, 0.22, 0.07); }, t * 1000);
  }
  function nadaPendek(frek, keras, lama) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = frek;
    g.gain.setValueAtTime(keras, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0006, c.currentTime + lama);
    o.connect(g).connect(induk);
    o.start();
    o.stop(c.currentTime + lama + 0.02);
  }

  // Klakson kendaraan lain, makin jauh makin pelan
  function klaksonLain(jauh, motor, besar) {
    const keras = 0.16 * Math.max(0, 1 - jauh / 60) ** 1.5;
    if (keras < 0.004) return;
    const nada = besar ? [262, 330] : motor ? [820] : [440, 554];
    const lama = motor ? 0.16 : 0.32, kali = Math.random() < 0.5 ? 2 : 1;
    for (let i = 0; i < kali; i++) for (const f of nada) {
      const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(), t = c.currentTime + i * (lama + 0.09);
      o.type = 'square';
      o.frequency.value = f;
      l.type = 'lowpass';
      l.frequency.value = 2400 - jauh * 25;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(keras, t + 0.015);
      g.gain.setValueAtTime(keras, t + lama);
      g.gain.linearRampToValueAtTime(0, t + lama + 0.03);
      o.connect(l).connect(g).connect(induk);
      o.start(t);
      o.stop(t + lama + 0.05);
    }
  }

  let loncengLagi = 0;
  let gigiLama = 1, remLama = 0, bisu = false, naikLama = 0;
  return {
    hidupkan: () => c.resume(),
    jeda: () => c.suspend(),
    bisukan() {
      bisu = !bisu;
      ke(induk.gain, bisu ? 0 : 0.8, 0.03);
      return bisu;
    },
    garasi: (ya) => ke(terus.gain, ya ? 0 : 1, 0.08),
    aturKlakson(id) {
      jenisKlakson = id;
      klaksonDitekan = false;
      klakson.gain.cancelScheduledValues(c.currentTime);
      klakson.gain.setTargetAtTime(0, c.currentTime, 0.01);
      for (const o of pipa) o.frequency.cancelScheduledValues(c.currentTime);
      pipa.forEach((o, i) => o.frequency.setValueAtTime(NADA_KLAKSON[id][i], c.currentTime));
    },
    klakson(ya) {
      if (jenisKlakson !== 'lagu') return ke(klakson.gain, ya ? 0.16 : 0, 0.015);
      // Lima nada dimainkan sekali tiap ditekan
      if (ya && !klaksonDitekan) {
        let t = c.currentTime;
        klakson.gain.cancelScheduledValues(t);
        for (const [f, lama] of LAGU) {
          pipa.forEach((o, i) => o.frequency.setValueAtTime(f * (i ? 1.26 : 1), t));
          klakson.gain.setTargetAtTime(0.15, t, 0.008);
          klakson.gain.setTargetAtTime(0, t + lama - 0.03, 0.01);
          t += lama;
        }
      }
      klaksonDitekan = ya;
    },
    kasir() { nadaPendek(1320, 0.09, 0.12); setTimeout(() => nadaPendek(1760, 0.09, 0.2), 80); },
    tolak() { nadaPendek(190, 0.16, 0.16); },
    bengkel() { for (const t of [0, 0.16, 0.3]) setTimeout(() => { nadaPendek(2100 + t * 900, 0.08, 0.07); letup(3200, 6, 0.16, 0.06); }, t * 1000); },
    // Lonceng perlintasan, dipanggil tiap bingkai dengan jaraknya selama palang turun
    lonceng(jauh) {
      if (jauh > 75 || c.currentTime < loncengLagi) return;
      loncengLagi = c.currentTime + 0.42;
      const k = 0.11 * (1 - jauh / 75);
      nadaPendek(1180, k, 0.3);
      nadaPendek(1770, k * 0.6, 0.22);
    },
    perbarui(b, kabin, keretaDekat, hujan, lain) {
      const f = 24 + b.putaran * 62;
      for (const n of nada) ke(n.o.frequency, f * n.r, 0.03);
      ke(ayun.frequency, f / 2, 0.03);
      ke(saring.frequency, (kabin ? 260 : 340) + b.putaran * 700 + b.gas * 420);
      ke(mesin.gain, (kabin ? 0.3 : 0.24) + b.gas * 0.14);
      ke(ketuk.f.frequency, 1100 + b.putaran * 900);
      ke(ketuk.g.gain, (kabin ? 0.02 : 0.035) + b.gas * 0.03);
      ke(knalpot.g.gain, 0.12 + b.gas * 0.28);
      const v = Math.abs(b.u);
      ke(hujanLuar.g.gain, (kabin ? 0.045 : 0.13) * hujan, 0.2);
      ke(hujanJauh.g.gain, (kabin ? 0.08 : 0.12) * hujan + 0.015, 0.2);
      ke(atap.g.gain, (kabin ? 0.3 : 0.02) * hujan * hujan, 0.2);
      // Kendaraan terdekat yang lewat
      ke(deru.g.gain, lain.kuat * (kabin ? 0.14 : 0.22), 0.12);
      ke(deru.f.frequency, 180 + lain.laju * 45);
      ke(knalpotMotor.g.gain, lain.motor * (kabin ? 0.1 : 0.17), 0.08);
      ke(knalpotMotor.f.frequency, 260 + lain.laju * 38);
      ke(ban.g.gain, Math.min(0.22, v * 0.015) * (kabin ? 0.6 : 1));
      ke(ban.f.frequency, 800 + v * 60);
      ke(angin.g.gain, Math.min(0.12, v * v * 0.0006));
      ke(decit.g.gain, Math.min(0.5, b.selip * 0.35) * Math.min(1, v / 3), 0.04);
      ke(kereta.g.gain, keretaDekat * 0.95, 0.3);
      if (b.gigi !== gigiLama) { letup(700, 1.2, 0.09, 0.09); dentum(95, 0.1, 0.12); gigiLama = b.gigi; }
      // Desis rem angin saat pedal dilepas
      if (remLama > 0.5 && b.rem < 0.35) letup(5200, 0.6, 0.13, 0.42, 'highpass');
      remLama = b.rem < 0.35 ? 0 : Math.max(remLama, b.rem);
      const guncang = Math.abs(b.lajuNaik - naikLama);
      if (guncang > 0.12) { dentum(70, Math.min(0.5, guncang * 1.4), 0.14); if (kabin) letup(2400, 3, Math.min(0.16, guncang * 0.5), 0.13); }
      naikLama = b.lajuNaik;
    },
    kejadian(e, jauh) {
      if (e.jenis === 'klaksonLain') klaksonLain(jauh, e.motor, e.bus);
      else if (e.jenis === 'tabrak' || e.jenis === 'serempet') {
        const s = Math.min(1, e.keras / 7);
        dentum(110, 0.35 + s * 0.6, 0.28);
        letup(1500, 0.7, 0.15 + s * 0.6, 0.35, 'bandpass', 0.4);
        if (s > 0.4) letup(4200, 1.5, s * 0.25, 0.5);
      } else if (e.jenis === 'kiri') koin();
      else if (e.jenis === 'kata' && e.topik === 'jalan') tepuk();
      else if (e.jenis === 'naik') dentum(120, 0.12, 0.09);
      else if (e.jenis === 'turun' && e.bayar) { nadaPendek(1860, 0.07, 0.12); setTimeout(() => nadaPendek(2480, 0.07, 0.16), 90); }
      else if (e.jenis === 'senggol') {
        const m = { motor: 520, galon: 380, kardus: 260, kursi: 900, ember: 760, kerucut: 640 }[e.benda];
        letup(m, 3, Math.min(0.5, 0.12 + e.keras * 0.05), 0.16);
        dentum(m * 0.5, Math.min(0.4, 0.08 + e.keras * 0.04), 0.1);
      }
    },
    keadaan: () => c.state,
  };
}
