/* Router, navigasi, aksi tombol, dan form. */

const CUSTOMER_TABS = [
  ['home', 'home', 'Beranda', '#beranda'],
  ['catalog', 'grid', 'Produk', '#produk'],
  ['cart', 'bag', 'Keranjang', '#keranjang'],
  ['orders', 'receipt', 'Pesanan', '#pesanan'],
  ['more', 'menu', 'Lainnya', '#lainnya'],
];

const ADMIN_TABS = [
  ['a-home', 'dashboard', 'Dasbor', '#admin'],
  ['a-orders', 'receipt', 'Pesanan', '#admin-pesanan'],
  ['a-products', 'box', 'Produk', '#admin-produk'],
  ['a-reviews', 'star', 'Ulasan', '#admin-ulasan'],
  ['a-account', 'user', 'Akun', '#admin-akun'],
];

const CUSTOMER_ROUTES = [
  [/^#beranda$/, viewHome],
  [/^#produk$/, viewCatalog],
  [/^#produk-(\w+)$/, viewProduct],
  [/^#keranjang$/, viewCart],
  [/^#checkout-data$/, viewShipping],
  [/^#checkout-bayar$/, viewPayment],
  [/^#sukses-([\w-]+)$/, viewSuccess],
  [/^#pesanan$/, viewOrders],
  [/^#pesanan-([\w-]+)$/, (id) => viewOrder(id, false)],
  [/^#lainnya$/, viewMore],
  [/^#kalkulator$/, () => viewCalculator('beli')],
  [/^#kalkulator-jual$/, () => viewCalculator('jual')],
  [/^#ulasan$/, viewReviews],
  [/^#favorit$/, viewWishlist],
  [/^#notifikasi$/, viewNotifications],
  [/^#tentang$/, viewAbout],
  [/^#kontak$/, viewContact],
  [/^#akun$/, () => viewAccount('#lainnya')],
  [/^#kurir$/, viewCourier],
  [/^#asisten$/, viewAssistant],
];

const ADMIN_ROUTES = [
  [/^#admin$/, viewAdminDashboard],
  [/^#admin-pesanan$/, viewAdminOrders],
  [/^#admin-pesanan-([\w-]+)$/, (id) => viewOrder(id, true)],
  [/^#admin-produk$/, viewAdminProducts],
  [/^#admin-ulasan$/, viewAdminReviews],
  [/^#admin-akun$/, viewAdminAccount],
  [/^#kurir$/, viewCourier],
  [/^#tentang$/, viewAbout],
  [/^#kontak$/, viewContact],
];

const App = {
  view: null,
  mapRef: null,
  lastHash: '',

  start() {
    loadAll();
    window.addEventListener('hashchange', () => this.render());
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    window.addEventListener('storage', onStorage);
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => drawGoldChart(document.getElementById('gold-chart')), 200);
    });
    setInterval(tick, 1000);
    this.render();
    if (Auth.current) this.afterLogin();
  },

  afterLogin() {
    if (!Auth.isAdmin) Notifications.announceNewProducts();
    Gold.refresh(false);
    this.renderChrome();
  },

  go(hash) {
    if (location.hash === hash) this.render(); else location.hash = hash;
  },

  render() {
    const hash = location.hash || '';
    const account = Auth.current;
    let target = null;

    // Penentu halaman pertama: masuk, pelanggan, atau admin (AuthGate).
    if (!account) {
      if (hash !== '#daftar' && hash !== '#masuk') return this.go('#masuk');
      target = hash === '#daftar' ? viewRegister() : viewLogin();
    } else {
      const routes = account.role === 'admin' ? ADMIN_ROUTES : CUSTOMER_ROUTES;
      const home = account.role === 'admin' ? '#admin' : '#beranda';
      for (const [re, fn] of routes) {
        const m = hash.match(re);
        if (m) { target = fn(...m.slice(1)); break; }
      }
      if (!target) return this.go(home);
    }
    if (target.redirect) return this.go(target.redirect);

    // Bersihkan peta halaman sebelumnya.
    if (this.mapRef) { this.mapRef.remove(); this.mapRef = null; }
    Tracking.map = null; Tracking.courier = null; Tracking.path = null; Tracking.order = null;

    const changedPage = hash !== this.lastHash;
    this.lastHash = hash;
    this.view = target;
    const main = document.getElementById('app');
    main.className = `theme-${target.theme || 'dark'}`;
    document.body.dataset.theme = target.theme || 'dark';
    document.body.classList.toggle('bare', !!target.bare);
    document.title = `${target.title} · Toko Emas Dua Saudara`;
    main.innerHTML = target.html;
    this.renderChrome();
    if (changedPage) {
      window.scrollTo(0, 0);
      if (hash.startsWith('#produk-')) UI.detailQty = 1;
    }
    if (target.mount) target.mount();
  },

  /** Render ulang halaman yang sama tanpa mengganggu pengguna yang sedang mengetik. */
  refresh(opts = {}) {
    if (!this.view) return;
    const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)
      && document.getElementById('app').contains(document.activeElement);
    if (opts.live && this.view.live && Tracking.courier) { updateTracking(); this.renderChrome(); return; }
    if (typing) { this.renderChrome(); return; }
    const y = window.scrollY;
    this.lastHash = location.hash;
    this.render();
    window.scrollTo(0, y);
  },

  renderChrome() {
    const account = Auth.current;
    const top = document.getElementById('topbar');
    const bottom = document.getElementById('bottomnav');
    const fab = document.getElementById('fab');
    if (!account) { top.innerHTML = ''; bottom.innerHTML = ''; fab.hidden = true; return; }

    const admin = account.role === 'admin';
    const tabs = admin ? ADMIN_TABS : CUSTOMER_TABS;
    const badges = admin
      ? { 'a-orders': Orders.activeCount }
      : { cart: Cart.count, orders: Orders.activeCountFor(account.email) };
    const current = this.view?.tab;
    const link = ([key, ic, label, to], cls) => `<a href="${to}" class="${cls} ${current === key ? 'on' : ''}" ${current === key ? 'aria-current="page"' : ''}>
      <span class="ic-wrap">${icon(ic)}${badges[key] ? `<span class="count">${badges[key]}</span>` : ''}</span><span>${label}</span></a>`;

    top.innerHTML = `<div class="page topbar-inner">
      <a class="brand-mark" href="${admin ? '#admin' : '#beranda'}"><b>DUA SAUDARA</b><small>${admin ? 'ADMIN TOKO' : 'TOKO EMAS'}</small></a>
      <nav class="topnav" aria-label="Menu">${tabs.map((t) => link(t, 'topnav-link')).join('')}</nav>
      <div class="top-actions">
        ${admin ? '' : `<a class="icon-btn" href="#favorit" title="Favorit">${icon('heart')}${Wishlist.count ? `<span class="count">${Wishlist.count}</span>` : ''}</a>
        <a class="icon-btn" href="#notifikasi" title="Notifikasi">${icon('bell')}${Notifications.unreadCount ? `<span class="count">${Notifications.unreadCount}</span>` : ''}</a>`}
        <a class="icon-btn" href="${admin ? '#admin-akun' : '#akun'}" title="${esc(account.name)}">${icon('user')}</a>
      </div></div>`;
    bottom.innerHTML = tabs.map((t) => link(t, 'bn-link')).join('');
    fab.hidden = admin || location.hash === '#asisten';
    fab.innerHTML = icon('agent');
  },

  toast(text, action) {
    const el = document.getElementById('toast');
    el.innerHTML = `<span>${esc(text)}</span>${action ? `<a href="${action.to}">${action.label}</a>` : ''}`;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  },

  confirm(title, body, ok = 'Ya') {
    const el = document.getElementById('dialog');
    el.innerHTML = `<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
      <h3 id="dlg-title">${title}</h3><p>${body}</p>
      <div class="btn-row end"><button type="button" class="btn btn-text" data-dlg="0">Batal</button>
      <button type="button" class="btn btn-gold btn-sm" data-dlg="1">${ok}</button></div></div>`;
    el.hidden = false;
    el.querySelector('[data-dlg="1"]').focus();
    return new Promise((resolve) => {
      const onKey = (e) => { if (e.key === 'Escape') close(false); };
      const close = (value) => { el.hidden = true; el.innerHTML = ''; el.onclick = null; document.removeEventListener('keydown', onKey); resolve(value); };
      document.addEventListener('keydown', onKey);
      el.onclick = (e) => {
        const b = e.target.closest('[data-dlg]');
        if (b) close(b.dataset.dlg === '1');
        else if (e.target === el) close(false);
      };
    });
  },
};

/* ---------------- Aksi klik ---------------- */

function addToCart(id, qty = 1) {
  const p = productById(id);
  if (!p) return;
  if (!Stock.isAvailable(id)) { App.toast(`${p.name} sedang habis`); return; }
  Cart.change(id, qty);
  App.renderChrome();
  App.toast(`✓ ${p.name} masuk keranjang`, { label: 'LIHAT', to: '#keranjang' });
}

const ACTIONS = {
  go: (el) => App.go(el.dataset.to),
  add: (el) => addToCart(el.dataset.id, Number(el.dataset.qty || 1)),
  'buy-now': (el) => { Cart.change(el.dataset.id, UI.detailQty); App.go('#keranjang'); },
  qty: (el) => { UI.detailQty = Math.max(1, Math.min(99, UI.detailQty + Number(el.dataset.d))); App.refresh(); },
  fav: (el) => {
    const p = productById(el.dataset.id);
    const added = Wishlist.toggle(p.id);
    App.toast(added ? `♥ ${p.name} disimpan ke favorit` : `${p.name} dihapus dari favorit`);
    if (location.hash === '#favorit') App.refresh();
    else {
      document.querySelectorAll(`.fav[data-id="${p.id}"]`).forEach((b) => {
        b.classList.toggle('active', added);
        b.setAttribute('aria-pressed', added);
        b.innerHTML = icon('heart', added ? 'fill' : '');
      });
      App.renderChrome();
    }
  },
  cat: (el) => {
    UI.category = el.dataset.cat;
    document.querySelectorAll('.chip[data-cat]').forEach((c) => c.classList.toggle('on', c.dataset.cat === UI.category));
    document.getElementById('product-grid').innerHTML = productGrid();
  },
  'cart-change': (el) => { Cart.change(el.dataset.id, Number(el.dataset.d)); App.refresh(); },
  'cart-clear': async () => {
    if (await App.confirm('Kosongkan keranjang?', 'Semua produk di keranjang akan dihapus.', 'Kosongkan')) { Cart.clear(); App.refresh(); }
  },
  'ship-method': (el) => { Checkout.update({ method: el.dataset.v }); App.refresh(); },
  'gps-pick': () => {
    if (!('geolocation' in navigator)) { App.toast('Browser ini tidak mendukung GPS'); return; }
    UI.gpsBusy = true;
    App.refresh();
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        UI.gpsBusy = false;
        setPickPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        App.refresh();
      },
      (err) => {
        UI.gpsBusy = false;
        App.toast(err.code === 1 ? 'Izin lokasi ditolak' : 'Lokasi GPS tidak bisa dibaca');
        App.refresh();
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  },
  'pay-method': (el) => { Checkout.update({ payment: el.dataset.v }); App.refresh(); },
  'place-order': () => {
    const d = Checkout.get();
    const courier = d.method === 'courier';
    const shipping = {
      name: d.name, phone: d.phone, email: d.email, method: d.method,
      address: courier ? d.address : '', note: d.note,
      ...(courier && d.lat != null ? { lat: d.lat, lng: d.lng } : {}),
    };
    const order = Orders.place({ shipping, payment: courier ? 'transfer' : d.payment });
    Cart.clear();
    Checkout.clear();
    App.go(`#sukses-${order.id}`);
  },
  advance: (el) => { Orders.advance(el.dataset.id); App.refresh(); },
  simulate: (el) => { Orders.startSimulation(el.dataset.id); App.refresh(); },
  'set-status': (el) => { Orders.setStatus(el.dataset.id, Number(el.dataset.i)); App.refresh(); },
  'order-remove': async (el) => {
    if (await App.confirm('Hapus pesanan?', `Pesanan ${esc(el.dataset.id)} akan dihapus permanen.`, 'Hapus')) {
      Orders.remove(el.dataset.id);
      App.go('#admin-pesanan');
    }
  },
  'admin-filter': (el) => { UI.adminFilter = el.dataset.v; App.refresh(); },
  'review-remove': async (el) => {
    const r = Reviews.list.find((x) => x.id === el.dataset.id);
    if (r && await App.confirm('Hapus ulasan?', `Ulasan dari ${esc(r.name)} akan dihapus permanen.`, 'Hapus')) { Reviews.remove(r.id); App.refresh(); }
  },
  rate: (el) => {
    UI.reviewRating = Number(el.dataset.v);
    document.querySelectorAll('[data-act="rate"]').forEach((b) => {
      const on = Number(b.dataset.v) <= UI.reviewRating;
      b.classList.toggle('on', on);
      b.innerHTML = icon('star', on ? 'fill' : '');
    });
  },
  'calc-type': (el) => { UI.calc.sell.type = el.dataset.v; App.refresh(); },
  'calc-bar': (el) => { UI.calc.buy.bar = el.dataset.v === '1'; App.refresh(); },
  'calc-karat': (el) => {
    const sell = location.hash.endsWith('-jual');
    (sell ? UI.calc.sell : UI.calc.buy).karat = Number(el.dataset.v);
    App.refresh();
  },
  'gold-refresh': () => Gold.refresh(true).then(() => App.refresh()),
  'gold-history': () => Gold.loadRecentHistory(),
  'gold-key-clear': () => { Gold.setApiKey(''); Gold.message = null; App.toast('API key dihapus, harga kembali ke simulasi'); App.refresh(); },
  'notif-read': () => { Notifications.markAllRead(); App.refresh(); },
  'notif-clear': async () => { if (await App.confirm('Hapus semua notifikasi?', 'Kotak masuk akan dikosongkan.', 'Hapus')) { Notifications.clear(); App.refresh(); } },
  'notif-permission': () => Notification.requestPermission().then(() => App.refresh()),
  logout: async () => {
    if (await App.confirm('Keluar dari akun?', 'Anda perlu masuk lagi untuk belanja dan melihat pesanan.', 'Keluar')) {
      Orders.stopSharing();
      Auth.logout();
      session.clear();
      App.go('#masuk');
    }
  },
  'share-start': () => {
    const id = document.getElementById('courier-order')?.value;
    if (!id) return;
    UI.courierMsg = '';
    Orders.startSharing(id, (msg) => { UI.courierMsg = 'GPS gagal: ' + msg; App.refresh(); });
    App.refresh();
  },
  'share-stop': () => { Orders.stopSharing(); App.refresh(); },
  arrived: () => {
    const id = Orders.sharingId || document.getElementById('courier-order')?.value;
    if (!id) return;
    Orders.markArrived(id);
    App.toast('Pesanan ditandai sudah tiba');
    App.refresh();
  },
  'courier-open': () => {
    const id = Orders.sharingId || document.getElementById('courier-order')?.value;
    if (id) App.go(Auth.isAdmin ? `#admin-pesanan-${id}` : `#pesanan-${id}`);
  },
  'chat-reset': () => { Chat.reset(); App.refresh(); },
  'chat-suggest': (el) => { sendChat(el.textContent); App.refresh(); },
};

function onClick(e) {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el);
}

/* ---------------- Form ---------------- */

function formError(form, message, key = null) {
  const el = key ? form.querySelector(`[data-error="${key}"]`) : form.querySelector('.form-error');
  if (el) el.textContent = message || '';
}

const FORMS = {
  login(form, data) {
    try {
      Auth.login(data.email, data.password);
      App.afterLogin();
      App.go(Auth.isAdmin ? '#admin' : '#beranda');
    } catch (err) { formError(form, err.message); }
  },
  register(form, data) {
    if (data.password !== data.password2) return formError(form, 'Kata sandi tidak sama');
    try {
      Auth.register(data);
      App.afterLogin();
      App.toast(`Selamat datang, ${data.name.trim()}!`);
      App.go('#beranda');
    } catch (err) { formError(form, err.message); }
  },
  shipping(form, data) {
    const d = Checkout.draft();
    if (!data.name.trim()) return formError(form, 'Nama lengkap wajib diisi');
    if (!validPhone(data.phone)) return formError(form, 'Masukkan nomor WhatsApp yang benar');
    if (data.email.trim() && !validEmail(data.email)) return formError(form, 'Masukkan email yang benar');
    if (d.method === 'courier') {
      if (!String(data.address || '').trim()) return formError(form, 'Alamat lengkap wajib diisi');
      if (d.lat == null) return formError(form, 'Pilih titik lokasi pengiriman di peta / pakai GPS');
    }
    Checkout.update({
      name: data.name.trim(), phone: data.phone.trim(), email: data.email.trim(),
      address: String(data.address || '').trim(), note: data.note.trim(),
    });
    App.go('#checkout-bayar');
  },
  track(form, data) {
    const o = Orders.byId(data.id || '');
    // Pesanan akun lain tidak boleh dibuka dari sini.
    if (!o || o.customerEmail !== Auth.current?.email) { App.toast('Nomor pesanan tidak ditemukan'); return; }
    App.go(`#pesanan-${o.id}`);
  },
  review(form, data) {
    if (!UI.reviewRating) return formError(form, 'Pilih jumlah bintang');
    if (!data.name.trim()) return formError(form, 'Nama wajib diisi');
    if (data.comment.trim().length < 5) return formError(form, 'Tulis minimal 5 karakter');
    Reviews.add(data.name, UI.reviewRating, data.comment);
    UI.reviewRating = 0;
    App.toast('Terima kasih atas ulasan Anda!');
    App.refresh();
  },
  contact(form, data) {
    if (!data.name.trim() || !data.message.trim()) return formError(form, 'Nama dan pesan wajib diisi');
    if (!validEmail(data.email)) return formError(form, 'Masukkan email yang benar');
    formError(form, '');
    // Link biasa, karena window.open sering diblokir browser.
    const link = whatsappLink(`Halo Dua Saudara, saya ${data.name.trim()} (${data.email.trim()}).\n${data.message.trim()}`);
    form.querySelector('#contact-send').innerHTML = `<a class="btn btn-gold btn-block" href="${esc(link)}" target="_blank" rel="noopener">${icon('whatsapp')} Lanjut kirim lewat WhatsApp</a>
      <small class="muted">Pesan sudah disiapkan. Tekan tombol di atas lalu kirim dari WhatsApp.</small>`;
  },
  profile(form, data) {
    try {
      Auth.updateProfile(data.name, data.phone);
      App.toast('Profil disimpan');
      App.refresh();
    } catch (err) { formError(form, err.message, 'profile'); }
  },
  password(form, data) {
    if (data.new1 !== data.new2) return formError(form, 'Kata sandi baru tidak sama', 'password');
    try {
      Auth.changePassword(data.old, data.new1);
      form.reset();
      formError(form, '', 'password');
      App.toast('Kata sandi diganti');
    } catch (err) { formError(form, err.message, 'password'); }
  },
  goldkey(form, data) {
    Gold.setApiKey(data.key || '');
    Gold.quote = null; // paksa ambil harga baru
    App.toast(Gold.hasKey ? 'API key disimpan, memperbarui harga...' : 'API key dikosongkan');
    Gold.refresh(true).then(() => App.refresh());
  },
  chat(form, data) {
    sendChat(data.text || '');
    App.refresh();
    document.querySelector('.chat-form input')?.focus();
  },
};

function onSubmit(e) {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  FORMS[form.dataset.form]?.(form, data);
}

/* ---------------- Input langsung ---------------- */

function onInput(e) {
  const el = e.target;
  const kind = el.dataset.input;
  if (kind === 'search') {
    UI.query = el.value;
    document.getElementById('product-grid').innerHTML = productGrid();
  } else if (kind === 'ship') {
    Checkout.update({ [el.name]: el.value });
  } else if (kind === 'calc-weight') {
    const sell = el.dataset.tab === 'sell';
    (sell ? UI.calc.sell : UI.calc.buy).weight = el.value.replace(/[^0-9.,]/g, '');
    document.getElementById('calc-error').textContent = parseGram(el.value) ? '' : 'Isi berat 0,01 - 1000 gram';
    document.getElementById('calc-result').innerHTML = calcResult(sell);
  }
}

function onChange(e) {
  const el = e.target;
  const kind = el.dataset.change;
  if (kind === 'sort') {
    UI.sort = el.value;
    document.getElementById('product-grid').innerHTML = productGrid();
  } else if (kind === 'stock') {
    Stock.setAvailable(el.dataset.id, el.checked);
    App.refresh();
  } else if (kind === 'notif-type') {
    Notifications.setEnabled(el.dataset.type, el.checked);
  }
}

/* ---------------- Waktu & sinkron antartab ---------------- */

function tick() {
  if (!Auth.current) return;
  const changed = Orders.tick();
  if (changed) App.refresh();
  else if (App.view?.live) updateTracking();
}

/** Tab lain (misalnya Mode Kurir) mengubah data: muat ulang lalu tampilkan. */
function onStorage(e) {
  if (!e.key || !e.key.startsWith('ds_')) return;
  const sessionChanged = e.key === 'ds_session';
  loadAll();
  if (sessionChanged) { App.go(Auth.current ? (Auth.isAdmin ? '#admin' : '#beranda') : '#masuk'); return; }
  App.refresh({ live: e.key === 'ds_live' });
}

App.start();
