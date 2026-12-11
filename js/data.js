/* Data toko: sama dengan lib/data/products.dart dan lib/models/order.dart. */

const STORE = {
  name: 'Toko Emas Dua Saudara',
  city: 'Lubuk Basung, Sumatera Barat',
  market: 'Pasar Inpres Padang Baru Lubuk Basung',
  hours: 'Senin - Minggu, 08.00 - 17.00 WIB',
  whatsapp: '6285274672791',
  phone: '085274672791',
  phoneLabel: '0852-7467-2791',
  email: 'tokoemasduasaudara254@gmail.com',
  bank: 'Bank BRI 0667-0101-8219-504 a.n. Toko Emas Dua Saudara',
  // Koordinat perkiraan toko. Ganti dengan titik toko yang sebenarnya.
  location: { lat: -0.3093, lng: 100.0413 },
};

const CATEGORIES = ['Semua', 'Cincin', 'Kalung', 'Gelang', 'Anting', 'Logam Mulia'];

const ANTAM_CERT = 'Sertifikat Antam (CertiEye)';
const STORE_LETTER = 'Surat emas toko: berat & kadar';

/* Harga tidak disimpan di sini: dihitung dari harga emas terbaru (lihat utils.js). */
const PRODUCTS = [
  { id: 'p1', name: 'Cincin Emas 22K', category: 'Cincin', image: 'cincin-ukir.jpg', weightGram: 2.35, karat: 22, certificate: STORE_LETTER, featured: true,
    description: 'Cincin emas 22 karat dengan motif ukir klasik. Cocok untuk hadiah maupun koleksi pribadi.' },
  { id: 'p2', name: 'Gelang Rantai Emas', category: 'Gelang', image: 'gelang-rantai.jpg', weightGram: 4.1, karat: 22, certificate: STORE_LETTER, featured: true,
    description: 'Gelang rantai model kait yang elegan dan nyaman dipakai sehari-hari.' },
  { id: 'p3', name: 'Kalung Liontin Ukir', category: 'Kalung', image: 'kalung-liontin.jpg', weightGram: 5.2, karat: 22, certificate: STORE_LETTER, featured: true,
    description: 'Kalung dengan liontin bulat bermotif ukiran halus.' },
  { id: 'p4', name: 'Cincin Permata', category: 'Cincin', image: 'cincin-permata.jpg', weightGram: 3.0, karat: 18, certificate: STORE_LETTER, featured: true,
    description: 'Cincin emas 18 karat dengan mata permata, pilihan tepat untuk lamaran.' },
  { id: 'p5', name: 'Cincin Polos Klasik', category: 'Cincin', image: 'cincin-polos.jpg', weightGram: 2.0, karat: 22, certificate: STORE_LETTER,
    description: 'Cincin polos dengan sentuhan ukir tipis di sisi, model timeless.' },
  { id: 'p6', name: 'Anting Tetes', category: 'Anting', image: 'anting-tetes.jpg', weightGram: 1.8, karat: 22, certificate: STORE_LETTER,
    description: 'Anting model tetes air dengan detail filigree.' },
  { id: 'p7', name: 'Gelang Anyam', category: 'Gelang', image: 'gelang-anyam.jpg', weightGram: 3.6, karat: 22, certificate: STORE_LETTER,
    description: 'Gelang anyam ringan dengan kilau emas yang lembut.' },
  { id: 'p8', name: 'Kalung Liontin Bulat', category: 'Kalung', image: 'kalung-bulat.jpg', weightGram: 4.5, karat: 22, certificate: STORE_LETTER,
    description: 'Kalung tipis dengan liontin bulat berukir.' },
  { id: 'p9', name: 'Emas Antam 1 gram', category: 'Logam Mulia', image: 'antam1.jpg', weightGram: 1, karat: 24, certificate: ANTAM_CERT,
    description: 'Logam mulia Antam 1 gram bersertifikat, cocok untuk investasi.' },
  { id: 'p10', name: 'Emas Antam 5 gram', category: 'Logam Mulia', image: 'antam.jpg', weightGram: 5, karat: 24, certificate: ANTAM_CERT,
    description: 'Logam mulia Antam 5 gram bersertifikat.' },
  { id: 'p11', name: 'Emas Antam 10 gram', category: 'Logam Mulia', image: 'antam.jpg', weightGram: 10, karat: 24, certificate: ANTAM_CERT, isNew: true,
    description: 'Logam mulia Antam 10 gram bersertifikat.' },
];

const FALLBACK_IMAGE = { Cincin: 'cincin-emas.jpg', Kalung: 'kalung-emas.jpg', Gelang: 'gelang-emas.jpg', Anting: 'anting-emas.jpg' };

function productById(id) {
  return PRODUCTS.find((p) => p.id === id) || null;
}
function isBar(p) { return p.category === 'Logam Mulia'; }
function fallbackImage(p) { return FALLBACK_IMAGE[p.category] || 'antam.jpg'; }

/* Pengiriman, kurir, dan status pesanan */
const COURIER_FEE = 30000;

const COURIERS = [
  { name: 'Rahmat Hidayat', plate: 'BA 4521 KL', phone: '0812-6600-1122', vehicle: 'Honda Vario' },
  { name: 'Andi Saputra', plate: 'BA 3318 ZB', phone: '0813-7711-4455', vehicle: 'Yamaha NMAX' },
];

const COURIER_STEPS = [
  { label: 'Pesanan dibuat', info: 'Menunggu pembayaran' },
  { label: 'Pembayaran dikonfirmasi', info: 'Toko memverifikasi pembayaran' },
  { label: 'Pesanan dikemas', info: 'Perhiasan dikemas & disegel' },
  { label: 'Dalam perjalanan', info: 'Kurir menuju alamat Anda' },
  { label: 'Pesanan diterima', info: 'Pesanan telah sampai' },
];

const PICKUP_STEPS = [
  { label: 'Pesanan dibuat', info: 'Menunggu pembayaran' },
  { label: 'Pembayaran dikonfirmasi', info: 'Toko memverifikasi pembayaran' },
  { label: 'Siap diambil', info: 'Silakan ambil di toko' },
  { label: 'Selesai', info: 'Pesanan telah diambil' },
];

/* Markup toko & buyback: asumsi simulasi, sama dengan lib/utils/pricing.dart. */
const BAR_MARKUP = 0.05;
const JEWELRY_MARKUP = 0.12;
const SIMULATED_PRICE_PER_GRAM = 2449000 / (1 + BAR_MARKUP);
const KARAT_OPTIONS = [24, 22, 18, 16];
const BUYBACK_TYPES = [
  { id: 'bar', label: 'Batangan bersertifikat', rate: 0.95 },
  { id: 'jewelryWithLetter', label: 'Perhiasan dengan surat', rate: 0.90 },
  { id: 'jewelryNoLetter', label: 'Perhiasan tanpa surat', rate: 0.85 },
];

/* Akun admin bawaan (prototype). Segera ganti kata sandinya setelah masuk. */
const DEFAULT_ADMIN = { email: 'admin@duasaudara.com', password: 'admin123' };

/* Waktu simulasi: jeda antarstatus dan lama perjalanan kurir. */
const SIMULATION_STEP_MS = 8000;
const TRAVEL_TIME_MS = 90000;
const COURIER_SPEED_KMH = 25;
