/* Fungsi bantu: format, harga, geo, hash, ikon. */

/* ---------- Teks & format ---------- */

/** Mencegah teks dari pengguna dibaca sebagai HTML. */
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** 2449000 -> 'Rp 2.449.000' */
function rupiah(amount) {
  const n = Math.round(amount);
  const sign = n < 0 ? '-' : '';
  return sign + 'Rp ' + Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const two = (n) => String(n).padStart(2, '0');

/** '06/11/2026 18.45' */
function dateTimeLabel(iso) {
  const d = new Date(iso);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} ${two(d.getHours())}.${two(d.getMinutes())}`;
}

/** '25/11' */
function shortDate(iso) {
  const d = new Date(iso);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
/** '25 Nov 2026' */
function dateLabel(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** 0.2245 -> '+0,22%' */
function percentLabel(value) {
  return (value > 0 ? '+' : '') + value.toFixed(2).replace('.', ',') + '%';
}

/** 2.5 -> '2,5 gram', 5 -> '5 gram' */
function gramLabel(grams) {
  const text = Number.isInteger(grams) ? String(grams) : grams.toFixed(2).replace(/0$/, '');
  return text.replace('.', ',') + ' gram';
}

/** 24K -> '99,9%', 22K -> '91,7%' */
function purityLabel(karat) {
  if (karat >= 24) return '99,9%';
  return (karat / 24 * 100).toFixed(1).replace('.', ',') + '%';
}

function decimalComma(value, digits = 1) {
  return value.toFixed(digits).replace('.', ',');
}

/** Membaca angka berat: '2,5' atau '2.5'. */
function parseGram(text) {
  const value = parseFloat(String(text).trim().replace(',', '.'));
  if (!isFinite(value) || value <= 0 || value > 1000) return null;
  return value;
}

/* ---------- Harga (sama dengan lib/utils/pricing.dart) ---------- */

const roundThousand = (value) => Math.round(value / 1000) * 1000;

function goldValue(pricePerGram, karat, weightGram) {
  return pricePerGram * (karat / 24) * weightGram;
}

function estimateBuyPrice(pricePerGram, karat, weightGram, bar) {
  const markup = bar ? BAR_MARKUP : JEWELRY_MARKUP;
  return roundThousand(goldValue(pricePerGram, karat, weightGram) * (1 + markup));
}

function estimateBuyback(pricePerGram, karat, weightGram, rate) {
  return roundThousand(goldValue(pricePerGram, karat, weightGram) * rate);
}

/* ---------- Validasi form ---------- */

const validEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v).trim());
const validPhone = (v) => /^[0-9+\-\s]{9,16}$/.test(String(v).trim());

/* ---------- Link ---------- */

function whatsappLink(message, number = STORE.whatsapp) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** 0812... -> 62812... */
function whatsappToCustomer(phone, message) {
  let digits = String(phone).replace(/[^0-9]/g, '');
  if (digits.startsWith('0')) digits = '62' + digits.slice(1);
  return whatsappLink(message, digits);
}

const mapsLink = (p) => `https://maps.google.com/?q=${p.lat},${p.lng}`;
const directionsLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
const coordinateLabel = (p) => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;

/* ---------- Geo (sama dengan lib/utils/geo.dart) ---------- */

function distanceMeters(a, b) {
  const R = 6371000;
  const rad = (d) => d * Math.PI / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function pathLength(path) {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += distanceMeters(path[i - 1], path[i]);
  return total;
}

/** Titik pada rute berdasarkan progres 0..1. */
function pointAlong(path, progress) {
  if (!path.length) return STORE.location;
  if (progress <= 0) return path[0];
  if (progress >= 1) return path[path.length - 1];
  let target = pathLength(path) * progress;
  for (let i = 1; i < path.length; i++) {
    const seg = distanceMeters(path[i - 1], path[i]);
    if (target <= seg) {
      const k = seg === 0 ? 0 : target / seg;
      const from = path[i - 1], to = path[i];
      return { lat: from.lat + (to.lat - from.lat) * k, lng: from.lng + (to.lng - from.lng) * k };
    }
    target -= seg;
  }
  return path[path.length - 1];
}

/** Indeks ruas rute yang paling dekat dengan posisi kurir. */
function nearestSegment(path, pos) {
  if (path.length < 2) return 0;
  const scale = Math.cos(pos.lat * Math.PI / 180);
  const x = (p) => p.lng * scale, y = (p) => p.lat;
  let best = 0, bestD = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const ax = x(path[i]), ay = y(path[i]), bx = x(path[i + 1]), by = y(path[i + 1]);
    const px = x(pos), py = y(pos), dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / len2));
    const cx = ax + t * dx - px, cy = ay + t * dy - py;
    const d = cx * cx + cy * cy;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function remainingOnPath(path, pos) {
  if (!path.length) return 0;
  if (path.length === 1) return distanceMeters(pos, path[0]);
  const seg = nearestSegment(path, pos);
  return distanceMeters(pos, path[seg + 1]) + pathLength(path.slice(seg + 1));
}

function travelledPath(path, pos) {
  if (!path.length) return [];
  return [...path.slice(0, nearestSegment(path, pos) + 1), pos];
}

function etaMinutes(meters) {
  return Math.max(1, Math.round(meters / (COURIER_SPEED_KMH * 1000 / 60)));
}

/** 850 -> '850 m', 2400 -> '2,4 km' */
function distanceLabel(meters) {
  return meters >= 1000 ? decimalComma(meters / 1000) + ' km' : Math.round(meters) + ' m';
}

/** Garis lengkung cadangan jika server rute tidak bisa dihubungi. */
function curvedRoute(a, b, steps = 40) {
  const mid = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
  const c = { lat: mid.lat - (b.lng - a.lng) * 0.25, lng: mid.lng + (b.lat - a.lat) * 0.25 };
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    out.push({
      lat: u * u * a.lat + 2 * u * t * c.lat + t * t * b.lat,
      lng: u * u * a.lng + 2 * u * t * c.lng + t * t * b.lng,
    });
  }
  return out;
}

/* ---------- SHA-256 (kata sandi tidak disimpan apa adanya) ---------- */

function sha256(text) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bytes = new TextEncoder().encode(text);
  const len = bytes.length;
  const size = ((len + 9 + 63) >> 6) << 6;
  const m = new Uint8Array(size);
  m.set(bytes);
  m[len] = 0x80;
  const view = new DataView(m.buffer);
  const bits = len * 8;
  view.setUint32(size - 8, Math.floor(bits / 0x100000000));
  view.setUint32(size - 4, bits >>> 0);
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < size; off += 64) {
    for (let t = 0; t < 16; t++) w[t] = view.getUint32(off + t * 4);
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

function randomSalt() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/* ---------- Ikon SVG ---------- */

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  bag: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  sort: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01M16 17h.01"/>',
  exchange: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  truck: '<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  agent: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11"/>',
  store: '<path d="M4 9 5.5 4h13L20 9M4 9h16v1.5a3 3 0 0 1-5.3 1.9 3.4 3.4 0 0 1-5.4 0A3 3 0 0 1 4 10.5zM5 13v8h14v-8M10 21v-5h4v5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bike: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h5l3-6h3M9 8h3l2 3M17 11l1 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  verified: '<path d="m12 3 2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  gps: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  up: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
  down: '<path d="m3 7 6 6 4-4 8 8M15 17h6v-6"/>',
  diamond: '<path d="M6 4h12l3 5-9 11L3 9zM3 9h18M9.5 4 12 20l2.5-16"/>',
  bar: '<path d="M3 18 6 10h12l3 8zM8 10l1-4h6l1 4"/>',
  dashboard: '<rect x="3" y="3" width="8" height="10" rx="1"/><rect x="13" y="3" width="8" height="6" rx="1"/><rect x="13" y="11" width="8" height="10" rx="1"/><rect x="3" y="15" width="8" height="6" rx="1"/>',
  box: '<path d="M3 7 12 3l9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8zM7.5 7.5h.01"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  pin: '<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8.5 19z"/><path d="M9 9.5c.5 2 2.5 4 4.5 4.5l1-1.2 1.6.7"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M15 8l2 2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

/** Ikon garis. Tambahkan class 'fill' untuk ikon penuh (hati, bintang). */
function icon(name, cls = '') {
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/** Bintang rating, mendukung setengah bintang secara visual (dibulatkan). */
function stars(rating, size = '') {
  let html = `<span class="stars ${size}" aria-label="${decimalComma(rating)} dari 5 bintang">`;
  for (let i = 1; i <= 5; i++) html += icon('star', rating >= i - 0.25 ? 'fill' : '');
  return html + '</span>';
}
