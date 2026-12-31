// Angka acak berbenih (mulberry32): hari yang sama selalu berisi penumpang yang sama.
export function buatAcak(benih) {
  let a = (benih * 2654435761) >>> 0;
  return function acak() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const jepit = (x, bawah, atas) => Math.min(atas, Math.max(bawah, x));
export const campur = (a, b, t) => a + (b - a) * t;
