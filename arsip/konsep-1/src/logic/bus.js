import { jepit, campur } from './acak.js';

export function buatBus(s, d) {
  return {
    s, d,
    psi: 0, // sudut bus terhadap arah jalan, positif ke kiri
    v: 0,
    setir: 0, // lengkung jalur bus (1 / radius), positif ke kiri
    gas: 0, rem: 0, // kedalaman pedal 0..1
    aMaju: 0, aSamping: 0, // percepatan yang dirasakan penumpang
    gesek: false,
  };
}

const geser = (nilai, tujuan, langkah) =>
  nilai < tujuan ? Math.min(tujuan, nilai + langkah) : Math.max(tujuan, nilai - langkah);

const sela = {};

export function jarakTrotoar(bus, k) {
  return k.jalan.setengahLebar - k.bus.lebar / 2 - bus.d;
}

// input: { gas, rem, kiri, kanan } bernilai benar/salah
export function majukanBus(bus, input, rute, k, dt, ditahan = false) {
  const b = k.bus;
  const tekanRem = input.rem;
  const tekanGas = input.gas && !tekanRem;

  if (ditahan) {
    bus.gas = 0;
    bus.rem = 0;
    bus.v = 0;
    bus.setir = 0;
    bus.aMaju = 0;
    bus.aSamping = 0;
    bus.gesek = false;
    return;
  }

  bus.gas = geser(bus.gas, tekanGas ? 1 : 0, dt / (tekanGas ? b.pedalGasNaik : b.pedalGasTurun));
  bus.rem = geser(bus.rem, tekanRem ? 1 : 0, dt / (tekanRem ? b.pedalRemNaik : b.pedalRemTurun));

  // Maju
  const tarikan = bus.gas * Math.min(b.tarikan, b.daya / Math.max(bus.v, 1));
  const hambatan = b.hambatanTetap + b.hambatanAngin * bus.v * bus.v + (bus.gesek ? b.gesekTrotoar : 0);
  const pengereman = bus.rem * b.remMaks * campur(b.remPalingLunak, 1, jepit(bus.v / b.lembutBerhenti, 0, 1));
  const vLama = bus.v;
  bus.v = Math.max(0, bus.v + (tarikan - hambatan - pengereman) * dt);
  bus.aMaju = (bus.v - vLama) / dt;

  // Setir
  const arahSetir = (input.kiri ? 1 : 0) - (input.kanan ? 1 : 0);
  const batas = Math.min(b.setirMaks, b.sampingMaks / Math.max(1, bus.v * bus.v));
  const tujuan = arahSetir * batas;
  const membesar = arahSetir !== 0 && Math.abs(tujuan) > Math.abs(bus.setir) && tujuan * bus.setir >= 0;
  bus.setir = geser(bus.setir, tujuan, (batas * dt) / (membesar ? b.setirNaik : b.setirTurun));

  // Gerak di sepanjang jalan yang melengkung
  const { kappa } = rute.titik(bus.s, sela);
  const majuJalan = (bus.v * Math.cos(bus.psi)) / (1 - kappa * bus.d);
  const psiLama = bus.psi;
  bus.s += majuJalan * dt;
  bus.d += bus.v * Math.sin(bus.psi) * dt;
  bus.psi = jepit(bus.psi + (bus.v * bus.setir - kappa * majuJalan) * dt, -0.6, 0.6);

  // Trotoar: bodi tidak bisa keluar jalan, hanya menggesek dan diluruskan kembali
  const ruang = k.jalan.setengahLebar - (b.lebar / 2) * Math.cos(bus.psi) - (b.panjang / 2) * Math.abs(Math.sin(bus.psi));
  bus.gesek = false;
  if (Math.abs(bus.d) > ruang) {
    const sisi = Math.sign(bus.d);
    bus.d = sisi * ruang;
    bus.gesek = bus.v > 0.5;
    if (bus.v > 0) bus.psi *= Math.exp(-b.lurusTrotoar * dt);
  }

  // Dihitung dari arah sebenarnya, jadi benturan trotoar juga terasa
  bus.aSamping = jepit(bus.v * ((bus.psi - psiLama) / dt + kappa * majuJalan), -9, 9);
}
