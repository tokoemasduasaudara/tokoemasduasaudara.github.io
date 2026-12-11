/* Penyimpanan & logika data. Pengganti provider + shared_preferences di
   aplikasi Flutter: semua data tersimpan di localStorage browser ini saja.
   Untuk data lintas perangkat, ganti dengan backend (misalnya Firebase). */

/** Penyimpanan JSON. Jika browser menolak storage (misalnya di dalam frame),
    data disimpan di memori agar website tetap jalan selama tab terbuka. */
function makeStore(getStorage) {
  const memory = {};
  const storage = () => { try { return getStorage(); } catch { return null; } };
  return {
    get(key, fallback) {
      try {
        const s = storage();
        const raw = s ? s.getItem(key) : memory[key];
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return memory[key] == null ? fallback : JSON.parse(memory[key]);
      }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      memory[key] = raw;
      try { storage()?.setItem(key, raw); } catch (e) { /* tetap di memori */ }
    },
    remove(key) {
      delete memory[key];
      try { storage()?.removeItem(key); } catch (e) { /* abaikan */ }
    },
    clear() {
      for (const k of Object.keys(memory)) delete memory[k];
      try { storage()?.clear(); } catch (e) { /* abaikan */ }
    },
  };
}

const db = makeStore(() => window.localStorage);
const session = makeStore(() => window.sessionStorage);

/* ================= Akun (lib/providers/auth_provider.dart) ================= */

const Auth = {
  accounts: [],
  email: null,
  MIN_PASSWORD: 6,

  load() {
    this.accounts = db.get('ds_accounts', []);
    this.email = db.get('ds_session', null);
    if (!this.accounts.some((a) => a.role === 'admin')) {
      this.accounts.push(this._newAccount({
        email: DEFAULT_ADMIN.email, name: 'Admin Dua Saudara', phone: STORE.phone,
        password: DEFAULT_ADMIN.password, role: 'admin',
      }));
      this._save();
    }
  },

  get current() { return this.accounts.find((a) => a.email === this.email) || null; },
  get isAdmin() { return this.current?.role === 'admin'; },

  customers() {
    return this.accounts.filter((a) => a.role !== 'admin')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  register({ name, email, phone, password }) {
    const key = String(email).trim().toLowerCase();
    if (!String(name).trim()) throw new Error('Nama wajib diisi');
    if (!validEmail(key)) throw new Error('Format email tidak valid');
    if (!validPhone(phone)) throw new Error('Masukkan nomor WhatsApp yang benar');
    if (password.length < this.MIN_PASSWORD) throw new Error(`Kata sandi minimal ${this.MIN_PASSWORD} karakter`);
    if (this.accounts.some((a) => a.email === key)) throw new Error('Email sudah terdaftar, silakan masuk');
    const account = this._newAccount({ email: key, name: name.trim(), phone: phone.trim(), password, role: 'customer' });
    this.accounts.push(account);
    this._save();
    this._setSession(account.email);
    return account;
  },

  login(email, password) {
    const account = this.accounts.find((a) => a.email === String(email).trim().toLowerCase());
    // Pesan sama untuk email atau sandi salah, agar email terdaftar tidak bisa ditebak.
    if (!account || !this._matches(account, password)) throw new Error('Email atau kata sandi salah');
    this._setSession(account.email);
    return account;
  },

  logout() { this._setSession(null); },

  updateProfile(name, phone) {
    const account = this.current;
    if (!account) return;
    if (!String(name).trim()) throw new Error('Nama wajib diisi');
    if (!validPhone(phone)) throw new Error('Masukkan nomor WhatsApp yang benar');
    account.name = name.trim();
    account.phone = phone.trim();
    this._save();
  },

  changePassword(oldPassword, newPassword) {
    const account = this.current;
    if (!account) return;
    if (!this._matches(account, oldPassword)) throw new Error('Kata sandi lama salah');
    if (newPassword.length < this.MIN_PASSWORD) throw new Error(`Kata sandi baru minimal ${this.MIN_PASSWORD} karakter`);
    account.salt = randomSalt();
    account.passwordHash = sha256(`${account.salt}:${newPassword}`);
    this._save();
  },

  _newAccount({ email, name, phone, password, role }) {
    const salt = randomSalt();
    return { email, name, phone, role, salt, passwordHash: sha256(`${salt}:${password}`), createdAt: new Date().toISOString() };
  },
  _matches(account, password) { return sha256(`${account.salt}:${password}`) === account.passwordHash; },
  _setSession(email) {
    this.email = email;
    if (email) db.set('ds_session', email); else db.remove('ds_session');
  },
  _save() { db.set('ds_accounts', this.accounts); },
};

/* ================= Harga emas (lib/providers/gold_provider.dart) ================= */

const Gold = {
  quote: null,
  history: [],
  backfillDay: null,
  apiKey: '',
  loading: false,
  historyLoading: false,
  message: null,
  AUTO_MS: 6 * 3600 * 1000,
  MANUAL_MS: 3600 * 1000,
  HISTORY_DAYS: 30,
  BACKFILL_DAYS: 7,

  load() {
    this.quote = db.get('ds_gold_quote', null);
    this.history = db.get('ds_gold_history', []);
    this.backfillDay = db.get('ds_gold_backfill_day', null);
    this.apiKey = db.get('ds_goldapi_key', '');
  },

  get pricePerGram() { return this.quote ? this.quote.pricePerGram : SIMULATED_PRICE_PER_GRAM; },
  get isSimulated() { return !this.quote; },
  get hasKey() { return !!this.apiKey; },
  get canBackfill() { return this.hasKey && !this.historyLoading && this.backfillDay !== dayKey(new Date()); },

  priceOf(product) {
    return estimateBuyPrice(this.pricePerGram, product.karat, product.weightGram, isBar(product));
  },

  setApiKey(key) {
    this.apiKey = key.trim();
    db.set('ds_goldapi_key', this.apiKey);
  },

  async refresh(manual) {
    if (this.loading) return;
    if (!this.hasKey) { this.message = manual ? 'API key GoldAPI belum diatur (menu Lainnya)' : null; return; }
    const fresh = this.quote && Date.now() - Date.parse(this.quote.fetchedAt) < (manual ? this.MANUAL_MS : this.AUTO_MS);
    if (fresh) { if (manual) this.message = 'Harga masih baru, coba lagi nanti'; return; }

    this.loading = true;
    this.message = null;
    App.refresh();
    const previous = this.quote;
    try {
      const quote = await this._fetch('https://www.goldapi.io/api/XAU/IDR');
      this.quote = quote;
      this._record(quote.updatedAt, quote.pricePerGram);
      this._save();
      Notifications.priceChanged(previous, quote);
    } catch (e) {
      this.message = e.message || 'Harga emas gagal diambil';
    }
    this.loading = false;
    App.refresh();
  },

  /** Mengisi grafik dengan harga 7 hari terakhir. Hari yang sudah ada dilewati. */
  async loadRecentHistory() {
    if (!this.canBackfill) return;
    this.historyLoading = true;
    this.message = null;
    App.refresh();
    const today = new Date();
    this.backfillDay = dayKey(today);
    let failed = 0;
    for (let back = this.BACKFILL_DAYS; back >= 1; back--) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
      if (this.history.some((p) => dayKey(new Date(p.day)) === dayKey(date))) continue;
      const stamp = `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}`;
      try {
        const quote = await this._fetch(`https://www.goldapi.io/api/XAU/IDR/${stamp}`);
        this._record(date.toISOString(), quote.pricePerGram);
      } catch (e) {
        failed++;
        this.message = e.message;
        if (/kuota|tidak valid/.test(e.message)) break;
      }
    }
    if (failed > 0 && !this.message) this.message = 'Sebagian riwayat harga tidak tersedia';
    this._save();
    this.historyLoading = false;
    App.refresh();
  },

  async _fetch(url) {
    let response;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      response = await fetch(url, {
        headers: { 'x-access-token': this.apiKey, Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'Koneksi ke GoldAPI terlalu lama' : 'Tidak bisa terhubung ke GoldAPI');
    } finally {
      clearTimeout(timer);
    }
    if (response.status === 401) throw new Error('API key GoldAPI tidak valid');
    if (response.status === 403) throw new Error('API key ditolak atau kuota bulanan GoldAPI habis');
    if (response.status === 429) throw new Error('Terlalu banyak permintaan ke GoldAPI');
    if (!response.ok) throw new Error(`GoldAPI sedang bermasalah (kode ${response.status})`);
    let json;
    try { json = await response.json(); } catch { throw new Error('Format data GoldAPI tidak dikenali'); }
    if (json.currency !== 'IDR') throw new Error('GoldAPI tidak mengirim harga rupiah');
    const gram = json.price_per_unit?.gram ?? json.price_gram_24k ?? json.price / 31.1035;
    const now = new Date().toISOString();
    return {
      pricePerGram: gram,
      changePercent: typeof json.chp === 'number' ? json.chp : (json.change_percent ?? null),
      updatedAt: json.timestamp ? new Date(json.timestamp * 1000).toISOString() : now,
      fetchedAt: now,
    };
  },

  _record(time, price) {
    const d = new Date(time);
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    this.history = this.history.filter((p) => dayKey(new Date(p.day)) !== dayKey(day));
    this.history.push({ day: day.toISOString(), price });
    this.history.sort((a, b) => a.day.localeCompare(b.day));
    if (this.history.length > this.HISTORY_DAYS) this.history = this.history.slice(-this.HISTORY_DAYS);
  },

  _save() {
    if (this.quote) db.set('ds_gold_quote', this.quote);
    db.set('ds_gold_history', this.history);
    if (this.backfillDay) db.set('ds_gold_backfill_day', this.backfillDay);
  },
};

function dayKey(d) { return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }

/* ================= Keranjang, favorit, stok ================= */

const Cart = {
  items: {},
  load() {
    const saved = db.get('ds_cart', {});
    this.items = {};
    for (const [id, qty] of Object.entries(saved)) {
      if (productById(id) && Number.isInteger(qty) && qty > 0) this.items[id] = qty;
    }
  },
  get count() { return Object.values(this.items).reduce((s, q) => s + q, 0); },
  get isEmpty() { return Object.keys(this.items).length === 0; },
  /** Harga dihitung saat dibaca, agar selalu mengikuti harga emas terbaru. */
  lines() {
    return Object.entries(this.items).map(([id, quantity]) => {
      const product = productById(id);
      const unitPrice = Gold.priceOf(product);
      return { product, quantity, unitPrice, total: unitPrice * quantity };
    });
  },
  subtotal() { return this.lines().reduce((s, l) => s + l.total, 0); },
  change(id, delta) {
    const qty = (this.items[id] || 0) + delta;
    if (qty < 1) delete this.items[id]; else this.items[id] = Math.min(qty, 99);
    db.set('ds_cart', this.items);
  },
  clear() { this.items = {}; db.set('ds_cart', this.items); },
};

const Wishlist = {
  ids: [],
  load() { this.ids = db.get('ds_wishlist', []).filter((id) => productById(id)); },
  get items() { return this.ids.map(productById).filter(Boolean); },
  get count() { return this.ids.length; },
  has(id) { return this.ids.includes(id); },
  /** true jika produk sekarang menjadi favorit. */
  toggle(id) {
    const added = !this.has(id);
    this.ids = added ? [id, ...this.ids] : this.ids.filter((x) => x !== id);
    db.set('ds_wishlist', this.ids);
    return added;
  },
};

const Stock = {
  soldOut: [],
  load() { this.soldOut = db.get('ds_out_of_stock', []); },
  isAvailable(id) { return !this.soldOut.includes(id); },
  get soldOutCount() { return this.soldOut.length; },
  setAvailable(id, available) {
    this.soldOut = available ? this.soldOut.filter((x) => x !== id) : [...new Set([...this.soldOut, id])];
    db.set('ds_out_of_stock', this.soldOut);
  },
};

/* ================= Ulasan (lib/providers/review_provider.dart) ================= */

const Reviews = {
  list: [],
  load() { this.list = db.get('ds_reviews', []); },
  get count() { return this.list.length; },
  get average() { return this.list.length ? this.list.reduce((s, r) => s + r.rating, 0) / this.list.length : 0; },
  /** Indeks 0 = bintang 1. */
  get distribution() {
    const out = [0, 0, 0, 0, 0];
    this.list.forEach((r) => out[r.rating - 1]++);
    return out;
  },
  add(name, rating, comment) {
    this.list.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim(), rating: Math.min(5, Math.max(1, rating)), comment: comment.trim(),
      date: new Date().toISOString(),
    });
    db.set('ds_reviews', this.list);
  },
  remove(id) {
    this.list = this.list.filter((r) => r.id !== id);
    db.set('ds_reviews', this.list);
  },
};

/* ================= Notifikasi (lib/providers/notification_provider.dart) ================= */

const NOTIF_TYPES = {
  price: { label: 'Harga emas', note: 'Saat harga emas berubah', icon: 'up' },
  product: { label: 'Produk baru', note: 'Saat ada koleksi baru', icon: 'diamond' },
  order: { label: 'Status pesanan & kurir', note: 'Saat pesanan diproses atau kurir berangkat', icon: 'truck' },
};

const Notifications = {
  items: [],
  enabled: { price: true, product: true, order: true },
  MAX: 50,

  load() {
    this.items = db.get('ds_notifications', []);
    this.enabled = { ...this.enabled, ...db.get('ds_notification_settings', {}) };
  },
  get unreadCount() { return this.items.filter((n) => !n.read).length; },

  push(type, title, body) {
    if (!this.enabled[type]) return;
    this.items.unshift({ type, title, body, time: new Date().toISOString(), read: false });
    this.items = this.items.slice(0, this.MAX);
    db.set('ds_notifications', this.items);
    App.toast(title);
    // Notifikasi sistem, jika pengguna mengizinkan.
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      try { new Notification(title, { body, icon: 'favicon.png' }); } catch (e) { /* abaikan */ }
    }
  },
  setEnabled(type, value) {
    this.enabled[type] = value;
    db.set('ds_notification_settings', this.enabled);
  },
  markAllRead() {
    this.items.forEach((n) => { n.read = true; });
    db.set('ds_notifications', this.items);
  },
  clear() { this.items = []; db.set('ds_notifications', this.items); },

  priceChanged(previous, current) {
    const price = `${rupiah(current.pricePerGram)}/gram`;
    if (!previous) { this.push('price', 'Harga emas hari ini', `Emas 24K: ${price}`); return; }
    const diff = current.pricePerGram - previous.pricePerGram;
    if (Math.abs(diff) < 1) return;
    const percent = Math.abs(diff / previous.pricePerGram * 100).toFixed(2).replace('.', ',');
    this.push('price', `Harga emas ${diff > 0 ? 'naik' : 'turun'} ${percent}%`, `Emas 24K sekarang ${price}`);
  },

  announceNewProducts() {
    const announced = new Set(db.get('ds_announced_products', []));
    const fresh = PRODUCTS.filter((p) => p.isNew && !announced.has(p.id));
    fresh.forEach((p) => {
      this.push('product', `Produk baru: ${p.name}`, `${p.description} Lihat di katalog Dua Saudara.`);
      announced.add(p.id);
    });
    if (fresh.length) db.set('ds_announced_products', [...announced]);
  },

  orderStatusChanged(order) {
    const c = order.courier;
    const body = isOnTheWay(order) && c
      ? `Kurir ${c.name} (${c.vehicle} · ${c.plate}) sedang menuju alamat Anda.`
      : orderStatus(order).info;
    // Hanya pemilik pesanan yang menerima notifikasi status.
    if (Auth.current && Auth.current.email === order.customerEmail) {
      this.push('order', `${order.id}: ${orderStatus(order).label}`, body);
    }
  },
};

/* ================= Pesanan (lib/models/order.dart + order_provider.dart) ================= */

const isCourier = (o) => o.shipping.method === 'courier';
const orderSteps = (o) => (isCourier(o) ? COURIER_STEPS : PICKUP_STEPS);
const orderStatus = (o) => orderSteps(o)[o.statusIndex];
const isFinished = (o) => o.statusIndex >= orderSteps(o).length - 1;
const isOnTheWay = (o) => isCourier(o) && o.statusIndex === 3;
const shippingFee = (o) => (isCourier(o) ? COURIER_FEE : 0);
const orderTotal = (o) => o.subtotal + shippingFee(o);
const destinationOf = (o) => (o.shipping.lat != null ? { lat: o.shipping.lat, lng: o.shipping.lng } : null);
const isTrackable = (o) => isCourier(o) && !!destinationOf(o);
const paymentLabel = (o) => (o.payment === 'transfer' ? 'Transfer Bank' : 'Bayar di toko');
const itemCount = (o) => o.lines.reduce((s, l) => s + l.quantity, 0);

function orderWhatsappMessage(o) {
  const items = o.lines.map((l) => `- ${l.name} x${l.quantity}`).join('\n');
  const delivery = isCourier(o) ? `Dikirim ke: ${o.shipping.address}` : 'Ambil di toko';
  const dest = destinationOf(o);
  const location = dest ? `\nLokasi: ${mapsLink(dest)}` : '';
  const note = o.shipping.note ? `\nCatatan: ${o.shipping.note}` : '';
  return `Halo Dua Saudara, saya ${o.shipping.name}.\nPesanan ${o.id}:\n${items}\n${delivery}${location}${note}\nTotal ${rupiah(orderTotal(o))} (${paymentLabel(o)}).`;
}

const Orders = {
  list: [],
  live: {},        // posisi GPS kurir per pesanan (dari Mode Kurir)
  sharingId: null, // pesanan yang lokasinya sedang dibagikan dari tab ini
  watchId: null,

  load() {
    this.list = db.get('ds_orders', []);
    this.live = db.get('ds_live', {});
  },

  byId(id) {
    const key = String(id).trim().toUpperCase();
    return this.list.find((o) => o.id.toUpperCase() === key) || null;
  },
  ordersFor(email) { return email ? this.list.filter((o) => o.customerEmail === email) : []; },
  activeCountFor(email) { return this.ordersFor(email).filter((o) => !isFinished(o)).length; },
  get activeCount() { return this.list.filter((o) => !isFinished(o)).length; },
  get paidRevenue() { return this.list.filter((o) => o.statusIndex >= 1).reduce((s, o) => s + orderTotal(o), 0); },
  activeCourierOrders(email) {
    return this.list.filter((o) => isCourier(o) && !isFinished(o) && (email == null || o.customerEmail === email));
  },

  newId() {
    const digits = String(Date.now());
    return 'DS-' + digits.slice(-7);
  },

  place({ shipping, payment }) {
    const now = new Date().toISOString();
    const order = {
      id: this.newId(),
      lines: Cart.lines().map((l) => ({ id: l.product.id, name: l.product.name, quantity: l.quantity, unitPrice: l.unitPrice })),
      subtotal: Cart.subtotal(),
      shipping,
      payment,
      createdAt: now,
      statusIndex: 0,
      statusAt: now,
      courier: shipping.method === 'courier' ? COURIERS[Math.floor(Math.random() * COURIERS.length)] : null,
      customerEmail: Auth.current?.email || null,
      simulating: false,
    };
    this.list.unshift(order);
    this._save();
    return order;
  },

  setStatus(id, index) {
    const order = this.byId(id);
    if (!order) return;
    const target = Math.max(0, Math.min(index, orderSteps(order).length - 1));
    if (target === order.statusIndex) return;
    order.statusIndex = target;
    order.statusAt = new Date().toISOString();
    if (isFinished(order)) {
      order.simulating = false;
      if (this.sharingId === order.id) this.stopSharing();
    }
    this._save();
    Notifications.orderStatusChanged(order);
  },

  advance(id) {
    const order = this.byId(id);
    if (order) this.setStatus(order.id, order.statusIndex + 1);
  },

  /** Status berjalan otomatis sampai selesai (simulasi, seperti panel di website). */
  startSimulation(id) {
    const order = this.byId(id);
    if (!order || isFinished(order) || order.simulating) return;
    order.simulating = true;
    this._save();
    this.advance(id);
  },

  /** Progres perjalanan simulasi 0..1, dihitung dari waktu kurir berangkat. */
  travelProgress(order) {
    if (!isOnTheWay(order)) return isFinished(order) ? 1 : 0;
    return Math.min(1, Math.max(0, (Date.now() - Date.parse(order.statusAt)) / TRAVEL_TIME_MS));
  },

  /** Dipanggil tiap detik: memajukan status simulasi dan perjalanan kurir. */
  tick() {
    let changed = false;
    const sharing = db.get('ds_sharing', null);
    for (const order of [...this.list]) {
      if (isFinished(order)) continue;
      if (sharing === order.id) continue; // Mode Kurir aktif: status mengikuti kurir
      const travelling = isOnTheWay(order) && isTrackable(order);
      if (!order.simulating && !travelling) continue;
      const wait = travelling ? TRAVEL_TIME_MS : SIMULATION_STEP_MS;
      if (Date.now() - Date.parse(order.statusAt) >= wait) {
        this.advance(order.id);
        changed = true;
      }
    }
    return changed;
  },

  /* ----- Mode Kurir: GPS sungguhan dari browser ----- */

  startSharing(id, onError) {
    const order = this.byId(id);
    if (!order || isFinished(order)) return;
    if (!('geolocation' in navigator)) { onError('Browser ini tidak mendukung GPS'); return; }
    this.stopSharing();
    this.sharingId = order.id;
    db.set('ds_sharing', order.id);
    if (order.statusIndex < 3) this.setStatus(order.id, 3);
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        this.live[order.id] = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy, time: new Date().toISOString() };
        db.set('ds_live', this.live);
        App.refresh({ live: true });
      },
      (err) => {
        onError(err.code === 1 ? 'Izin lokasi ditolak' : 'Lokasi GPS tidak bisa dibaca');
        this.stopSharing();
        App.refresh();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  },

  stopSharing() {
    if (this.watchId != null) navigator.geolocation.clearWatch(this.watchId);
    this.watchId = null;
    this.sharingId = null;
    db.remove('ds_sharing');
  },

  markArrived(id) {
    const order = this.byId(id);
    if (!order) return;
    if (this.sharingId === order.id) this.stopSharing();
    const dest = destinationOf(order);
    if (dest) {
      this.live[order.id] = { ...dest, accuracy: 0, time: new Date().toISOString() };
      db.set('ds_live', this.live);
    }
    this.setStatus(order.id, orderSteps(order).length - 1);
  },

  remove(id) {
    if (this.sharingId === id) this.stopSharing();
    this.list = this.list.filter((o) => o.id !== id);
    this._save();
  },

  _save() { db.set('ds_orders', this.list); },
};

/* ================= Rute jalan (lib/services/routing_service.dart) ================= */

const Routing = {
  cache: {},
  /** Rute jalan dari OSRM publik; jika gagal, garis lengkung cadangan. */
  async route(from, to) {
    const key = `${coordinateLabel(from)}>${coordinateLabel(to)}`;
    if (this.cache[key]) return this.cache[key];
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        const coords = json.routes?.[0]?.geometry?.coordinates;
        if (coords && coords.length > 1) {
          const result = { path: coords.map(([lng, lat]) => ({ lat, lng })), road: true };
          this.cache[key] = result;
          return result;
        }
      }
    } catch (e) {
      console.warn('Rute jalan tidak bisa diambil:', e);
    }
    return { path: curvedRoute(from, to), road: false };
  },
};

function loadAll() {
  Auth.load();
  Gold.load();
  Cart.load();
  Wishlist.load();
  Stock.load();
  Reviews.load();
  Notifications.load();
  Orders.load();
}
