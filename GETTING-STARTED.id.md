# Panduan memulai

[English](GETTING-STARTED.md)

TrespassCheck menjawab satu pertanyaan: **bisakah satu pengguna aplikasi Anda membaca data pengguna lain?** Alat ini login sebagai dua pengguna uji, membuka data yang sama sebagai masing-masing pengguna dan sebagai tamu tanpa login, lalu melaporkan siapa yang bisa membaca apa.

Tampilan alat dan laporannya berbahasa Inggris. Istilahnya dijelaskan di bawah.

## Sebelum mulai

- Node.js 18.17 atau lebih baru dan Git, di Linux x64, macOS dengan Apple silicon, atau Windows x64.
- Aplikasi Anda berjalan di komputer sendiri atau di staging, dengan data contoh. Uji hanya aplikasi milik Anda atau yang Anda diizinkan untuk mengujinya.
- Deskripsi API dalam format OpenAPI 3 atau Swagger 2, berupa file atau alamat seperti `/docs-json`.
- Dua akun uji dengan peran yang sama. **Isi tiap akun dengan datanya sendiri**, misalnya masing-masing satu pesanan. Tanpa data, tidak ada yang bisa dibandingkan dan pemeriksaan dilaporkan belum diuji.
- Pakai izin pengguna biasa untuk kedua akun. Akun yang memang boleh melihat semua data, seperti admin atau supervisor, membuat akses yang wajar terlihat seperti kebocoran.

Selain login, hanya request GET yang dikirim. Kalau ada GET yang mengubah sesuatu di aplikasi Anda, perubahan itu tetap terjadi. Masukkan alamatnya ke `skip`.

## 1. Buat config

```bash
npx github:iqtwkl/trespasscheck-launcher init
```

Buka `trespasscheck.toml`, lalu isi:

| Pengaturan | Isinya |
|---|---|
| `base_url` | Alamat API Anda, misalnya `http://localhost:3000` |
| `openapi` | File, atau alamat di API Anda, yang berisi deskripsi OpenAPI |
| `[login]` `path`, `body` | Alamat login dan isian yang dibutuhkan |
| `token_path` | Letak token di jawaban login. Hapus baris ini kalau aplikasi memakai cookie sesi |
| `allowed_hosts` | Hanya perlu diisi kalau aplikasi tidak berjalan di localhost |

## 2. Siapkan akun uji

Username dan password dibaca dari environment variable, tidak pernah dari file config.

macOS dan Linux:

```bash
export VA_USER_A='pertama@example.test' VA_PASS_A='...'
export VA_USER_B='kedua@example.test' VA_PASS_B='...'
```

Windows PowerShell:

```powershell
$env:VA_USER_A='pertama@example.test'; $env:VA_PASS_A='...'
$env:VA_USER_B='kedua@example.test'; $env:VA_PASS_B='...'
```

## 3. Jalankan tes

```bash
npx github:iqtwkl/trespasscheck-launcher scan --live --no-repo --html report.html --output trespasscheck-report.json
```

Buka `report.html` di browser.

| Hasil | Artinya |
|---|---|
| Confirmed (terbukti) | Jawaban aplikasi membuktikan masalahnya |
| Needs review (perlu dicek) | Ada yang tampak salah, tapi hanya Anda yang tahu apakah itu disengaja |
| Not tested (belum diuji) | Tidak bisa diperiksa. Ini bukan berarti lolos |

Laporan yang bersih tidak membuktikan bahwa aplikasi Anda aman.

## 4. Tentukan data yang pribadi

Kalau pengguna kedua bisa membaca data pengguna pertama, alat ini bisa menanyakan apakah itu disengaja. Jawab di config, lalu scan lagi:

```toml
[rules]
private = ["/orders/{id}"]   # hanya pemiliknya yang boleh membaca
shared = ["/boards/{id}"]    # semua pengguna boleh membaca
```

Setelah itu, kebocoran di alamat yang pribadi dilaporkan sebagai terbukti.

## 5. Perbaiki dan uji lagi

```bash
npx github:iqtwkl/trespasscheck-launcher retest <id temuan>
```

Id tertulis di tiap temuan, misalnya `VA-1.2-9028551f`. Hasilnya `FIXED` (sudah diperbaiki), `STILL PRESENT` (masih ada), atau `COULD NOT TEST` (tidak bisa diuji).

## Periksa kode sumber juga

```bash
npx github:iqtwkl/trespasscheck-launcher scan
```

Perintah ini mencari secret, paket yang rentan atau berbahaya, dan instruksi tersembunyi di file aturan AI. **Pemakaian pertama perlu unduhan:** sekitar 220 MB, ditambah 226 MB untuk proyek npm. Setelah dibuka, datanya memakan sekitar 2 GB ruang disk. Daftar dan ukurannya ditampilkan dulu, dan tidak ada yang diunduh sebelum Anda menjawab `y`. Jika Anda menolak, scan tetap berjalan dan pemeriksaan yang membutuhkannya dilaporkan belum diuji.

Data diperbarui paling sering sekali sehari, dan Anda akan ditanya lagi setiap kali. Tambahkan `--download` untuk mengizinkan unduhan tanpa pertanyaan, misalnya di CI, atau `--offline` untuk tidak pernah mengunduh.

## Uji coba dan lisensi

Semua fitur terbuka selama 14 hari sejak scan pertama. Setelah itu `scan` dan `retest` membutuhkan lisensi. Untuk membeli, kirim email ke iqtwkl@gmail.com. Anda akan menerima file lisensi, lalu pasang dengan:

```bash
npx github:iqtwkl/trespasscheck-launcher license install my.license
npx github:iqtwkl/trespasscheck-launcher license status
```

## Privasi

Kode, akun uji, dan hasil pemeriksaan tetap di komputer Anda. Tidak ada telemetri dan tidak perlu mendaftar. Unduhan diambil dari sumber alat pemindai dan datanya.

## Kalau ada masalah

| Pesan | Yang perlu dilakukan |
|---|---|
| `environment variable VA_PASS_A is not set` | Ulangi langkah 2 di jendela terminal yang sama |
| `the 14-day trial is over` | Beli lisensi lewat iqtwkl@gmail.com, lalu pasang |
| Exit code 3 | Tidak ada yang bisa diuji. Pastikan aplikasi berjalan dan `openapi` mengarah ke tempat yang benar |
