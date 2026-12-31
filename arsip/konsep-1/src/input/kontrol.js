// Keyboard dan tombol sentuh menghasilkan keadaan yang sama: { gas, rem, kiri, kanan }.
const TOMBOL = {
  ArrowUp: 'gas', KeyW: 'gas',
  ArrowDown: 'rem', KeyS: 'rem', Space: 'rem',
  ArrowLeft: 'kiri', KeyA: 'kiri',
  ArrowRight: 'kanan', KeyD: 'kanan',
};

export function buatKontrol(wadahSentuh) {
  const ditekan = new Set(); // kode keyboard
  const jari = new Map(); // pointerId -> nama aksi
  const tombol = [...wadahSentuh.querySelectorAll('[data-aksi]')];
  const input = { gas: false, rem: false, kiri: false, kanan: false };
  let aktif = false;

  function hitung() {
    for (const aksi in input) input[aksi] = false;
    for (const kode of ditekan) input[TOMBOL[kode]] = true;
    for (const aksi of jari.values()) if (aksi) input[aksi] = true;
    for (const el of tombol) el.classList.toggle('ditekan', input[el.dataset.aksi]);
  }

  function lepasSemua() {
    ditekan.clear();
    jari.clear();
    hitung();
  }

  addEventListener('keydown', (e) => {
    if (!aktif || !TOMBOL[e.code] || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    ditekan.add(e.code);
    hitung();
  });
  addEventListener('keyup', (e) => {
    // macOS tidak mengirim keyup tombol lain selama Cmd ditahan
    if (e.key === 'Meta') ditekan.clear();
    else if (!ditekan.delete(e.code)) return;
    hitung();
  });
  addEventListener('blur', lepasSemua);

  // Jari boleh bergeser dari satu tombol ke tombol lain tanpa diangkat.
  const aksiDi = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-aksi]')?.dataset.aksi ?? null;
  wadahSentuh.addEventListener('pointerdown', (e) => {
    // Celah di antara tombol tetap dilacak, supaya jari bisa bergeser ke tombol
    const aksi = e.target.closest('[data-aksi]')?.dataset.aksi ?? null;
    if (!aktif || !e.target.closest('.kelompok')) return;
    e.preventDefault();
    wadahSentuh.setPointerCapture(e.pointerId);
    jari.set(e.pointerId, aksi);
    hitung();
  });
  wadahSentuh.addEventListener('pointermove', (e) => {
    if (!jari.has(e.pointerId)) return;
    const aksi = aksiDi(e);
    if (aksi === jari.get(e.pointerId)) return;
    jari.set(e.pointerId, aksi);
    hitung();
  });
  for (const jenis of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    wadahSentuh.addEventListener(jenis, (e) => {
      if (jari.delete(e.pointerId)) hitung();
    });
  }
  wadahSentuh.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    input,
    aktifkan(nilai) {
      aktif = nilai;
      lepasSemua();
    },
  };
}
