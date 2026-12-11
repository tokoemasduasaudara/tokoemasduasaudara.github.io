/* Halaman admin: sama dengan lib/screens/admin/. */

function statTile(ic, label, value, to) {
  return `<a class="panel stat" href="${to}"><span class="circle">${icon(ic)}</span><small>${label}</small><b>${value}</b></a>`;
}

function viewAdminDashboard() {
  const a = Auth.current;
  const recent = Orders.list.slice(0, 5);
  return {
    title: 'Dasbor admin', theme: 'dark', tab: 'a-home',
    html: `<div class="page">
      ${pageHead(`Halo, ${esc(a?.name || 'Admin')}`, null, 'Dasbor admin')}
      <p class="muted">Ringkasan Toko Emas Dua Saudara hari ini.</p>
      <div class="stats-grid">
        ${statTile('clock', 'Perlu diproses', Orders.activeCount, '#admin-pesanan')}
        ${statTile('receipt', 'Total pesanan', Orders.list.length, '#admin-pesanan')}
        ${statTile('wallet', 'Pendapatan (dibayar)', rupiah(Orders.paidRevenue), '#admin-pesanan')}
        ${statTile('users', 'Pelanggan', Auth.customers().length, '#admin-akun')}
        ${statTile('star', 'Rating toko', Reviews.count ? `${decimalComma(Reviews.average)} (${Reviews.count})` : '–', '#admin-ulasan')}
        ${statTile('box', 'Produk stok habis', Stock.soldOutCount, '#admin-produk')}
      </div>
      <div class="panel row gold-line">${icon('tag')}<span class="grow">Emas 24K: <b>${rupiah(Gold.pricePerGram)}/gram</b>
        <small class="muted">${Gold.isSimulated ? '(simulasi)' : '· GoldAPI ' + dateTimeLabel(Gold.quote.updatedAt)}</small></span>
        <button type="button" class="btn btn-text btn-sm" data-act="gold-refresh">${icon('refresh')} Perbarui</button></div>
      ${sectionTitle('Pesanan terbaru', 'Semua', '#admin-pesanan')}
      ${recent.length ? `<div class="list">${recent.map((o) => orderCard(o, '#admin-pesanan-')).join('')}</div>` : '<p class="muted">Belum ada pesanan masuk.</p>'}
    </div>`,
  };
}

function viewAdminOrders() {
  const filters = [['active', 'Perlu diproses'], ['done', 'Selesai'], ['all', 'Semua']];
  const list = Orders.list.filter((o) => UI.adminFilter === 'all' || (UI.adminFilter === 'done' ? isFinished(o) : !isFinished(o)));
  const count = (f) => Orders.list.filter((o) => f === 'all' || (f === 'done' ? isFinished(o) : !isFinished(o))).length;
  return {
    title: 'Kelola pesanan', theme: 'dark', tab: 'a-orders', live: true,
    html: `<div class="page narrow">
      ${pageHead('Kelola pesanan', null, 'Admin')}
      <div class="chips">${filters.map(([f, l]) => `<button type="button" class="chip ${UI.adminFilter === f ? 'on' : ''}" data-act="admin-filter" data-v="${f}">${l} (${count(f)})</button>`).join('')}</div>
      ${list.length ? `<div class="list">${list.map((o) => orderCard(o, '#admin-pesanan-') + `<p class="buyer-line muted small">${icon('user')} ${esc(o.shipping.name)} · ${esc(o.shipping.phone)}</p>`).join('')}</div>`
        : emptyState('receipt', 'Tidak ada pesanan', 'Pesanan pelanggan dari browser ini akan muncul di sini.')}
      <p class="center"><a class="link" href="#kurir">${icon('bike')} Mode kurir</a></p>
    </div>`,
  };
}

function viewAdminProducts() {
  return {
    title: 'Kelola produk', theme: 'dark', tab: 'a-products',
    html: `<div class="page narrow">
      ${pageHead('Kelola produk', null, 'Admin')}
      <p class="muted">Matikan "Tersedia" jika stok habis. Produk tetap tampil di katalog dengan label Stok habis dan tidak bisa dibeli.</p>
      <p class="muted small">Harga dihitung otomatis dari harga emas ${Gold.isSimulated ? '(simulasi)' : 'GoldAPI'}.</p>
      <div class="list">${PRODUCTS.map((p) => {
        const ok = Stock.isAvailable(p.id);
        return `<label class="panel admin-product">
          <span class="thumb">${productImage(p)}</span>
          <span class="grow"><b>${esc(p.name)}</b><small class="muted">${p.category} · ${p.karat}K · ${gramLabel(p.weightGram)}</small>
            <span class="gold">${rupiah(Gold.priceOf(p))}</span></span>
          <span class="stock ${ok ? 'ok' : 'out'}">${ok ? 'Tersedia' : 'Habis'}</span>
          <input type="checkbox" class="switch" data-change="stock" data-id="${p.id}" ${ok ? 'checked' : ''} aria-label="Tersedia: ${esc(p.name)}"></label>`;
      }).join('')}</div>
    </div>`,
  };
}

function viewAdminReviews() {
  return {
    title: 'Kelola ulasan', theme: 'dark', tab: 'a-reviews',
    html: `<div class="page narrow">
      ${pageHead('Kelola ulasan', null, 'Admin')}
      ${Reviews.count ? `<p class="muted">${decimalComma(Reviews.average)} ${stars(Reviews.average, 'sm')} dari ${Reviews.count} ulasan. Hapus ulasan yang tidak pantas.</p>
        <div class="list">${Reviews.list.map((r) => `<article class="panel review">
          <div class="row"><span class="avatar sm">${esc(r.name.charAt(0).toUpperCase())}</span>
            <div class="grow"><b>${esc(r.name)}</b><small class="muted">${dateLabel(r.date)}</small></div>${stars(r.rating, 'sm')}
            <button type="button" class="icon-btn danger" data-act="review-remove" data-id="${r.id}" title="Hapus ulasan">${icon('trash')}</button></div>
          <p>${esc(r.comment)}</p></article>`).join('')}</div>`
        : emptyState('star', 'Belum ada ulasan', 'Ulasan pelanggan akan muncul di sini.')}
    </div>`,
  };
}

function viewAdminAccount() {
  const customers = Auth.customers();
  const base = viewAccount(null);
  base.title = 'Akun admin';
  base.tab = 'a-account';
  // Daftar pelanggan disisipkan sebelum penutup halaman.
  base.html = base.html.replace(/<\/div>\s*$/, `
      <section class="menu-group"><div class="eyebrow">Pelanggan terdaftar (${customers.length})</div>
      ${customers.length ? `<div class="panel menu">${customers.map((c) => `<div class="menu-item">${icon('user')}
        <span class="grow"><b>${esc(c.name)}</b><small>${esc(c.email)} · ${esc(c.phone)} · sejak ${dateLabel(c.createdAt)}</small></span>
        <a class="icon-btn" target="_blank" rel="noopener" title="Chat WhatsApp" href="${whatsappToCustomer(c.phone, `Halo ${c.name}, salam dari Toko Emas Dua Saudara.`)}">${icon('whatsapp')}</a></div>`).join('')}</div>`
        : '<p class="muted">Belum ada pelanggan yang mendaftar di browser ini.</p>'}
      </section></div>`);
  return base;
}
