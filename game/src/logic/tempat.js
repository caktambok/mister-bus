// Tempat yang dikenal penumpang. `label`: letak namanya di peta kecil. `ngetem`: orang terus berdatangan selama bus menunggu di situ.
const TEMPAT = [
  { nama: 'Pasar', label: 'kanan', x: -104, z: -66, ngetem: true },
  { nama: 'Stasiun', label: 'kanan', x: 2, z: 0, ngetem: true },
  { nama: 'Pangkalan', label: 'kiri', x: 20, z: -182 },
  { nama: 'Puskesmas', label: 'bawah', x: 0, z: -116 },
  { nama: 'Sekolah', label: 'kanan', x: -108, z: 112 },
  { nama: 'Gudang', label: 'bawah', x: -180, z: 112 },
  { nama: 'Kelurahan', label: 'atas', x: -150, z: 38 },
  { nama: 'Kos Kenari', label: 'bawah', x: -66, z: 41 },
  { nama: 'Bengkel', label: 'kanan', x: -66, z: 170 },
  { nama: 'Lapangan', label: 'kiri', x: 88, z: -146 },
  // Kota yang diperluas. Urutan di atas jangan diubah: simpanan pemain menyebut tempat dengan nomornya.
  { nama: 'Terminal', label: 'kanan', x: -300, z: 47, ngetem: true },
  { nama: 'Plaza', label: 'kiri', x: 181, z: -48, ngetem: true },
  { nama: 'Kampung Melati', label: 'atas', x: -250, z: -179 },
  { nama: 'Posyandu', label: 'bawah', x: -258, z: -90 },
  { nama: 'Kolam Pancing', label: 'kanan', x: -309, z: 134 },
  { nama: 'Pabrik', label: 'bawah', x: -178, z: 243 },
  { nama: 'Taman Kota', label: 'kanan', x: 110, z: 65 },
  { nama: 'Rumah Sakit', label: 'kiri', x: 222, z: 84 },
  { nama: 'Pom Bensin', label: 'bawah', x: 150, z: 193, pom: true },
];

export function buatTempat(blok) {
  return TEMPAT.map((t) => {
    const j = blok.jalanTerdekat(t.x, t.z, blok.jalanDalam);
    return { nama: t.nama, label: t.label, ngetem: !!t.ngetem, pom: !!t.pom, x: j.x, z: j.z, arah: j.arah, jalan: j.jalan };
  });
}
