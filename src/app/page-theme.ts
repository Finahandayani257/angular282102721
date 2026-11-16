type Mode = 'light' | 'dark';

/**
 * Mengatur mode terang/gelap khusus untuk satu halaman.
 * - Pertama kali dibuka: memakai defaultMode.
 * - Kalau kamu ganti mode lewat tombol di header, pilihannya diingat per halaman
 *   (dashboard dan dashboard2 punya ingatan masing-masing).
 * - Mengembalikan fungsi untuk dipanggil saat halaman ditutup, supaya halaman lain
 *   (login, admin, dll) tidak ikut berubah.
 */
export function usePageTheme(pageKey: string, defaultMode: Mode): () => void {
  const root = document.documentElement;
  const storageKey = 'lte-theme-' + pageKey;

  // simpan kondisi sebelum halaman ini dibuka
  const previousAttr = root.getAttribute('data-bs-theme');
  let previousStored: string | null = null;
  try {
    previousStored = localStorage.getItem('lte-theme');
  } catch {}

  // pilih mode: pilihan terakhir di halaman ini, atau default
  let mode: Mode = defaultMode;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') {
      mode = saved;
    }
  } catch {}

  root.setAttribute('data-bs-theme', mode);

  // kalau mode diganti lewat tombol di header, simpan untuk halaman ini saja
  const observer = new MutationObserver(() => {
    const current = root.getAttribute('data-bs-theme');
    if (current === 'light' || current === 'dark') {
      try {
        localStorage.setItem(storageKey, current);
      } catch {}
    }
  });
  observer.observe(root, { attributes: true, attributeFilter: ['data-bs-theme'] });

  // dipanggil saat halaman ditutup: kembalikan seperti semula
  return () => {
    observer.disconnect();
    if (previousAttr) {
      root.setAttribute('data-bs-theme', previousAttr);
    } else {
      root.removeAttribute('data-bs-theme');
    }
    try {
      if (previousStored === null) {
        localStorage.removeItem('lte-theme');
      } else {
        localStorage.setItem('lte-theme', previousStored);
      }
    } catch {}
  };
}