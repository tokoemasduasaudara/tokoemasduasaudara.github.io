# Website Toko Emas Dua Saudara

Versi web (HTML, CSS, JavaScript biasa) dari aplikasi Flutter di folder `lib/`.
Tidak perlu build: buka `index.html` di browser.

## Cara membuka

- Klik dua kali `index.html`, atau
- jalankan server lokal agar GPS & notifikasi browser lebih lancar:
  `py -m http.server 8000` di folder ini, lalu buka http://localhost:8000

Akun admin bawaan: `admin@duasaudara.com` / `admin123` (ganti setelah masuk).

## Isi folder

| File | Isi | Padanan di Flutter |
|---|---|---|
| `index.html` | Kerangka halaman | `main.dart` |
| `style.css` | Tema hitam-emas & krem | `theme.dart` |
| `js/data.js` | Produk, kurir, status pesanan | `data/products.dart`, `models/order.dart` |
| `js/utils.js` | Format rupiah, rumus harga, jarak, SHA-256, ikon | `utils/` |
| `js/store.js` | Akun, keranjang, favorit, pesanan, ulasan, notifikasi, harga emas | `providers/`, `services/` |
| `js/views.js` | Halaman pelanggan | `screens/`, `widgets/` |
| `js/admin.js` | Halaman admin | `screens/admin/` |
| `js/assistant.js` | Asisten belanja (offline) | `agent/shop_agent.dart` |
| `js/app.js` | Router, tombol, form, simulasi | `main_shell.dart` |
| `images/` | Foto produk | `assets/images/` |

## Catatan prototype

- Semua data (akun, pesanan, ulasan) tersimpan di **localStorage browser ini**,
  sama seperti shared_preferences di HP. Untuk data lintas perangkat, pakai backend (misalnya Firebase).
- Harga memakai **simulasi** sampai API key GoldAPI diisi di menu *Lainnya → Pengaturan*.
  Key hanya disimpan di browser; jangan menaruhnya di kode website publik.
- **Asisten** di web menjawab dengan aturan kata kunci, bukan Claude AI, karena API key
  akan terlihat siapa pun di website statis. Untuk AI sungguhan, panggil Claude lewat server/proxy toko.
- Peta memakai Leaflet + OpenStreetMap dan rute dari OSRM publik (butuh internet).
- **Mode kurir**: buka halaman lacak di tab lain untuk melihat posisi GPS kurir bergerak.
