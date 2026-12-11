/* Tampilan pelanggan. Setiap view mengembalikan:
   { title, html, theme: 'dark' | 'light', tab, mount() } */

/* Status tampilan yang tidak perlu disimpan permanen. */
const UI = {
  query: '',
  category: 'Semua',
  sort: 'none',
  detailQty: 1,
  calc: {
    buy: { weight: '1', karat: 24, bar: false },
    sell: { weight: '1', karat: 24, type: 'jewelryWithLetter' },
  },
  reviewRating: 0,
  adminFilter: 'active',
  gpsBusy: false,
  courierMsg: '',
};

/* ---------------- Komponen kecil ---------------- */

function imgFallback(img, fallback) {
  if (fallback && !img.dataset.tried) {
    img.dataset.tried = '1';
    img.src = 'images/' + fallback;
  } else {
    img.remove();
  }
}

function productImage(p, cls = '') {
  return `<div class="pimg ${cls}">${icon(isBar(p) ? 'bar' : 'diamond', 'pimg-ic')}
    <img src="images/${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" onerror="imgFallback(this,'${fallbackImage(p)}')"></div>`;
}

function photo(file, fallback, alt, cls = '') {
  return `<div class="pimg ${cls}">${icon('store', 'pimg-ic')}
    <img src="images/${file}" alt="${esc(alt)}" loading="lazy" onerror="imgFallback(this,'${fallback}')"></div>`;
}

function priceText(p, cls = '') {
  return `<span class="price ${cls}">${rupiah(Gold.priceOf(p))}</span>`;
}

function weightLabel(p) { return gramLabel(p.weightGram); }

function favButton(p, onImage = true) {
  const on = Wishlist.has(p.id);
  return `<button type="button" class="fav ${onImage ? 'on-image' : ''} ${on ? 'active' : ''}" data-act="fav" data-id="${p.id}"
    title="${on ? 'Hapus dari favorit' : 'Simpan ke favorit'}" aria-pressed="${on}">${icon('heart', on ? 'fill' : '')}</button>`;
}

function productCard(p) {
  const available = Stock.isAvailable(p.id);
  const badge = !available ? 'STOK HABIS' : p.isNew ? 'BARU' : p.featured ? 'POPULER' : '';
  return `<article class="pcard">
    <a href="#produk-${p.id}" class="pcard-img">${productImage(p)}${badge ? `<span class="badge">${badge}</span>` : ''}</a>
    ${favButton(p)}
    <div class="pcard-body">
      <a href="#produk-${p.id}" class="pcard-name">${esc(p.name)}</a>
      <div class="pcard-meta">${p.karat}K · ${weightLabel(p)}</div>
      ${priceText(p)}
      <button type="button" class="btn btn-dark btn-sm btn-block" data-act="add" data-id="${p.id}" ${available ? '' : 'disabled'}>
        ${available ? '+ Keranjang' : 'Stok habis'}</button>
    </div>
  </article>`;
}

function emptyState(ic, title, message, action, to) {
  return `<div class="empty">${icon(ic)}
    <h2>${title}</h2><p>${message}</p>
    ${action ? `<a class="btn btn-gold" href="${to}">${action}</a>` : ''}</div>`;
}

function sectionTitle(text, action, to) {
  return `<div class="section-title"><h2>${text}</h2>${action ? `<a class="link" href="${to}">${action} →</a>` : ''}</div>`;
}

function pageHead(title, back = null, eyebrow = '') {
  return `<div class="page-head">
    ${back ? `<a class="back" href="${back}">${icon('back')} Kembali</a>` : ''}
    ${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}
    <h1>${title}</h1></div>`;
}

function stepHeader(current) {
  const labels = ['Keranjang', 'Data', 'Pembayaran', 'Selesai'];
  return `<ol class="stepper">${labels.map((label, i) => `
    <li class="${i < current ? 'done' : ''} ${i === current - 1 ? 'now' : ''}">
      <span class="dot">${i < current - 1 ? icon('check') : i + 1}</span><span class="lbl">${label}</span></li>`).join('')}</ol>`;
}

function optionTile(title, subtitle, selected, attrs, disabled = false) {
  return `<button type="button" class="option ${selected ? 'selected' : ''}" ${attrs} ${disabled ? 'disabled' : ''} aria-pressed="${selected}">
    <span class="radio"></span><span><b>${title}</b><small>${subtitle}</small></span></button>`;
}

function summaryRow(label, value, bold = false) {
  return `<div class="summary-row ${bold ? 'bold' : ''}"><span>${label}</span><span>${value}</span></div>`;
}

function statusPill(text) { return `<span class="pill">${esc(text)}</span>`; }

function footer() {
  return `<footer class="footer"><div class="page footer-grid">
    <div><div class="brand-mark"><b>DUA SAUDARA</b><small>TOKO EMAS</small></div>
      <p>Perhiasan emas & logam mulia bersertifikat di ${STORE.city}.</p></div>
    <div><h4>Toko</h4><p>${STORE.market}<br>${STORE.hours}</p></div>
    <div><h4>Kontak</h4><p><a href="tel:${STORE.phone}">${STORE.phoneLabel}</a><br>
      <a href="mailto:${STORE.email}">${STORE.email}</a></p></div>
  </div><p class="copy">© ${new Date().getFullYear()} Toko Emas Dua Saudara · Prototype, harga & rekening adalah simulasi.</p></footer>`;
}

/* ---------------- Masuk & daftar ---------------- */

function authShell(inner) {
  return `<div class="auth"><div class="auth-card">
    <div class="brand-mark big"><b>DUA SAUDARA</b><small>TOKO EMAS</small></div>${inner}</div></div>`;
}

function viewLogin() {
  return {
    title: 'Masuk', theme: 'dark', bare: true,
    html: authShell(`
      <h1>Masuk</h1><p class="muted">Masuk untuk belanja, melacak pesanan, dan menyimpan favorit.</p>
      <form data-form="login" class="form" novalidate>
        <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>Kata sandi</span><input name="password" type="password" autocomplete="current-password" required></label>
        <p class="form-error" id="form-error" role="alert"></p>
        <button class="btn btn-gold btn-block" type="submit">MASUK</button>
      </form>
      <p class="center muted">Belum punya akun? <a class="link" href="#daftar">Daftar</a></p>
      <div class="admin-hint"><b>AKUN ADMIN (PROTOTYPE)</b>
        <code>Email: ${DEFAULT_ADMIN.email}<br>Sandi: ${DEFAULT_ADMIN.password}</code>
        <small>Ganti kata sandi admin setelah masuk. Akun tersimpan di browser ini saja.</small></div>`),
  };
}

function viewRegister() {
  return {
    title: 'Daftar akun', theme: 'dark', bare: true,
    html: authShell(`
      <h1>Daftar akun</h1><p class="muted">Buat akun pelanggan untuk mulai belanja.</p>
      <form data-form="register" class="form" novalidate>
        <label class="field"><span>Nama lengkap</span><input name="name" autocomplete="name" required></label>
        <label class="field"><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label class="field"><span>No. WhatsApp</span><input name="phone" type="tel" placeholder="08xxxxxxxxxx" autocomplete="tel" required></label>
        <label class="field"><span>Kata sandi</span><input name="password" type="password" autocomplete="new-password" minlength="6" required></label>
        <label class="field"><span>Ulangi kata sandi</span><input name="password2" type="password" autocomplete="new-password" required></label>
        <p class="form-error" id="form-error" role="alert"></p>
        <button class="btn btn-gold btn-block" type="submit">DAFTAR</button>
      </form>
      <p class="center muted">Sudah punya akun? <a class="link" href="#masuk">Masuk</a></p>`),
  };
}

/* ---------------- Beranda ---------------- */

function goldPricePanel() {
  const q = Gold.quote;
  const change = q?.changePercent;
  const rows = [1, 5, 10].map((w) => `<div class="pp-row"><span>${w} gr</span>
    <b>${rupiah(estimateBuyPrice(Gold.pricePerGram, 24, w, true))}</b></div>`).join('');
  return `<div class="price-panel">
    <div class="pp-head"><span>Harga Emas Hari Ini</span>${statusPill(q ? 'GOLDAPI' : 'SIMULASI')}</div>
    <div class="pp-price"><b>${Gold.loading && !q ? 'Memuat...' : rupiah(Gold.pricePerGram)}</b><small>/gram 24K</small></div>
    ${change != null ? `<div class="pp-change ${change >= 0 ? 'up' : 'down'}">${icon(change >= 0 ? 'up' : 'down')} ${percentLabel(change)} hari ini</div>` : ''}
    <div class="pp-sub">Perkiraan harga Antam di toko</div>${rows}
    <p class="pp-note">${q ? `Data GoldAPI, ${dateTimeLabel(q.updatedAt)}` : 'Harga simulasi. Harga dapat berubah sewaktu-waktu.'}</p>
    ${Gold.message ? `<p class="pp-msg">${esc(Gold.message)}</p>` : ''}
    <button type="button" class="btn btn-text btn-sm" data-act="gold-refresh" ${Gold.loading ? 'disabled' : ''}>
      ${icon('refresh')} ${Gold.loading ? 'Memperbarui...' : 'Perbarui harga'}</button>
  </div>`;
}

function goldChartCard() {
  const pts = Gold.history;
  let body;
  if (pts.length >= 2) {
    const prices = pts.map((p) => p.price);
    body = `<div class="chart" id="gold-chart" role="img" aria-label="Grafik harga emas 24K per gram"></div>
      <p class="chart-note">Terendah ${rupiah(Math.min(...prices))} · Tertinggi ${rupiah(Math.max(...prices))} · Sumber: GoldAPI</p>
      <details class="chart-table"><summary>Lihat tabel</summary><table>
        <thead><tr><th>Tanggal</th><th>Harga / gram</th></tr></thead>
        <tbody>${pts.slice().reverse().map((p) => `<tr><td>${dateLabel(p.day)}</td><td>${rupiah(p.price)}</td></tr>`).join('')}</tbody>
      </table></details>`;
  } else {
    body = `<p class="muted small">Grafik terisi otomatis setiap harga diperbarui (paling sering tiap 6 jam).
      ${Gold.hasKey ? '' : 'Isi API key GoldAPI di menu <a class="link" href="#lainnya">Lainnya</a> agar grafik bisa terisi.'}</p>`;
  }
  return `<section class="panel chart-card">
    <div class="eyebrow">Grafik harga emas</div>
    <h3>Emas 24K per gram${pts.length ? ` · ${pts.length} hari tercatat` : ''}</h3>
    ${body}
    ${Gold.canBackfill ? `<button type="button" class="btn btn-outline btn-sm" data-act="gold-history">${icon('refresh')} Muat 7 hari terakhir</button>` : ''}
    ${Gold.historyLoading ? '<p class="muted small">Memuat riwayat...</p>' : ''}
  </section>`;
}

function viewHome() {
  const featured = PRODUCTS.filter((p) => p.featured);
  const fresh = PRODUCTS.filter((p) => p.isNew);
  const features = [
    ['search', 'CARI CEPAT', 'Temukan produk emas sesuai kebutuhan Anda'],
    ['tag', 'HARGA TERBUKA', 'Informasi harga jelas dan selalu terbaru'],
    ['lock', 'PESAN PRAKTIS', 'Proses pemesanan mudah dan aman'],
  ];
  const quick = [
    ['calc', 'Kalkulator', '#kalkulator'],
    ['exchange', 'Jual kembali', '#kalkulator-jual'],
    ['truck', 'Pesanan', '#pesanan'],
    ['star', 'Ulasan', '#ulasan'],
  ];
  const reviewLine = Reviews.count === 0
    ? '<p class="muted">Belum ada ulasan. Bagikan pengalaman belanja Anda.</p>'
    : `<div class="rating-line"><b>${decimalComma(Reviews.average)}</b>${stars(Reviews.average)}<span class="muted">(${Reviews.count})</span></div>`;

  return {
    title: 'Beranda', theme: 'dark', tab: 'home',
    html: `
    <section class="hero">
      <div class="hero-bg"><img src="images/hero.jpg" alt="" onerror="imgFallback(this,'tokoemas.jpg')"></div>
      <div class="page hero-inner">
        <div class="hero-text">
          <div class="eyebrow">Lubuk Basung · Sumatera Barat</div>
          <h1>Perhiasan Emas Pilihan untuk Setiap Momen</h1>
          <p>Kualitas terjamin, harga transparan, layanan terbaik untuk Anda.</p>
          <div class="btn-row"><a class="btn btn-gold" href="#produk">LIHAT PRODUK</a>
            <a class="btn btn-outline" href="#tentang">TENTANG TOKO</a></div>
        </div>
        ${goldPricePanel()}
      </div>
    </section>
    <div class="page">${goldChartCard()}</div>
    <section class="features"><div class="page features-grid">
      ${features.map(([ic, t, d]) => `<div class="feature"><span class="circle">${icon(ic)}</span><div><b>${t}</b><p>${d}</p></div></div>`).join('')}
    </div></section>
    <section class="page">
      ${sectionTitle('Layanan toko')}
      <div class="quick">${quick.map(([ic, label, to]) => `<a class="quick-item" href="${to}"><span class="circle big">${icon(ic)}</span>${label}</a>`).join('')}</div>
    </section>
    <section class="light-band theme-light"><div class="page">
      ${sectionTitle('Produk terpopuler', 'Lihat semua', '#produk')}
      <div class="strip">${featured.map(productCard).join('')}</div>
      ${fresh.length ? sectionTitle('Produk baru') + `<div class="strip">${fresh.map(productCard).join('')}</div>` : ''}
    </div></section>
    <div class="page">
      <a class="panel review-teaser" href="#ulasan"><div><div class="eyebrow">Ulasan pelanggan</div>${reviewLine}</div>${icon('chevron')}</a>
    </div>
    ${footer()}`,
    mount() { drawGoldChart(document.getElementById('gold-chart')); },
  };
}

/** Grafik garis satu seri dengan crosshair & tooltip. */
function drawGoldChart(el) {
  if (!el) return;
  const pts = Gold.history;
  const W = Math.max(280, el.clientWidth), H = 200;
  const L = 78, R = 14, T = 14, B = 28;
  const prices = pts.map((p) => p.price);
  let min = Math.min(...prices), max = Math.max(...prices);
  if (max - min < 1) { min *= 0.99; max *= 1.01; }
  const padV = (max - min) * 0.12;
  min -= padV; max += padV;
  const x = (i) => L + (i * (W - L - R)) / (pts.length - 1);
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const short = (v) => 'Rp ' + decimalComma(v / 1e6, 2) + ' jt';

  let grid = '';
  for (let k = 0; k <= 2; k++) {
    const v = min + ((max - min) * k) / 2;
    grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
      <text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${short(v)}</text>`;
  }
  const xIdx = [...new Set([0, Math.floor((pts.length - 1) / 2), pts.length - 1])];
  const xLabels = xIdx.map((i) => `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}" class="axis">${shortDate(pts[i].day)}</text>`).join('');
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.price).toFixed(1)}`).join('');
  const last = pts.length - 1;

  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${grid}${xLabels}
    <path d="${d}" class="line"/>
    <circle cx="${x(last)}" cy="${y(pts[last].price)}" r="4" class="end"/>
    <g class="hover" visibility="hidden"><line class="guide" y1="${T}" y2="${H - B}"/><circle r="5" class="end"/></g>
    <rect x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent" class="hit"/>
  </svg><div class="chart-tip" hidden></div>`;

  const svg = el.querySelector('svg');
  const hover = svg.querySelector('.hover');
  const tip = el.querySelector('.chart-tip');
  const show = (evt) => {
    const box = svg.getBoundingClientRect();
    const px = evt.clientX - box.left;
    const i = Math.max(0, Math.min(last, Math.round(((px - L) / (W - L - R)) * last)));
    const cx = x(i), cy = y(pts[i].price);
    hover.setAttribute('visibility', 'visible');
    hover.querySelector('line').setAttribute('x1', cx);
    hover.querySelector('line').setAttribute('x2', cx);
    hover.querySelector('circle').setAttribute('cx', cx);
    hover.querySelector('circle').setAttribute('cy', cy);
    tip.hidden = false;
    tip.innerHTML = `<small>${dateLabel(pts[i].day)}</small><b>${rupiah(pts[i].price)}</b>`;
    tip.style.left = Math.min(W - 150, Math.max(0, cx - 70)) + 'px';
    tip.style.top = Math.max(0, cy - 62) + 'px';
  };
  const hide = () => { hover.setAttribute('visibility', 'hidden'); tip.hidden = true; };
  const hit = svg.querySelector('.hit');
  hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerdown', show);
  hit.addEventListener('pointerleave', hide);
}

/* ---------------- Katalog ---------------- */

function filterProducts() {
  const keyword = UI.query.trim().toLowerCase();
  const list = PRODUCTS.filter((p) => {
    const inCat = UI.category === 'Semua' || p.category === UI.category;
    const text = `${p.name} ${p.category} ${p.karat}K ${p.description}`.toLowerCase();
    return inCat && text.includes(keyword);
  });
  if (UI.sort === 'lowest') list.sort((a, b) => Gold.priceOf(a) - Gold.priceOf(b));
  if (UI.sort === 'highest') list.sort((a, b) => Gold.priceOf(b) - Gold.priceOf(a));
  if (UI.sort === 'lightest') list.sort((a, b) => a.weightGram - b.weightGram);
  return list;
}

function productGrid() {
  const list = filterProducts();
  if (!list.length) return emptyState('search', 'Produk tidak ditemukan', 'Coba kata kunci lain atau pilih kategori Semua.');
  return `<div class="grid-products">${list.map(productCard).join('')}</div>`;
}

function viewCatalog() {
  const sorts = [['none', 'Rekomendasi'], ['lowest', 'Harga terendah'], ['highest', 'Harga tertinggi'], ['lightest', 'Berat teringan']];
  return {
    title: 'Katalog', theme: 'light', tab: 'catalog',
    html: `<div class="page">
      ${pageHead('Koleksi Emas Dua Saudara', null, 'Katalog')}
      <p class="muted">Emas pilihan, harga jelas, belanja dari rumah.</p>
      <div class="toolbar">
        <label class="search">${icon('search')}<input type="search" placeholder="Cari cincin, kalung, Antam, 22K..." value="${esc(UI.query)}" data-input="search" aria-label="Cari produk"></label>
        <label class="select">${icon('sort')}<select data-change="sort" aria-label="Urutkan">
          ${sorts.map(([v, l]) => `<option value="${v}" ${UI.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div class="chips">${CATEGORIES.map((c) => `<button type="button" class="chip ${UI.category === c ? 'on' : ''}" data-act="cat" data-cat="${c}">${c}</button>`).join('')}</div>
      <p class="note">${Gold.isSimulated ? 'Harga simulasi. Data GoldAPI belum tersedia.' : 'Estimasi dari harga emas terbaru. Harga akhir dikonfirmasi toko.'}</p>
      <div id="product-grid">${productGrid()}</div>
    </div>`,
  };
}

/* ---------------- Detail produk ---------------- */

function viewProduct(id) {
  const p = productById(id);
  if (!p) return { title: 'Produk', theme: 'light', html: `<div class="page">${emptyState('search', 'Produk tidak ditemukan', 'Produk ini sudah tidak dijual.', 'Lihat katalog', '#produk')}</div>` };
  const available = Stock.isAvailable(p.id);
  const bar = isBar(p);
  const buyback = estimateBuyback(Gold.pricePerGram, p.karat, p.weightGram, bar ? 0.95 : 0.90);
  const grams = gramLabel(p.weightGram);
  const certRows = bar
    ? [`Disertai ${p.certificate}.`, `Sertifikat mencantumkan berat ${grams}, kadar 99,9%, dan nomor seri kemasan.`, 'Keaslian bisa dicek lewat aplikasi CertiEye dari Antam.']
    : [`Disertai ${p.certificate.toLowerCase()}.`, `Surat mencantumkan berat (gram), kadar ${p.karat}K (${purityLabel(p.karat)}), dan tanggal pembelian.`, `Berat bersih: ${grams}.`, 'Simpan surat ini agar harga jual kembali lebih tinggi.'];
  const spec = (label, value, note) => `<div class="spec"><small>${label}</small><b>${value}</b><span>${note}</span></div>`;

  return {
    title: p.name, theme: 'light', tab: 'catalog',
    html: `<div class="page">
      <a class="back" href="#produk">${icon('back')} Katalog</a>
      <div class="detail">
        <div class="detail-img">${productImage(p, 'square')}${p.isNew || p.featured ? `<span class="badge">${p.isNew ? 'BARU' : 'POPULER'}</span>` : ''}</div>
        <div class="detail-info">
          <div class="detail-top"><div class="eyebrow">${bar ? 'Logam mulia' : p.category}</div>${favButton(p, false)}</div>
          <h1>${esc(p.name)}</h1>
          ${priceText(p, 'big')}
          <p class="muted">${esc(p.description)}</p>
          <div class="specs">${spec('Kadar', p.karat + 'K', purityLabel(p.karat))}${spec('Berat', grams, 'Netto')}${spec('Dokumen', bar ? 'Sertifikat' : 'Surat emas', bar ? 'Antam' : 'Dari toko')}</div>
          <div class="cert"><h3>${icon('verified')} Sertifikat & berat emas</h3>
            <ul>${certRows.map((r) => `<li>${icon('check')}${esc(r)}</li>`).join('')}</ul></div>
          <div class="panel light buyback">${icon('exchange')}<div><small>Perkiraan jual kembali</small><b>${rupiah(buyback)}</b></div>
            <a class="link" href="#kalkulator-jual">Hitung</a></div>
          <div class="buy-bar">
            <div class="qty"><button type="button" data-act="qty" data-d="-1" ${UI.detailQty <= 1 ? 'disabled' : ''} title="Kurangi">${icon('minus')}</button>
              <span>${UI.detailQty}</span><button type="button" data-act="qty" data-d="1" ${UI.detailQty >= 99 ? 'disabled' : ''} title="Tambah">${icon('plus')}</button></div>
            <button type="button" class="btn btn-dark" data-act="add" data-id="${p.id}" data-qty="${UI.detailQty}" ${available ? '' : 'disabled'}>${available ? '+ Keranjang' : 'Stok habis'}</button>
            <button type="button" class="btn btn-gold" data-act="buy-now" data-id="${p.id}" ${available ? '' : 'disabled'}>Beli</button>
          </div>
        </div>
      </div>
    </div>`,
  };
}

/* ---------------- Keranjang & checkout ---------------- */

function viewCart() {
  if (Cart.isEmpty) {
    return { title: 'Keranjang', theme: 'light', tab: 'cart',
      html: `<div class="page">${emptyState('bag', 'Keranjang masih kosong', 'Pilih produk emas favorit Anda terlebih dahulu.', 'Mulai belanja', '#produk')}</div>` };
  }
  const lines = Cart.lines().map((l) => `<div class="cart-line">
      <a href="#produk-${l.product.id}" class="thumb">${productImage(l.product)}</a>
      <div class="grow"><a href="#produk-${l.product.id}"><b>${esc(l.product.name)}</b></a>
        <small class="muted">${l.product.karat}K · ${rupiah(l.unitPrice)}</small><span class="price">${rupiah(l.total)}</span></div>
      <div class="qty"><button type="button" data-act="cart-change" data-id="${l.product.id}" data-d="-1" title="${l.quantity === 1 ? 'Hapus' : 'Kurangi'}">${icon(l.quantity === 1 ? 'trash' : 'minus')}</button>
        <span>${l.quantity}</span><button type="button" data-act="cart-change" data-id="${l.product.id}" data-d="1" title="Tambah">${icon('plus')}</button></div>
    </div>`).join('');
  return {
    title: 'Keranjang', theme: 'light', tab: 'cart',
    html: `<div class="page">
      ${stepHeader(1)}
      <div class="two-col">
        <section class="panel light"><div class="panel-head"><h2>Keranjang belanja</h2>
          <button type="button" class="btn btn-text" data-act="cart-clear">Kosongkan</button></div>${lines}</section>
        <aside class="panel light sticky">
          ${summaryRow(`Subtotal (${Cart.count} barang)`, rupiah(Cart.subtotal()), true)}
          <p class="small muted">Ongkos kirim dihitung pada tahap berikutnya. Harga mengikuti harga emas terbaru sampai pesanan dibuat.</p>
          <a class="btn btn-gold btn-block" href="#checkout-data">Lanjut ke data pembeli</a>
        </aside>
      </div></div>`,
  };
}

/* Draf checkout disimpan di sessionStorage (lewat session) agar tidak hilang saat kembali. */
const Checkout = {
  get() {
    return session.get('ds_checkout', null);
  },
  set(data) { session.set('ds_checkout', data); },
  clear() { session.remove('ds_checkout'); },
  draft() {
    let d = this.get();
    if (!d) {
      const a = Auth.current;
      d = { name: a?.name || '', phone: a?.phone || '', email: a?.email || '', method: 'pickup', address: '', note: '', lat: null, lng: null, payment: 'transfer' };
      this.set(d);
    }
    return d;
  },
  update(patch) { this.set({ ...this.draft(), ...patch }); },
};

function viewShipping() {
  if (Cart.isEmpty) return redirect('#keranjang');
  const d = Checkout.draft();
  const courier = d.method === 'courier';
  const point = d.lat != null ? { lat: d.lat, lng: d.lng } : null;
  return {
    title: 'Data pengiriman', theme: 'light', tab: 'cart',
    html: `<div class="page narrow">
      <a class="back" href="#keranjang">${icon('back')} Keranjang</a>
      ${stepHeader(2)}
      <form class="panel light form" data-form="shipping" novalidate>
        <h2>Data pengiriman</h2>
        <label class="field"><span>Nama lengkap</span><input name="name" value="${esc(d.name)}" data-input="ship" autocomplete="name" required></label>
        <label class="field"><span>No. WhatsApp</span><input name="phone" type="tel" value="${esc(d.phone)}" placeholder="08xxxxxxxxxx" data-input="ship" autocomplete="tel" required></label>
        <label class="field"><span>Email (opsional)</span><input name="email" type="email" value="${esc(d.email)}" data-input="ship" autocomplete="email"></label>
        <div class="field"><span>Metode pengiriman</span>
          ${optionTile('Ambil di toko', 'Lubuk Basung, Sumatera Barat · Gratis', !courier, 'data-act="ship-method" data-v="pickup"')}
          ${optionTile('Kirim via kurir', `Ongkos kirim ${rupiah(COURIER_FEE)} (simulasi) · dilengkapi pelacakan GPS`, courier, 'data-act="ship-method" data-v="courier"')}
        </div>
        ${courier ? `
          <label class="field"><span>Alamat lengkap</span><textarea name="address" rows="3" placeholder="Jalan, nomor rumah, kecamatan, kota, kode pos" data-input="ship" required>${esc(d.address)}</textarea></label>
          <div class="field"><span>Titik lokasi pengiriman</span>
            <small class="muted">Klik peta untuk menaruh pin, atau pakai GPS.</small>
            <div class="map" id="pick-map"></div>
            <button type="button" class="btn btn-outline btn-sm" data-act="gps-pick" ${UI.gpsBusy ? 'disabled' : ''}>${icon('gps')} ${UI.gpsBusy ? 'Mencari lokasi...' : 'Gunakan lokasi saya (GPS)'}</button>
            <small class="muted" id="pick-info">${point ? `Titik: ${coordinateLabel(point)} · ±${distanceLabel(distanceMeters(STORE.location, point))} dari toko` : 'Belum ada titik dipilih.'}</small>
          </div>` : ''}
        <label class="field"><span>Catatan (opsional)</span><textarea name="note" rows="2" placeholder="Contoh: ukuran cincin atau waktu pengambilan" data-input="ship">${esc(d.note)}</textarea></label>
        <p class="form-error" id="form-error" role="alert"></p>
        <button class="btn btn-gold btn-block" type="submit">Lanjut ke pembayaran</button>
      </form></div>`,
    mount() { if (courier) mountPickMap(point); },
  };
}

function mountPickMap(point) {
  const el = document.getElementById('pick-map');
  if (!el) return;
  if (!window.L) { el.innerHTML = '<p class="map-off">Peta tidak bisa dimuat (periksa koneksi internet). Pakai tombol GPS.</p>'; return; }
  const map = L.map(el).setView(point ? [point.lat, point.lng] : [STORE.location.lat, STORE.location.lng], 14);
  tiles(map);
  L.marker([STORE.location.lat, STORE.location.lng], { icon: divIcon('store') }).addTo(map).bindTooltip('Toko Emas Dua Saudara');
  let pin = point ? L.marker([point.lat, point.lng], { icon: divIcon('pin') }).addTo(map) : null;
  map.on('click', (e) => {
    const p = { lat: e.latlng.lat, lng: e.latlng.lng };
    setPickPoint(p);
    if (pin) pin.setLatLng(e.latlng); else pin = L.marker(e.latlng, { icon: divIcon('pin') }).addTo(map);
  });
  App.mapRef = map;
}

function setPickPoint(p) {
  Checkout.update({ lat: p.lat, lng: p.lng });
  const info = document.getElementById('pick-info');
  if (info) info.textContent = `Titik: ${coordinateLabel(p)} · ±${distanceLabel(distanceMeters(STORE.location, p))} dari toko`;
}

function viewPayment() {
  if (Cart.isEmpty) return redirect('#keranjang');
  const d = Checkout.get();
  if (!d || !d.name) return redirect('#checkout-data');
  const courier = d.method === 'courier';
  const payment = courier ? 'transfer' : d.payment;
  const fee = courier ? COURIER_FEE : 0;
  return {
    title: 'Pembayaran', theme: 'light', tab: 'cart',
    html: `<div class="page narrow">
      <a class="back" href="#checkout-data">${icon('back')} Data pengiriman</a>
      ${stepHeader(3)}
      <section class="panel light"><h2>Data pesanan</h2>
        <p>${esc(d.name)} · ${esc(d.phone)}${d.email ? `<br>${esc(d.email)}` : ''}<br>
        ${courier ? `Dikirim ke: ${esc(d.address)}` : 'Ambil di toko, Lubuk Basung'}${d.note ? `<br>Catatan: ${esc(d.note)}` : ''}</p>
        <a class="link" href="#checkout-data">Ubah data</a></section>
      <section class="panel light"><h2>Metode pembayaran</h2>
        ${optionTile('Transfer bank', 'Rekening tampil setelah pesanan dibuat', payment === 'transfer', 'data-act="pay-method" data-v="transfer"')}
        ${optionTile('Bayar di toko', 'Hanya untuk ambil di toko', payment === 'store', 'data-act="pay-method" data-v="store"', courier)}
      </section>
      <section class="panel light"><h2>Ringkasan pesanan</h2>
        ${Cart.lines().map((l) => summaryRow(`${esc(l.product.name)} × ${l.quantity}`, rupiah(l.total))).join('')}
        ${summaryRow('Ongkos kirim', fee ? rupiah(fee) : 'Gratis')}<hr>
        ${summaryRow('Total', rupiah(Cart.subtotal() + fee), true)}</section>
      <button type="button" class="btn btn-gold btn-block" data-act="place-order">Buat pesanan</button>
    </div>`,
  };
}

function viewSuccess(id) {
  const o = Orders.byId(id);
  if (!o) return redirect('#pesanan');
  const transfer = o.payment === 'transfer';
  return {
    title: 'Pesanan berhasil', theme: 'light', tab: 'orders',
    html: `<div class="page narrow">
      ${stepHeader(4)}
      <div class="success">${icon('check')}<h1>Pesanan berhasil dibuat</h1>
        <p class="muted">Terima kasih telah berbelanja di Toko Emas Dua Saudara.</p></div>
      <section class="panel light">
        ${summaryRow('Nomor pesanan', o.id, true)}${summaryRow('Total', rupiah(orderTotal(o)), true)}${summaryRow('Pembayaran', paymentLabel(o))}
        <div class="notice">${transfer
          ? `<b>Instruksi transfer</b><br>${STORE.bank}<br><small>(Rekening simulasi prototype)</small>`
          : `<b>Bayar di toko</b><br>Datang ke ${STORE.market} (08.00 - 17.00 WIB) dan sebutkan nomor pesanan.`}</div>
        ${o.courier ? `<p class="muted">Kurir: ${esc(o.courier.name)} (${esc(o.courier.vehicle)}). Anda akan mendapat notifikasi saat kurir berangkat.</p>` : ''}
      </section>
      <div class="btn-stack">
        <a class="btn btn-gold" href="${whatsappLink(orderWhatsappMessage(o))}" target="_blank" rel="noopener">${icon('whatsapp')} Konfirmasi via WhatsApp</a>
        <a class="btn btn-dark" href="#pesanan-${o.id}">Lacak pesanan</a>
        <a class="btn btn-outline" href="#beranda">Kembali ke beranda</a>
      </div></div>`,
  };
}

/* ---------------- Pesanan & lacak ---------------- */

function orderCard(o, base = '#pesanan-') {
  const progress = o.statusIndex / (orderSteps(o).length - 1);
  return `<a class="panel order-card" href="${base}${o.id}">
    <div class="row"><div class="grow"><b class="oid">${o.id}</b><small class="muted">${dateTimeLabel(o.createdAt)}</small></div>${statusPill(orderStatus(o).label)}</div>
    <p class="ellipsis">${esc(o.lines.map((l) => l.name).join(', '))}</p>
    <div class="progress"><span style="width:${progress * 100}%"></span></div>
    <div class="row small muted">${icon(isCourier(o) ? 'bike' : 'store')}<span class="grow">${isCourier(o) ? 'Kirim via kurir' : 'Ambil di toko'}</span><b class="gold">${rupiah(orderTotal(o))}</b></div>
  </a>`;
}

function viewOrders() {
  const orders = Orders.ordersFor(Auth.current?.email);
  if (!orders.length) {
    return { title: 'Pesanan saya', theme: 'dark', tab: 'orders',
      html: `<div class="page">${emptyState('receipt', 'Belum ada pesanan', 'Pesanan yang Anda buat akan tersimpan di sini lengkap dengan status dan info kurir.', 'Mulai belanja', '#produk')}</div>` };
  }
  return {
    title: 'Pesanan saya', theme: 'dark', tab: 'orders',
    html: `<div class="page narrow">
      ${pageHead('Pantau Pesanan & Posisi Kurir', null, 'Lacak pesanan')}
      <p class="muted">Masukkan nomor pesanan atau pilih dari daftar untuk melihat status dan lokasi kurir.</p>
      <form class="track-form" data-form="track"><label class="search">${icon('search')}<input name="id" placeholder="Contoh: DS-1234567" aria-label="Nomor pesanan"></label>
        <button class="btn btn-gold" type="submit">LACAK</button></form>
      <div class="list">${orders.map((o) => orderCard(o)).join('')}</div>
      <p class="center"><a class="link" href="#kurir">${icon('bike')} Mode kurir</a></p>
    </div>`,
  };
}

function timeline(o) {
  return `<ol class="timeline">${orderSteps(o).map((s, i) => `
    <li class="${i <= o.statusIndex ? 'done' : ''} ${i === o.statusIndex ? 'now' : ''}">
      <b>${s.label}</b><small>${s.info}${i === o.statusIndex ? ' · ' + dateTimeLabel(o.statusAt) : ''}</small></li>`).join('')}</ol>`;
}

function viewOrder(id, admin = false) {
  const o = Orders.byId(id);
  const base = admin ? '#admin-pesanan' : '#pesanan';
  if (!o || (!admin && o.customerEmail !== Auth.current?.email)) {
    return { title: 'Pesanan', theme: 'dark', tab: 'orders', html: `<div class="page">${emptyState('receipt', 'Pesanan tidak ditemukan', 'Periksa kembali nomor pesanan Anda.', 'Kembali', base)}</div>` };
  }
  const courierState = o.statusIndex < 3 ? 'Kurir berangkat setelah pesanan selesai dikemas.'
    : o.statusIndex === 3 ? 'Kurir sedang menuju alamat Anda. Siapkan identitas penerima.' : 'Pesanan sudah diterima. Terima kasih!';
  const card = (title, body) => `<section class="panel"><h3 class="card-title">${title}</h3>${body}</section>`;

  const track = isCourier(o) ? card('Lacak kurir', trackingBody(o)) : card('Lokasi pengambilan', pickupBody(o));
  const courier = o.courier ? card('Kurir', `<div class="courier"><span class="circle">${icon('bike')}</span>
      <div class="grow"><b>${esc(o.courier.name)}</b><small class="muted">${esc(o.courier.vehicle)} · ${esc(o.courier.plate)}</small></div>
      <a class="btn btn-outline btn-sm" href="tel:${o.courier.phone.replace(/-/g, '')}">${icon('phone')} ${esc(o.courier.phone)}</a></div>
      <p class="muted small">${courierState}</p>`) : '';
  const detail = card('Rincian pesanan', `
    ${o.lines.map((l) => summaryRow(`${esc(l.name)} × ${l.quantity}`, rupiah(l.unitPrice * l.quantity))).join('')}
    ${summaryRow('Ongkos kirim', shippingFee(o) ? rupiah(shippingFee(o)) : 'Gratis')}<hr>
    ${summaryRow('Total', rupiah(orderTotal(o)), true)}
    <p class="muted small">${paymentLabel(o)} · ${isCourier(o) ? `Dikirim ke ${esc(o.shipping.address)}` : 'Ambil di toko'}</p>
    <a class="btn btn-gold btn-sm" href="${whatsappLink(orderWhatsappMessage(o))}" target="_blank" rel="noopener">${icon('whatsapp')} Konfirmasi via WhatsApp</a>`);

  let extra;
  if (admin) {
    const s = o.shipping;
    extra = card('Data pembeli', `<p><b>${esc(s.name)}</b> · ${esc(s.phone)}${s.email ? `<br>${esc(s.email)}` : ''}
        ${o.customerEmail ? `<br><small class="muted">Akun: ${esc(o.customerEmail)}</small>` : ''}<br>
        ${isCourier(o) ? `Kirim ke: ${esc(s.address)}` : 'Ambil di toko'}${s.note ? `<br>Catatan: ${esc(s.note)}` : ''}</p>
        <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="${whatsappToCustomer(s.phone, `Halo ${s.name}, pesanan ${o.id} Anda sekarang: ${orderStatus(o).label}.`)}">${icon('whatsapp')} Chat pembeli via WhatsApp</a>`)
      + card('Ubah status pesanan', `<div class="status-btns">${orderSteps(o).map((st, i) => `
        <button type="button" class="option compact ${i === o.statusIndex ? 'selected' : ''}" data-act="set-status" data-id="${o.id}" data-i="${i}"><span class="radio"></span><span><b>${st.label}</b></span></button>`).join('')}</div>
        <p class="muted small">${isTrackable(o) ? 'Saat status "Dalam perjalanan", kurir berjalan di peta pembeli sampai tiba.' : 'Pembeli mendapat notifikasi setiap status berubah.'}</p>
        <button type="button" class="btn btn-text btn-sm danger" data-act="order-remove" data-id="${o.id}">${icon('trash')} Hapus pesanan</button>`);
  } else {
    extra = isFinished(o) ? '' : card('Panel simulasi (prototype)', `
      <p class="muted small">Gunakan tombol berikut untuk mensimulasikan proses toko dan kurir, karena prototype ini belum punya server.</p>
      <div class="btn-row"><button type="button" class="btn btn-outline btn-sm" data-act="advance" data-id="${o.id}">Majukan status</button>
        <button type="button" class="btn btn-gold btn-sm" data-act="simulate" data-id="${o.id}" ${o.simulating ? 'disabled' : ''}>
          ${o.simulating ? 'Simulasi berjalan...' : isCourier(o) ? 'Jalankan simulasi kurir' : 'Jalankan simulasi'}</button></div>
      ${isCourier(o) ? `<p class="muted small">Ingin pakai GPS sungguhan? Buka Mode Kurir, pilih pesanan ini, lalu bagikan lokasi.</p>
        <a class="btn btn-text btn-sm" href="#kurir">${icon('bike')} Buka Mode Kurir</a>` : ''}`);
  }

  return {
    title: o.id, theme: 'dark', tab: admin ? 'a-orders' : 'orders', live: true,
    html: `<div class="page narrow">
      <a class="back" href="${base}">${icon('back')} ${admin ? 'Semua pesanan' : 'Pesanan saya'}</a>
      ${card('', `<div class="row"><div class="grow"><small class="muted">Nomor pesanan</small><b class="oid big">${o.id}</b></div>${statusPill(orderStatus(o).label)}</div>${timeline(o)}`)}
      ${track}${courier}${detail}${extra}
    </div>`,
    mount() { mountTracking(o); },
  };
}

function trackingBody(o) {
  if (!destinationOf(o)) return '<p class="muted">Pesanan ini belum punya titik tujuan di peta, jadi posisi kurir tidak bisa ditampilkan.</p>';
  return `<div class="map" id="track-map"></div><div class="stats" id="track-stats">${trackingStats(o)}</div>
    <p class="muted small" id="route-note" hidden>Rute perkiraan: server rute jalan tidak bisa dihubungi.</p>`;
}

function pickupBody(o) {
  const state = isFinished(o) ? 'Pesanan sudah diambil. Terima kasih!'
    : o.statusIndex === 2 ? `Pesanan siap diambil. Tunjukkan nomor ${o.id} di toko.`
    : 'Toko sedang memproses pesanan. Datang setelah status "Siap diambil".';
  return `<div class="map" id="track-map"></div>
    <p><b>Toko Emas Dua Saudara</b><br><small class="muted">${STORE.city} · ${STORE.hours}</small></p>
    <p class="muted small">${state}</p>
    <a class="btn btn-outline btn-sm" href="${directionsLink(STORE.location)}" target="_blank" rel="noopener">${icon('pin')} Petunjuk arah ke toko</a>`;
}

/** Posisi kurir: GPS dari Mode Kurir jika ada, selain itu simulasi di sepanjang rute. */
function courierPosition(o, path) {
  const live = Orders.live[o.id];
  const sharing = db.get('ds_sharing', null) === o.id;
  if (isFinished(o)) return { pos: destinationOf(o), source: live ? 'GPS kurir' : 'Simulasi' };
  if (!isOnTheWay(o)) return { pos: STORE.location, source: 'Belum berangkat' };
  if (live && sharing) return { pos: live, source: 'GPS kurir (live)' };
  return { pos: pointAlong(path, Orders.travelProgress(o)), source: 'Simulasi' };
}

function trackingStats(o, path = null) {
  const dest = destinationOf(o);
  const route = path || curvedRoute(STORE.location, dest);
  const { pos, source } = courierPosition(o, route);
  const remaining = isFinished(o) ? 0 : isOnTheWay(o) ? remainingOnPath(route, pos) : pathLength(route);
  const eta = isFinished(o) ? 'Sudah tiba' : isOnTheWay(o) ? `± ${etaMinutes(remaining)} menit` : 'Menunggu dikirim';
  const stat = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
  return stat('Jarak tersisa', distanceLabel(remaining)) + stat('Perkiraan tiba', eta) + stat('Sumber lokasi', source);
}

/* Peta lacak: dibuat sekali, posisi kurir diperbarui tiap detik. */
const Tracking = { map: null, order: null, path: null, courier: null, done: null };

async function mountTracking(o) {
  const el = document.getElementById('track-map');
  Tracking.order = o.id;
  if (!el) return;
  if (!window.L) { el.innerHTML = '<p class="map-off">Peta tidak bisa dimuat (periksa koneksi internet).</p>'; return; }
  const map = L.map(el, { scrollWheelZoom: false });
  tiles(map, true);
  App.mapRef = map;
  Tracking.map = map;
  const store = [STORE.location.lat, STORE.location.lng];
  L.marker(store, { icon: divIcon('store') }).addTo(map).bindTooltip('Toko');
  if (!isCourier(o) || !destinationOf(o)) { map.setView(store, 16); return; }

  const dest = destinationOf(o);
  L.marker([dest.lat, dest.lng], { icon: divIcon('pin') }).addTo(map).bindTooltip('Tujuan');
  map.fitBounds([store, [dest.lat, dest.lng]], { padding: [40, 40] });
  const route = await Routing.route(STORE.location, dest);
  if (Tracking.map !== map) return; // halaman sudah berganti
  Tracking.path = route.path;
  const note = document.getElementById('route-note');
  if (note) note.hidden = route.road;
  L.polyline(route.path.map((p) => [p.lat, p.lng]), { color: '#8F8F8F', weight: 4, opacity: 0.7, dashArray: '6 8' }).addTo(map);
  Tracking.done = L.polyline([], { color: '#C99A3B', weight: 5 }).addTo(map);
  Tracking.courier = L.marker(store, { icon: divIcon('bike'), zIndexOffset: 1000 }).addTo(map).bindTooltip('Kurir');
  map.fitBounds(route.path.map((p) => [p.lat, p.lng]), { padding: [40, 40] });
  updateTracking();
}

function updateTracking() {
  const o = Orders.byId(Tracking.order || '');
  if (!o || !isCourier(o) || !destinationOf(o)) return;
  const stats = document.getElementById('track-stats');
  if (stats) stats.innerHTML = trackingStats(o, Tracking.path);
  if (!Tracking.courier || !Tracking.path) return;
  const { pos } = courierPosition(o, Tracking.path);
  Tracking.courier.setLatLng([pos.lat, pos.lng]);
  const done = isOnTheWay(o) || isFinished(o) ? travelledPath(Tracking.path, pos) : [];
  Tracking.done.setLatLngs(done.map((p) => [p.lat, p.lng]));
}

/* ---------------- Peta (Leaflet + OpenStreetMap) ---------------- */

function tiles(map, dark = false) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; OpenStreetMap',
    className: dark ? 'tiles-dark' : '',
  }).addTo(map);
}

function divIcon(kind) {
  const ic = { store: 'store', pin: 'pin', bike: 'bike' }[kind];
  return L.divIcon({ className: `mk mk-${kind}`, html: icon(ic), iconSize: [34, 34], iconAnchor: [17, 17] });
}

/* ---------------- Lainnya ---------------- */

function accountCard() {
  const a = Auth.current;
  return `<a class="panel account-card" href="#akun"><span class="avatar">${esc((a?.name || '?').charAt(0).toUpperCase())}</span>
    <div class="grow"><b>${esc(a?.name)}</b><small class="muted">${esc(a?.email)}${a?.phone ? ' · ' + esc(a.phone) : ''}</small></div>${icon('edit')}</a>`;
}

function menuGroup(title, items) {
  return `<section class="menu-group"><div class="eyebrow">${title}</div><div class="panel menu">
    ${items.map(([ic, label, sub, attrs]) => `<a class="menu-item" ${attrs}>${icon(ic)}<span class="grow"><b>${label}</b><small>${sub}</small></span>${icon('chevron')}</a>`).join('')}
  </div></section>`;
}

function viewMore() {
  const fav = Wishlist.count, unread = Notifications.unreadCount;
  const notifPerm = 'Notification' in window ? Notification.permission : 'unsupported';
  return {
    title: 'Lainnya', theme: 'dark', tab: 'more',
    html: `<div class="page narrow">
      ${accountCard()}
      ${menuGroup('Akun', [
        ['user', 'Akun saya', 'Ubah profil & kata sandi', 'href="#akun"'],
        ['logout', 'Keluar', 'Keluar dari akun ini', 'href="#" data-act="logout"'],
      ])}
      ${menuGroup('Belanja', [
        ['heart', 'Favorit saya', fav ? `${fav} produk` : 'Simpan produk incaran', 'href="#favorit"'],
        ['bell', 'Notifikasi', unread ? `${unread} belum dibaca` : 'Harga, produk baru, kurir', 'href="#notifikasi"'],
      ])}
      ${menuGroup('Alat emas', [
        ['calc', 'Kalkulator emas', 'Hitung harga dari berat dan kadar', 'href="#kalkulator"'],
        ['exchange', 'Kalkulator jual kembali', 'Perkiraan harga buyback', 'href="#kalkulator-jual"'],
      ])}
      ${menuGroup('Toko', [
        ['star', 'Rating & ulasan', Reviews.count ? `${decimalComma(Reviews.average)} dari ${Reviews.count} ulasan` : 'Beri penilaian untuk toko', 'href="#ulasan"'],
        ['store', 'Tentang toko', 'Profil Toko Emas Dua Saudara', 'href="#tentang"'],
        ['phone', 'Hubungi kami', 'Alamat, jam buka, WhatsApp', 'href="#kontak"'],
        ['bike', 'Mode kurir', 'Bagikan lokasi GPS ke halaman lacak', 'href="#kurir"'],
      ])}
      <section class="menu-group"><div class="eyebrow">Pengaturan</div>
        <form class="panel form" data-form="goldkey">
          <h3>${icon('key')} Harga emas dari GoldAPI</h3>
          <p class="muted small">Tanpa API key, harga memakai simulasi. Key disimpan di browser ini saja; jangan dipakai di website publik karena bisa dilihat orang lain.</p>
          <label class="field"><span>API key GoldAPI</span><input name="key" type="password" value="${esc(Gold.apiKey)}" placeholder="goldapi-xxxx" autocomplete="off"></label>
          <div class="btn-row"><button class="btn btn-gold btn-sm" type="submit">Simpan & perbarui</button>
            ${Gold.apiKey ? '<button type="button" class="btn btn-text btn-sm" data-act="gold-key-clear">Hapus key</button>' : ''}</div>
          ${Gold.message ? `<p class="pp-msg">${esc(Gold.message)}</p>` : ''}
        </form>
        ${notifPerm === 'default' ? `<div class="panel row"><span class="grow small">Tampilkan notifikasi browser saat status pesanan berubah.</span>
          <button type="button" class="btn btn-outline btn-sm" data-act="notif-permission">Izinkan</button></div>` : ''}
      </section>
      <p class="center muted small">© ${new Date().getFullYear()} Toko Emas Dua Saudara · Prototype, harga & rekening adalah simulasi.</p>
    </div>`,
  };
}

/* ---------------- Kalkulator ---------------- */

function viewCalculator(tab) {
  const sell = tab === 'jual';
  const s = sell ? UI.calc.sell : UI.calc.buy;
  const barMode = sell ? s.type === 'bar' : s.bar;
  const karat = barMode ? 24 : s.karat;
  const grams = parseGram(s.weight);
  const typeChoices = sell
    ? BUYBACK_TYPES.map((t) => optionTile(t.label, `Dihargai ${Math.round(t.rate * 100)}% dari nilai emas`, s.type === t.id, `data-act="calc-type" data-v="${t.id}"`)).join('')
    : `<div class="chips"><button type="button" class="chip ${!s.bar ? 'on' : ''}" data-act="calc-bar" data-v="0">Perhiasan</button>
        <button type="button" class="chip ${s.bar ? 'on' : ''}" data-act="calc-bar" data-v="1">Batangan / logam mulia</button></div>`;
  return {
    title: 'Kalkulator emas', theme: 'dark', tab: 'more',
    html: `<div class="page narrow">
      ${pageHead('Kalkulator emas', '#lainnya')}
      <div class="tabs"><a href="#kalkulator" class="${sell ? '' : 'on'}">Harga beli</a><a href="#kalkulator-jual" class="${sell ? 'on' : ''}">Jual kembali</a></div>
      <p class="muted">${sell ? 'Perkirakan uang yang Anda terima saat menjual emas ke toko.' : 'Perkirakan harga emas sesuai berat dan kadarnya.'}</p>
      <label class="field"><span>Berat emas (gram)</span><input inputmode="decimal" value="${esc(s.weight)}" data-input="calc-weight" data-tab="${sell ? 'sell' : 'buy'}"></label>
      <p class="form-error" id="calc-error">${grams ? '' : 'Isi berat 0,01 - 1000 gram'}</p>
      <div class="field"><span>Jenis emas</span>${typeChoices}</div>
      <div class="field"><span>Kadar</span><div class="chips">${KARAT_OPTIONS.map((k) => `
        <button type="button" class="chip ${karat === k ? 'on' : ''}" data-act="calc-karat" data-v="${k}" ${barMode ? 'disabled' : ''}>${k}K · ${purityLabel(k)}</button>`).join('')}</div>
        ${barMode ? '<small class="muted">Emas batangan selalu 24K (99,9%).</small>' : ''}</div>
      <div id="calc-result">${calcResult(sell)}</div>
    </div>`,
  };
}

function calcResult(sell) {
  const s = sell ? UI.calc.sell : UI.calc.buy;
  const grams = parseGram(s.weight);
  if (!grams) return '';
  const barMode = sell ? s.type === 'bar' : s.bar;
  const karat = barMode ? 24 : s.karat;
  const price = Gold.pricePerGram;
  const pure = goldValue(price, karat, grams);
  const type = BUYBACK_TYPES.find((t) => t.id === s.type);
  const total = sell ? estimateBuyback(price, karat, grams, type.rate) : estimateBuyPrice(price, karat, grams, barMode);
  const markup = barMode ? BAR_MARKUP : JEWELRY_MARKUP;
  const adjLabel = sell ? `Potongan toko (${Math.round((1 - type.rate) * 100)}%)` : `Ongkos & margin toko (${Math.round(markup * 100)}%)`;
  const adj = total - pure;
  return `<div class="result">
    <small>${sell ? 'PERKIRAAN UANG DITERIMA' : 'PERKIRAAN HARGA BELI'}</small>
    <b class="result-total">${rupiah(total)}</b>
    <p>${gramLabel(grams)} · ${karat}K (${purityLabel(karat)})</p><hr>
    ${summaryRow('Harga emas 24K per gram', rupiah(price))}
    ${summaryRow(`Nilai emas murni <small>${gramLabel(grams)} × ${karat}/24</small>`, rupiah(pure))}
    ${summaryRow(adjLabel, `${adj >= 0 ? '+' : '−'} ${rupiah(Math.abs(adj))}`)}
    <p class="small muted">${Gold.isSimulated ? 'Memakai harga simulasi karena data GoldAPI belum ada. ' : ''}Persentase toko adalah asumsi prototype. Harga akhir ditentukan setelah emas ditimbang dan diperiksa di toko.</p>
  </div>`;
}

/* ---------------- Ulasan ---------------- */

function viewReviews() {
  const dist = Reviews.distribution;
  const max = Math.max(1, ...dist);
  const summary = Reviews.count ? `<section class="panel review-summary">
      <div class="big-rating"><b>${decimalComma(Reviews.average)}</b>${stars(Reviews.average)}<small class="muted">${Reviews.count} ulasan</small></div>
      <div class="bars">${[5, 4, 3, 2, 1].map((n) => `<div class="bar-row"><span>${n}</span>${icon('star', 'fill')}
        <span class="bar"><span style="width:${(dist[n - 1] / max) * 100}%"></span></span><span class="n">${dist[n - 1]}</span></div>`).join('')}</div>
    </section>` : emptyState('star', 'Belum ada ulasan', 'Jadilah yang pertama memberi rating dan komentar untuk toko.');
  const list = Reviews.list.map((r) => `<article class="panel review">
      <div class="row"><span class="avatar sm">${esc(r.name.charAt(0).toUpperCase())}</span>
      <div class="grow"><b>${esc(r.name)}</b><small class="muted">${dateLabel(r.date)}</small></div>${stars(r.rating, 'sm')}</div>
      <p>${esc(r.comment)}</p></article>`).join('');
  return {
    title: 'Ulasan toko', theme: 'dark', tab: 'more',
    html: `<div class="page narrow">
      ${pageHead('Ulasan toko', '#lainnya')}
      ${summary}
      <form class="panel form" data-form="review" novalidate>
        <h3>Beri rating toko</h3>
        <div class="star-pick" role="radiogroup" aria-label="Pilih jumlah bintang">${[1, 2, 3, 4, 5].map((n) => `
          <button type="button" data-act="rate" data-v="${n}" aria-label="${n} bintang" class="${UI.reviewRating >= n ? 'on' : ''}">${icon('star', UI.reviewRating >= n ? 'fill' : '')}</button>`).join('')}</div>
        <label class="field"><span>Nama</span><input name="name" value="${esc(Auth.current?.name || '')}" required></label>
        <label class="field"><span>Komentar</span><textarea name="comment" rows="3" placeholder="Ceritakan pengalaman belanja Anda" required></textarea></label>
        <p class="form-error" id="form-error" role="alert"></p>
        <button class="btn btn-gold" type="submit">KIRIM ULASAN</button>
      </form>
      ${Reviews.count ? sectionTitle('Komentar pelanggan') + list : ''}
      <p class="center muted small">Prototype: ulasan tersimpan di browser ini.</p>
    </div>`,
  };
}

/* ---------------- Favorit & notifikasi ---------------- */

function viewWishlist() {
  const items = Wishlist.items;
  return {
    title: 'Favorit saya', theme: 'light', tab: 'more',
    html: `<div class="page">${pageHead('Favorit saya', '#lainnya')}
      ${items.length ? `<div class="grid-products">${items.map(productCard).join('')}</div>`
        : emptyState('heart', 'Belum ada favorit', 'Ketuk ikon hati pada produk untuk menyimpannya di sini.', 'Lihat katalog', '#produk')}</div>`,
  };
}

function viewNotifications() {
  const items = Notifications.items;
  const list = items.map((n) => `<div class="panel notif ${n.read ? '' : 'unread'}">
      <span class="circle">${icon(NOTIF_TYPES[n.type]?.icon || 'bell')}</span>
      <div class="grow"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><small class="muted">${dateTimeLabel(n.time)}</small></div></div>`).join('');
  return {
    title: 'Notifikasi', theme: 'dark', tab: 'more',
    html: `<div class="page narrow">${pageHead('Notifikasi', '#lainnya')}
      ${items.length ? `<div class="btn-row"><button type="button" class="btn btn-outline btn-sm" data-act="notif-read">Tandai semua dibaca</button>
        <button type="button" class="btn btn-text btn-sm" data-act="notif-clear">Hapus semua</button></div><div class="list">${list}</div>`
        : emptyState('bell', 'Belum ada notifikasi', 'Kabar harga emas, produk baru, dan status pesanan akan muncul di sini.')}
      <section class="menu-group"><div class="eyebrow">Jenis notifikasi</div><div class="panel menu">
        ${Object.entries(NOTIF_TYPES).map(([k, t]) => `<label class="menu-item switch-row">${icon(t.icon)}
          <span class="grow"><b>${t.label}</b><small>${t.note}</small></span>
          <input type="checkbox" class="switch" data-change="notif-type" data-type="${k}" ${Notifications.enabled[k] ? 'checked' : ''}></label>`).join('')}
      </div></section></div>`,
    mount() {
      if (Notifications.unreadCount) setTimeout(() => { Notifications.markAllRead(); App.renderChrome(); }, 1500);
    },
  };
}

/* ---------------- Tentang & kontak ---------------- */

function viewAbout() {
  const highlights = ['Katalog produk lengkap dengan harga jelas', 'Ambil di toko atau kirim via kurir', 'Pembayaran transfer bank atau bayar di toko', 'Konfirmasi pesanan cepat melalui WhatsApp'];
  const mission = ['Mempermudah pelanggan mencari produk emas.', 'Menyediakan informasi produk secara digital.', 'Membantu toko emas meningkatkan pelayanan.', 'Mengembangkan pengalaman belanja emas yang praktis.'];
  const plan = [['Masalah', 'Pelanggan harus datang langsung ke toko untuk melihat produk dan harga.'], ['Solusi', 'Katalog toko emas digital yang bisa dilihat kapan saja.'],
    ['Target', 'Pelanggan toko emas, investor emas pemula, dan pembeli perhiasan.'], ['Nilai bisnis', 'Menambah jangkauan pemasaran dan pelayanan yang lebih modern.']];
  return {
    title: 'Tentang toko', theme: 'dark', tab: 'more',
    html: `<div class="page">
      <div class="about">
        <div>
          <div class="eyebrow">Tentang toko</div>
          <h1 class="display">Toko Emas <span class="gold">Dua Saudara</span></h1>
          <p class="lead">Toko Emas Dua Saudara melayani masyarakat Lubuk Basung dan sekitarnya dengan perhiasan emas berkualitas dan logam mulia bersertifikat. Lewat website ini, pelanggan dapat melihat katalog, mengetahui harga dengan jelas, dan memesan dari rumah.</p>
          <ul class="checks">${highlights.map((h) => `<li><span class="tick">${icon('check')}</span>${h}</li>`).join('')}</ul>
          <div class="btn-row"><a class="btn btn-gold" href="#produk">LIHAT PRODUK</a><a class="btn btn-outline" href="#kontak">HUBUNGI KAMI</a></div>
        </div>
        ${photo('tentang.jpg', 'tokoemas.jpg', 'Toko Emas Dua Saudara', 'about-photo')}
      </div>
      <a class="panel review-teaser" href="#ulasan">${icon('star', 'fill gold')}<div class="grow">
        ${Reviews.count ? `<b>${decimalComma(Reviews.average)}</b> ${stars(Reviews.average, 'sm')}<br><small class="muted">${Reviews.count} ulasan pelanggan</small>` : '<b>Belum ada ulasan</b><br><small class="muted">Jadilah yang pertama memberi rating</small>'}
      </div>${icon('chevron')}</a>
      <div class="about-grid">
        <section><h3 class="card-title">Visi</h3><p class="lead">Menjadi solusi digital sederhana yang membantu toko emas memberikan pengalaman berbelanja yang praktis dan modern.</p></section>
        <section><h3 class="card-title">Misi</h3><ul class="dots">${mission.map((m) => `<li>${m}</li>`).join('')}</ul></section>
      </div>
      <h3 class="card-title">Konsep business plan</h3>
      <div class="plan">${plan.map(([t, d], i) => `<div class="plan-item"><b>${i + 1}. ${t}</b><p>${d}</p></div>`).join('')}</div>
      <p class="center muted small">Catatan: website ini adalah prototype dengan harga simulasi.</p>
    </div>${footer()}`,
  };
}

function viewContact() {
  return {
    title: 'Hubungi kami', theme: 'dark', tab: 'more',
    html: `<div class="page">
      ${photo('kontak.jpg', 'tokoemas.jpg', 'Toko Emas Dua Saudara', 'contact-photo')}
      <div class="contact">
        <form class="panel form" data-form="contact" novalidate>
          <h1 class="gold">HUBUNGI KAMI</h1>
          <p class="muted">Ada pertanyaan atau butuh bantuan? Kirim pesan dan kami akan segera merespons lewat WhatsApp.</p>
          <label class="field"><span>Nama lengkap</span><input name="name" value="${esc(Auth.current?.name || '')}" placeholder="Masukkan nama lengkap" required></label>
          <label class="field"><span>Email</span><input name="email" type="email" value="${esc(Auth.current?.email || '')}" placeholder="Masukkan alamat email" required></label>
          <label class="field"><span>Pesan</span><textarea name="message" rows="4" placeholder="Tulis pesan Anda di sini" required></textarea></label>
          <p class="form-error" id="form-error" role="alert"></p>
          <button class="btn btn-gold" type="submit">KIRIM PESAN</button>
          <div id="contact-send"></div>
        </form>
        <div class="info-boxes">
          <section class="panel"><h3 class="card-title">Informasi toko</h3><p>Toko Emas Dua Saudara<br><span class="muted">${STORE.market}<br>${STORE.city}</span></p>
            <a class="link" href="${directionsLink(STORE.location)}" target="_blank" rel="noopener">${icon('pin')} Petunjuk arah</a></section>
          <section class="panel"><h3 class="card-title">Jam operasional</h3><p>${STORE.hours}</p></section>
          <section class="panel"><h3 class="card-title">Telepon & email</h3>
            <a class="link-row" href="tel:${STORE.phone}">${icon('phone')} ${STORE.phoneLabel}</a>
            <a class="link-row" href="mailto:${STORE.email}">${icon('mail')} ${STORE.email}</a></section>
          <section class="panel"><h3 class="card-title">WhatsApp</h3>
            <a class="btn btn-gold btn-sm" target="_blank" rel="noopener" href="${whatsappLink('Halo Dua Saudara, saya ingin bertanya.')}">${icon('whatsapp')} Chat WhatsApp</a></section>
        </div>
      </div></div>${footer()}`,
  };
}

/* ---------------- Akun ---------------- */

function viewAccount(backTo = '#lainnya') {
  const a = Auth.current;
  return {
    title: 'Akun saya', theme: 'dark', tab: Auth.isAdmin ? 'a-account' : 'more',
    html: `<div class="page narrow">${pageHead('Akun saya', backTo)}
      <form class="panel form" data-form="profile" novalidate><h3>Profil</h3>
        <label class="field"><span>Email</span><input value="${esc(a.email)}" disabled></label>
        <label class="field"><span>Nama</span><input name="name" value="${esc(a.name)}" required></label>
        <label class="field"><span>No. WhatsApp</span><input name="phone" type="tel" value="${esc(a.phone)}" required></label>
        <p class="form-error" data-error="profile"></p>
        <button class="btn btn-gold btn-sm" type="submit">Simpan profil</button></form>
      <form class="panel form" data-form="password" novalidate><h3>Ganti kata sandi</h3>
        <label class="field"><span>Kata sandi lama</span><input name="old" type="password" autocomplete="current-password" required></label>
        <label class="field"><span>Kata sandi baru</span><input name="new1" type="password" autocomplete="new-password" required></label>
        <label class="field"><span>Ulangi kata sandi baru</span><input name="new2" type="password" autocomplete="new-password" required></label>
        <p class="form-error" data-error="password"></p>
        <button class="btn btn-gold btn-sm" type="submit">Ganti kata sandi</button></form>
      <button type="button" class="btn btn-outline btn-block" data-act="logout">${icon('logout')} Keluar</button>
    </div>`,
  };
}

/* ---------------- Mode kurir ---------------- */

function viewCourier() {
  const orders = Orders.activeCourierOrders(Auth.isAdmin ? null : Auth.current?.email);
  const sharing = Orders.sharingId;
  const live = sharing ? Orders.live[sharing] : null;
  const status = !sharing ? 'Belum aktif.' : !live ? 'Meminta izin & mencari sinyal GPS...'
    : `Aktif · ${coordinateLabel(live)} (±${Math.round(live.accuracy)} m) · ${dateTimeLabel(live.time)}`;
  const selected = sharing || orders[0]?.id;
  return {
    title: 'Mode kurir', theme: 'dark', tab: Auth.isAdmin ? 'a-orders' : 'orders', live: true,
    html: `<div class="page narrow">
      ${pageHead('Bagikan Lokasi Pengiriman', Auth.isAdmin ? '#admin-pesanan' : '#pesanan', 'Mode kurir')}
      <p class="muted">Halaman ini dipakai kurir untuk mengirim posisi GPS secara langsung ke halaman lacak pesanan. Buka halaman lacak di tab lain untuk melihat kurir bergerak.</p>
      ${!orders.length ? emptyState('bike', 'Belum ada pesanan kurir', 'Buat pesanan dengan pilihan "Kirim via kurir" dan titik lokasi agar bisa dilacak.') : `
      <section class="panel form">
        <label class="field"><span>Pilih pesanan kurir</span><select id="courier-order" ${sharing ? 'disabled' : ''}>
          ${orders.map((o) => `<option value="${o.id}" ${o.id === selected ? 'selected' : ''}>${o.id} · ${esc(o.shipping.name)} · ${orderStatus(o).label}</option>`).join('')}</select></label>
        <p class="small"><b>Status GPS:</b> <span class="muted">${status}</span></p>
        ${UI.courierMsg ? `<p class="form-error">${esc(UI.courierMsg)}</p>` : ''}
        <div class="btn-row">
          ${sharing ? '<button type="button" class="btn btn-outline btn-sm" data-act="share-stop">Berhenti</button>'
            : `<button type="button" class="btn btn-gold btn-sm" data-act="share-start">${icon('gps')} Mulai bagikan lokasi</button>`}
          <button type="button" class="btn btn-dark btn-sm" data-act="arrived">${icon('check')} Tandai sudah tiba</button>
          <button type="button" class="btn btn-text btn-sm" data-act="courier-open">Lihat di halaman lacak</button>
        </div>
      </section>`}
      <p class="muted small">Prototype: lokasi dibagikan di browser yang sama. Untuk produksi, kirim posisi ke server (misalnya Firebase) agar pembeli di perangkat lain bisa melihatnya. GPS di browser memerlukan izin lokasi.</p>
    </div>`,
  };
}

function redirect(to) {
  return { redirect: to };
}
