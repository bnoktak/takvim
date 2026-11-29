// Arka uç: veriyi tarayıcının kendi deposunda (localStorage) saklar.
// Arayüz: { oku(), yaz(veri), yedekle?(eskiVeri), dinle?(cb) }
const ANAHTAR = 'takvim-veri';

export function yerelArka(depolama = globalThis.localStorage) {
  return {
    oku() {
      const m = depolama.getItem(ANAHTAR);
      return m ? JSON.parse(m) : null;
    },
    yaz(veri) {
      depolama.setItem(ANAHTAR, JSON.stringify(veri));
    },
    // Biçim değişmeden önce eski veri ayrı anahtara kopyalanır (varsa üzerine yazılmaz).
    yedekle(eski) {
      const k = `${ANAHTAR}-yedek-surum${eski.surum || 1}`;
      if (depolama.getItem(k) == null) depolama.setItem(k, JSON.stringify(eski));
    },
  };
}
