// Hicri takvim (Ümmü'l-Kurâ, tarayıcıda hazır). 2026-2027 Diyanet tarihleriyle birebir tutuyor.
const bicim = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
  day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export const destekli = bicim.resolvedOptions().calendar === 'islamic-umalqura';

const onbellek = new Map();

// 'YYYY-MM-DD' → { a: hicri ay (1-12), g: hicri gün }
export function hicri(t) {
  let h = onbellek.get(t);
  if (!h) {
    const p = Object.fromEntries(bicim.formatToParts(new Date(`${t}T00:00Z`)).map(x => [x.type, x.value]));
    h = { a: Number(p.month), g: Number(p.day) };
    onbellek.set(t, h);
  }
  return h;
}
