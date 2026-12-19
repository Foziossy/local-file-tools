# Local File Tools — Kompres & Konversi PDF/JPG

Aplikasi web **100% client-side** untuk:

- Kompres gambar (JPG/PNG/WebP) dengan target ukuran maksimal
- Konversi PDF → JPG (per halaman, unduh ZIP atau single)
- Konversi gambar → PDF (multi gambar jadi 1 PDF)
- Gabung (Merge) beberapa PDF
- Kompres PDF dengan target ukuran maksimal (rasterisasi ke JPG)

**Semua proses berjalan di browser Anda.** File tidak pernah diunggah ke server mana pun. Privasi 100% terjaga.

## Cara Menjalankan Lokal

### Cara Termudah (Tanpa Install Apapun)

1. Download atau clone folder ini.
2. Buka file `index.html` langsung di browser (Chrome, Firefox, Edge, Safari).
3. Selesai. Semua fitur langsung bisa dipakai.

> Catatan: Karena library dimuat dari CDN, pastikan ada koneksi internet saat pertama kali membuka. Setelah itu, sebagian besar tetap bekerja.

### Cara dengan Local Server (Opsional, lebih stabil)

Jika browser memblokir beberapa fitur karena file:// protocol:

```bash
# Dengan Python
python -m http.server 8000

# Atau dengan Node.js (npx)
npx serve .
```

Lalu buka http://localhost:8000

## Fitur Detail

| Fitur | Keterangan | Pengaturan Ukuran |
|-------|------------|-------------------|
| Kompres Gambar | Menggunakan `browser-image-compression` | Target MB + kualitas + max dimensi |
| PDF ke JPG | Render dengan PDF.js, output JPG | Kualitas + skala resolusi |
| Gambar ke PDF | Embed dengan pdf-lib | Opsional kompres dulu |
| Gabung PDF | Copy pages dengan pdf-lib (lossless) | - |
| Kompres PDF | Raster ke canvas → JPG → rebuild PDF | Target MB + skala + kualitas (otomatis turun sampai mendekati target) |

**Catatan Kompres PDF:**  
Karena dikonversi ke gambar, teks tidak lagi selectable (menjadi raster). Cocok untuk scan/dokumen gambar. Untuk dokumen teks murni, pengurangan ukuran mungkin tidak besar.

## Deploy ke GitHub Pages

1. Buat repository baru di GitHub.
2. Push semua file (`index.html`, `style.css`, `app.js`, `README.md`) ke branch `main` atau `gh-pages`.
3. Pergi ke **Settings → Pages**.
4. Source: Deploy from a branch → pilih `main` / `root` atau `gh-pages`.
5. Setelah beberapa menit, situs live di `https://username.github.io/nama-repo/`.

## Deploy ke Vercel

1. Push ke GitHub (seperti di atas).
2. Login ke [vercel.com](https://vercel.com).
3. **Add New Project** → Import repository GitHub Anda.
4. Framework Preset: **Other** (karena static HTML).
5. Deploy.

Vercel akan memberikan URL seperti `https://nama-proyek.vercel.app`.

Karena 100% static (tidak ada backend), deploy sangat cepat dan gratis.

## Teknologi yang Digunakan

- [pdf-lib](https://pdf-lib.js.org/) — manipulasi & pembuatan PDF
- [PDF.js](https://mozilla.github.io/pdf.js/) — render PDF ke canvas
- [browser-image-compression](https://github.com/Donaldcwl/browser-image-compression) — kompres gambar
- [JSZip](https://stuk.github.io/jszip/) + [FileSaver.js](https://github.com/eligrey/FileSaver.js) — unduh ZIP & file

## Lisensi

Bebas digunakan untuk keperluan pribadi maupun komersial. Tidak ada tracking, tidak ada backend.

---

**Tips:**  
Untuk hasil terbaik pada kompres PDF yang besar, mulai dengan skala 1.0–1.5 dan target ukuran yang realistis. Proses berjalan di perangkat Anda, jadi file sangat besar mungkin butuh waktu dan RAM yang cukup.
