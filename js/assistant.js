/* Asisten belanja offline.
   Aplikasi Flutter memakai Claude API (lib/agent/shop_agent.dart). Di website
   statis, API key akan terlihat oleh siapa pun yang membuka kode halaman,
   jadi versi web ini menjawab dengan aturan kata kunci sederhana.
   Untuk asisten AI sungguhan, panggil Claude lewat server/proxy milik toko. */

const SUGGESTIONS = ['Berapa harga emas hari ini?', 'Rekomendasi hadiah perhiasan', 'Tambah Antam 1 gram ke keranjang', 'Jam buka toko?'];

const Chat = {
  get() { return session.get('ds_chat', []); },
  set(list) { session.set('ds_chat', list.slice(-40)); },
  add(from, html) { const list = this.get(); list.push({ from, html }); this.set(list); },
  reset() { session.remove('ds_chat'); },
};

function viewAssistant() {
  const messages = Chat.get();
  const intro = `<div class="bubble bot"><b>Halo! Saya asisten Toko Emas Dua Saudara.</b><br>
    Tanyakan harga, pilihan produk, status pesanan, atau minta saya mengisi keranjang.</div>`;
  return {
    title: 'Asisten Dua Saudara', theme: 'dark', tab: '',
    html: `<div class="page narrow chat-page">
      <div class="chat-head">${pageHead('Asisten Dua Saudara', '#beranda')}
        <button type="button" class="btn btn-text btn-sm" data-act="chat-reset">${icon('refresh')} Mulai ulang</button></div>
      <p class="muted small">Asisten offline: jawaban otomatis dari data toko, tanpa AI.</p>
      <div class="chat-log" id="chat-log">${intro}${messages.map((m) => `<div class="bubble ${m.from}">${m.html}</div>`).join('')}</div>
      <div class="chips">${SUGGESTIONS.map((s) => `<button type="button" class="chip" data-act="chat-suggest">${s}</button>`).join('')}</div>
      <form class="chat-form" data-form="chat"><input name="text" placeholder="Tanya soal produk atau harga..." autocomplete="off" aria-label="Pesan">
        <button class="btn btn-gold" type="submit" title="Kirim">${icon('send')}</button></form>
    </div>`,
    mount() {
      const log = document.getElementById('chat-log');
      log.scrollTop = log.scrollHeight;
    },
  };
}

function sendChat(text) {
  const clean = text.trim();
  if (!clean) return;
  Chat.add('me', esc(clean));
  Chat.add('bot', assistantReply(clean));
}

function chatProductList(list) {
  return `<ul class="chat-products">${list.map((p) => {
    const ok = Stock.isAvailable(p.id);
    return `<li><a href="#produk-${p.id}"><b>${esc(p.name)}</b></a><span>${p.karat}K · ${gramLabel(p.weightGram)} · <b class="gold">${rupiah(Gold.priceOf(p))}</b></span>
      ${ok ? `<button type="button" class="btn btn-outline btn-xs" data-act="add" data-id="${p.id}">+ Keranjang</button>` : '<small class="muted">Stok habis</small>'}</li>`;
  }).join('')}</ul>`;
}

/** Mencari produk dari kata dalam pertanyaan: kategori, Antam, berat, kadar. */
function findProducts(t) {
  let list = PRODUCTS;
  let matched = false;
  const cats = { cincin: 'Cincin', kalung: 'Kalung', gelang: 'Gelang', anting: 'Anting', antam: 'Logam Mulia', 'logam mulia': 'Logam Mulia', batangan: 'Logam Mulia', investasi: 'Logam Mulia' };
  for (const [word, cat] of Object.entries(cats)) {
    if (t.includes(word)) { list = list.filter((p) => p.category === cat); matched = true; break; }
  }
  const gram = t.match(/(\d+(?:[.,]\d+)?)\s*(?:gram|gr|g)\b/);
  if (gram) {
    const w = parseFloat(gram[1].replace(',', '.'));
    const byWeight = list.filter((p) => Math.abs(p.weightGram - w) < 0.01);
    if (byWeight.length) { list = byWeight; matched = true; }
  }
  const karat = t.match(/\b(24|22|18|16)\s*k\b/);
  if (karat) { list = list.filter((p) => p.karat === Number(karat[1])); matched = true; }
  for (const p of PRODUCTS) {
    if (t.includes(p.name.toLowerCase())) return [p];
  }
  return matched ? list : [];
}

function assistantReply(text) {
  const t = text.toLowerCase();
  const me = Auth.current?.email;

  const idMatch = text.match(/DS-?\d{4,7}/i);
  if (idMatch) {
    const id = idMatch[0].toUpperCase().replace(/^DS-?/, 'DS-');
    const o = Orders.byId(id);
    if (!o || (o.customerEmail !== me && !Auth.isAdmin)) return `Pesanan <b>${esc(id)}</b> tidak ditemukan di akun Anda.`;
    return `Pesanan <b>${o.id}</b> sekarang: <b>${orderStatus(o).label}</b> (${orderStatus(o).info}).<br>
      Total ${rupiah(orderTotal(o))} · ${isCourier(o) ? 'kirim via kurir' : 'ambil di toko'}.<br><a class="link" href="#pesanan-${o.id}">Buka halaman lacak →</a>`;
  }

  const products = findProducts(t);

  if (/(tambah|masukkan|masukin|taruh).*(keranjang)|beli\b/.test(t)) {
    if (products.length === 1) {
      const p = products[0];
      if (!Stock.isAvailable(p.id)) return `Maaf, <b>${esc(p.name)}</b> sedang habis.`;
      const qtyMatch = t.match(/(\d+)\s*(?:buah|pcs|biji|keping)/);
      const qty = qtyMatch ? Math.min(99, Number(qtyMatch[1])) : 1;
      Cart.change(p.id, qty);
      App.renderChrome();
      return `✓ <b>${esc(p.name)}</b> × ${qty} sudah masuk keranjang (${rupiah(Gold.priceOf(p) * qty)}).<br>
        Isi keranjang sekarang ${Cart.count} barang, subtotal ${rupiah(Cart.subtotal())}. <a class="link" href="#keranjang">Lihat keranjang →</a>`;
    }
    if (products.length > 1) return `Produk mana yang ingin ditambahkan?${chatProductList(products)}`;
  }

  if (/rekomendasi|hadiah|kado|lamaran|tunangan|nikah|ulang tahun/.test(t)) {
    const picks = /lamaran|tunangan|nikah/.test(t) ? PRODUCTS.filter((p) => p.category === 'Cincin') : PRODUCTS.filter((p) => p.featured);
    return `Beberapa pilihan yang sering dijadikan hadiah:${chatProductList(picks)}Semua perhiasan disertai surat emas toko (berat & kadar).`;
  }

  if (products.length) return `Ini produk yang cocok:${chatProductList(products)}Harga dihitung dari harga emas terbaru${Gold.isSimulated ? ' (simulasi)' : ''}.`;

  if (/harga|kurs|berapa|price/.test(t)) {
    const antam = [1, 5, 10].map((w) => `Antam ${w} gr: <b>${rupiah(estimateBuyPrice(Gold.pricePerGram, 24, w, true))}</b>`).join('<br>');
    return `Harga emas 24K hari ini <b>${rupiah(Gold.pricePerGram)}/gram</b>${Gold.isSimulated ? ' (simulasi)' : ''}.<br>${antam}<br>
      Hitung kadar & berat lain di <a class="link" href="#kalkulator">kalkulator</a>.`;
  }
  if (/jam|buka|tutup|operasional|libur/.test(t)) return `Toko buka <b>${STORE.hours}</b> di ${STORE.market}.`;
  if (/alamat|lokasi|di ?mana|peta|arah/.test(t)) return `Toko kami di <b>${STORE.market}</b>, ${STORE.city}.<br><a class="link" target="_blank" rel="noopener" href="${directionsLink(STORE.location)}">Petunjuk arah →</a>`;
  if (/wa\b|whatsapp|kontak|telepon|telp|hubungi|email/.test(t)) return `Hubungi kami lewat WhatsApp/telepon <b>${STORE.phoneLabel}</b> atau email ${STORE.email}.<br><a class="link" href="#kontak">Halaman kontak →</a>`;
  if (/jual|buyback|tukar/.test(t)) return `Toko membeli kembali emas Anda:<br>${BUYBACK_TYPES.map((b) => `${b.label}: ${Math.round(b.rate * 100)}% dari nilai emas`).join('<br>')}<br>
    <a class="link" href="#kalkulator-jual">Hitung perkiraan uang diterima →</a>`;
  if (/sertifikat|surat|asli|keaslian/.test(t)) return 'Logam mulia disertai <b>sertifikat Antam</b> (cek keaslian lewat aplikasi CertiEye). Perhiasan disertai <b>surat emas toko</b> berisi berat, kadar, dan tanggal beli. Simpan surat agar harga jual kembali lebih tinggi.';
  if (/ongkir|ongkos|kirim|kurir|antar/.test(t)) return `Ambil di toko <b>gratis</b>. Kirim via kurir ${rupiah(COURIER_FEE)} (simulasi) dan bisa dilacak di peta.`;
  if (/bayar|transfer|rekening|cod/.test(t)) return 'Pembayaran bisa lewat <b>transfer bank</b> (rekening tampil setelah pesanan dibuat) atau <b>bayar di toko</b> untuk pesanan ambil di toko.';
  if (/keranjang|cart/.test(t)) {
    if (Cart.isEmpty) return 'Keranjang Anda masih kosong. <a class="link" href="#produk">Lihat katalog →</a>';
    return `Isi keranjang:<br>${Cart.lines().map((l) => `${esc(l.product.name)} × ${l.quantity} = ${rupiah(l.total)}`).join('<br>')}<br>Subtotal <b>${rupiah(Cart.subtotal())}</b>. <a class="link" href="#keranjang">Checkout →</a>`;
  }
  if (/pesanan|lacak|status|order/.test(t)) {
    const mine = Orders.ordersFor(me);
    if (!mine.length) return 'Anda belum punya pesanan.';
    return `Pesanan Anda:<br>${mine.slice(0, 5).map((o) => `<a class="link" href="#pesanan-${o.id}">${o.id}</a>: ${orderStatus(o).label}`).join('<br>')}`;
  }
  if (/halo|hai|hi\b|selamat|assalam/.test(t)) return 'Halo! Ada yang bisa saya bantu? Coba tanyakan harga emas, rekomendasi perhiasan, atau status pesanan.';
  if (/terima kasih|makasih|thanks/.test(t)) return 'Sama-sama! Senang bisa membantu. 😊';

  return `Maaf, saya belum mengerti. Saya bisa membantu soal:<br>• harga emas & produk (cincin, kalung, gelang, anting, Antam)<br>
    • menambah produk ke keranjang<br>• status pesanan (sebutkan nomor DS-...)<br>• jam buka, alamat, pembayaran, ongkir, jual kembali`;
}
