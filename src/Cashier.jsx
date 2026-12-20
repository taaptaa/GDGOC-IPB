import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Coffee, Croissant, Package, ShoppingBag, Search, Plus, Minus, Trash2, Check, ReceiptText, Banknote, CreditCard, QrCode, Printer, ArrowLeft, X, History, ArrowUpRight, ArrowDownRight, BookOpen, SlidersHorizontal } from 'lucide-react';
import { INGREDIENTS, currency, number, capacity, requirements, completeSale, adjustStock, analyzeSales } from './commerce';
import './cashier.css';

const when = date => new Date(date).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const receiptNumber = sale => `LR-${new Date(sale.createdAt).getTime().toString().slice(-7)}-${sale.id.slice(0, 4).toUpperCase()}`;
function Action({ children, secondary, ...props }) { return <button className={'button ' + (secondary ? 'secondary' : '')} {...props}>{children}</button>; }
function Change({ row }) {
  if (!row) return null;
  return <span className={'sales-change ' + (row.delta > 0 ? 'positive' : row.delta < 0 ? 'negative' : '')}>
    {row.delta > 0 ? <ArrowUpRight size={15}/> : row.delta < 0 ? <ArrowDownRight size={15}/> : null}
    {row.percent === null ? row.qty > 0 ? 'Baru terjual' : 'Belum terjual' : `${row.percent > 0 ? '+' : ''}${number(Math.round(row.percent * 10) / 10)}%`}
  </span>;
}
function Modal({ children, title, onClose, className = '' }) {
  const ref = useRef();
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const focus = document.activeElement; const node = ref.current; node.showModal(); return () => { node.close(); focus?.isConnected && focus.focus(); }; }, []);
  return createPortal(<dialog ref={ref} className={'pos-dialog ' + className} aria-labelledby="pos-dialog-title" onCancel={e => { e.preventDefault(); close.current(); }} onClick={e => { if (e.target === ref.current) close.current(); }}>
    <div className="pos-dialog-heading no-print"><h2 id="pos-dialog-title">{title}</h2><button className="icon-button" aria-label="Tutup" onClick={onClose}><X size={22}/></button></div>{children}
  </dialog>, document.body);
}

export function Receipt({ sale, store, onClose }) {
  return <Modal title="Pembayaran selesai" className="receipt-dialog" onClose={onClose}>
    <div className="receipt-paper" id="sale-receipt">
      <div className="receipt-brand"><strong>{store}</strong><span>Struk pembayaran</span></div>
      <div className="receipt-meta"><span>{receiptNumber(sale)}</span><span>{when(sale.createdAt)}</span><span>{sale.customer} · {sale.service}{sale.table ? ` · Meja ${sale.table}` : ''}</span></div>
      <div className="receipt-items">{sale.lines.map(l => <div key={l.menuId}><span><strong>{l.name}</strong><small>{l.qty} × {currency(l.price)}{l.discount ? ` · diskon ${currency(l.discount)}` : ''}</small></span><strong>{currency(l.net)}</strong></div>)}</div>
      <dl className="receipt-totals"><div><dt>Subtotal</dt><dd>{currency(sale.subtotal)}</dd></div><div><dt>Diskon</dt><dd>−{currency(sale.discount)}</dd></div><div className="receipt-total"><dt>Total</dt><dd>{currency(sale.total)}</dd></div><div><dt>{sale.method === 'Tunai' ? 'Tunai diterima' : sale.method}</dt><dd>{currency(sale.tendered)}</dd></div>{sale.method === 'Tunai' && <div><dt>Kembalian</dt><dd>{currency(sale.change)}</dd></div>}{sale.reference && <div><dt>Referensi</dt><dd>{sale.reference}</dd></div>}</dl>
      {sale.note && <p className="receipt-note">Catatan: {sale.note}</p>}<p className="receipt-thanks">Terima kasih sudah mampir.<br/>Pembayaran dicatat manual oleh kasir.</p>
    </div><div className="dialog-actions no-print"><Action secondary onClick={() => window.print()}><Printer size={17}/>Cetak struk</Action><Action onClick={onClose}>Pesanan berikutnya <Plus size={17}/></Action></div>
  </Modal>;
}

export function Cashier({ ledger, commitLedger, events, store, onNavigate, role = 'owner' }) {
  const [view, setView] = useState('kasir');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [customer, setCustomer] = useState('');
  const [service, setService] = useState('Bawa pulang');
  const [table, setTable] = useState('');
  const [note, setNote] = useState('');
  const [discount, setDiscount] = useState('');
  const [method, setMethod] = useState('Tunai');
  const [tendered, setTendered] = useState('');
  const [reference, setReference] = useState('');
  const [verified, setVerified] = useState(false);
  const [payment, setPayment] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cancel, setCancel] = useState(false);
  const [orderVisible, setOrderVisible] = useState(false);
  const orderPanel = useRef();
  const submitting = useRef(false);
  const orderId = useRef(crypto.randomUUID());
  const errorRef = useRef();
  const { products, menus, sales } = ledger;
  useEffect(() => {
    if (view !== 'kasir' || !orderPanel.current) return;
    const observer = new IntersectionObserver(([entry]) => setOrderVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(orderPanel.current);
    return () => observer.disconnect();
  }, [view]);
  let summary;
  try { summary = requirements(cart, menus, products); } catch (e) { summary = { lines: [], usage: [], subtotal: 0, issue: e.message }; }
  const total = summary.subtotal - Number(discount || 0);
  const shortage = summary.usage.some(u => u.shortage);
  const discountInvalid = !Number.isSafeInteger(Number(discount || 0)) || total < 0 || Number(discount || 0) < 0;
  const visible = menus.filter(m => (category === 'Semua' || m.category === category) && m.name.toLowerCase().includes(query.toLowerCase()));
  const today = analyzeSales(sales, menus, 1);
  function changeQty(menuId, delta) {
    setError('');
    setCart(current => {
      const existing = current.find(l => l.menuId === menuId);
      const qty = (existing?.qty || 0) + delta;
      return qty <= 0 ? current.filter(l => l.menuId !== menuId) : existing ? current.map(l => l.menuId === menuId ? { ...l, qty: Math.min(999, qty) } : l) : [...current, { menuId, qty }];
    });
  }
  function reset() { setCart([]); setCustomer(''); setTable(''); setNote(''); setDiscount(''); setTendered(''); setReference(''); setVerified(false); setError(''); setPayment(false); orderId.current = crypto.randomUUID(); }
  async function pay(e) {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setBusy(true); setError('');
    try {
      const next = await commitLedger(current => completeSale(current, { id: orderId.current, cart, customer, service, table, note, discount, method, tendered, reference, verified }));
      const completed = next.sales.find(s => s.id === orderId.current);
      reset(); setReceipt(completed);
    } catch (e) { setError(e.message); requestAnimationFrame(() => errorRef.current?.focus()); }
    finally { submitting.current = false; setBusy(false); }
  }
  const categories = ['Semua', ...new Set(menus.map(m => m.category))];
  return <>
    <div className="pos-toolbar"><div className="pos-tabs" aria-label="Tampilan kasir">{[['kasir', 'Kasir', ShoppingBag], ['pembayaran', 'Riwayat pembayaran', ReceiptText], ...(role === 'owner' ? [['usaha', 'Aktivitas usaha', History]] : [])].map(([id, label, Icon]) => <button key={id} aria-pressed={view === id} className={view === id ? 'selected' : ''} onClick={() => setView(id)}><Icon size={17}/>{label}</button>)}</div><span className="status good"><span className="open-dot"/>Stok terhubung</span></div>
    {view === 'kasir' && <><div className="cashier-metrics"><span><Banknote size={18}/>Penjualan hari ini <strong>{currency(today.total)}</strong></span><span><ReceiptText size={18}/><strong>{today.current.length}</strong> transaksi lunas</span><span><ShoppingBag size={18}/><strong>{today.items}</strong> menu terjual</span></div>
      <div className="pos-layout"><section className="pos-menu"><div className="pos-catalog-heading"><div><h2>Menu kedai</h2><p>Pilih menu untuk pesanan pelanggan.</p></div>{role === 'owner' && <button className="text-button" onClick={() => onNavigate('stok')}><BookOpen size={16}/>Lihat takaran</button>}</div><label className="search pos-search"><Search size={18}/><input aria-label="Cari menu kasir" placeholder="Cari kopi, minuman, atau makanan…" value={query} onChange={e => setQuery(e.target.value)}/></label><div className="category-list">{categories.map(c => <button key={c} className={category === c ? 'selected' : ''} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <div className="menu-grid">{visible.map(m => { const available = capacity(m, products); const count = cart.find(l => l.menuId === m.id)?.qty || 0; return <article className={'menu-card menu-' + m.id} key={m.id}><div className="menu-art" aria-hidden="true">{m.category === 'Makanan' ? <Croissant size={45} strokeWidth={1.3}/> : m.category === 'Paket' ? <span><Coffee size={37} strokeWidth={1.3}/><Croissant size={32} strokeWidth={1.3}/></span> : <Coffee size={45} strokeWidth={1.3}/>}<span>{m.category}</span></div><div className="menu-card-body"><div className="menu-title"><h3>{m.name}</h3>{count > 0 && <span className="menu-count">{count}</span>}</div><p>{m.description}</p><span className={'menu-capacity ' + (!available ? 'sold-out' : '')}>{available ? `Bahan cukup untuk ${available} porsi` : 'Bahan habis'}</span><div className="menu-price"><strong>{currency(m.price)}</strong><button className="add-menu" aria-label={'Tambah ' + m.name} disabled={!available || count >= available} onClick={() => changeQty(m.id, 1)}><Plus size={19}/></button></div></div></article>; })}</div>{!visible.length && <div className="empty">Menu tidak ditemukan. Coba kata lain.</div>}
      </section><aside className="card order-panel" ref={orderPanel}><div className="section-head"><div><h2>Pesanan pelanggan</h2><p>{cart.reduce((n, l) => n + l.qty, 0)} item dalam keranjang</p></div><ShoppingBag size={22}/></div><label>Nama pelanggan<input name="customer" value={customer} maxLength={60} onChange={e => setCustomer(e.target.value)} placeholder="Opsional, mis. Ibu Rani" autoComplete="off"/></label><div className="service-options">{['Bawa pulang', 'Makan di tempat'].map(s => <button key={s} aria-pressed={service === s} className={service === s ? 'selected' : ''} onClick={() => setService(s)}>{s}</button>)}</div>{service === 'Makan di tempat' && <label>Nomor meja<input value={table} maxLength={15} onChange={e => setTable(e.target.value)} placeholder="Mis. 03"/></label>}
        <div className="cart-lines">{!cart.length ? <div className="cart-empty"><ShoppingBag size={35} strokeWidth={1.2}/><strong>Mulai pesanan baru</strong><p>Menu yang dipilih akan muncul di sini.</p></div> : cart.map(item => { const m = menus.find(m => m.id === item.menuId); return <div className="cart-line" key={item.menuId}><div className="cart-line-head"><strong>{m?.name}</strong><button className="remove-line" aria-label={'Hapus ' + m?.name} onClick={() => setCart(v => v.filter(i => i.menuId !== item.menuId))}><Trash2 size={16}/></button></div><div className="cart-line-bottom"><div className="quantity-control"><button aria-label={'Kurangi ' + m?.name} onClick={() => changeQty(item.menuId, -1)}><Minus size={15}/></button><output aria-label={'Jumlah ' + m?.name}>{item.qty}</output><button aria-label={'Tambah jumlah ' + m?.name} onClick={() => changeQty(item.menuId, 1)}><Plus size={15}/></button></div><strong>{currency((m?.price || 0) * item.qty)}</strong></div></div>; })}</div>
        {cart.length > 0 && <><label>Catatan pesanan<textarea value={note} onChange={e => setNote(e.target.value)} maxLength={200} placeholder="Mis. tanpa es, gula terpisah…" rows={2}/></label><label>Diskon pesanan (Rp)<input aria-label="Diskon pesanan" type="number" min="0" max={summary.subtotal} step="1" value={discount} onChange={e => setDiscount(e.target.value)} placeholder="0"/></label><div className="order-total"><span>Subtotal <strong>{currency(summary.subtotal)}</strong></span><span>Diskon <strong>−{currency(Number(discount || 0))}</strong></span><span className="grand-total">Total bayar <strong>{currency(Math.max(0, total))}</strong></span><small>Harga final. Tanpa pajak atau biaya tambahan.</small></div><details className="stock-preview"><summary>Pemakaian bahan pesanan ini</summary>{summary.usage.map(u => <div key={u.productId} className={u.shortage ? 'stock-shortage' : ''}><span>{u.name}</span><span>{number(u.quantity)} {u.unit}{u.shortage ? ' · Kurang' : ''}</span></div>)}</details></>}
        {(shortage || summary.issue || discountInvalid) && <p className="pos-error" role="alert">{summary.issue || (discountInvalid ? 'Periksa diskon; nilainya tidak boleh melebihi subtotal.' : 'Bahan tidak mencukupi untuk seluruh keranjang. Kurangi pesanan atau sesuaikan stok.')}</p>}
        <Action disabled={!cart.length || shortage || discountInvalid || !!summary.issue} onClick={() => { setError(''); setPayment(true); }}>Lanjut pembayaran <ArrowUpRight size={18}/></Action>{cart.length > 0 && <button className="text-button cancel-order" onClick={() => setCancel(true)}>Batalkan pesanan</button>}<p className="order-hint">Stok berkurang hanya setelah pembayaran diselesaikan.</p>
      </aside></div>{cart.length > 0 && !orderVisible && <button className="mobile-cart-shortcut" onClick={() => orderPanel.current?.scrollIntoView({ block: 'start', behavior: 'instant' })}><span><ShoppingBag size={19}/>Lihat pesanan ({cart.reduce((n, l) => n + l.qty, 0)})</span><strong>{currency(Math.max(0, total))}</strong></button>}</>}
    {view === 'pembayaran' && <section className="card"><div className="section-head"><div><h2>Riwayat pembayaran</h2><p>{sales.length} transaksi lunas. Pilih transaksi untuk melihat atau mencetak struk.</p></div></div>{sales.length ? <div className="table-scroll"><table><thead><tr><th>Transaksi</th><th>Pelanggan</th><th>Menu</th><th>Metode</th><th>Total</th><th>Struk</th></tr></thead><tbody>{sales.map(s => <tr key={s.id}><td><strong>{receiptNumber(s)}</strong><small className="block-muted">{when(s.createdAt)}</small></td><td>{s.customer}<small className="block-muted">{s.service}</small></td><td>{s.lines.reduce((sum, l) => sum + l.qty, 0)} item</td><td><span className="status good">{s.method} · Lunas</span></td><td><strong>{currency(s.total)}</strong></td><td><button className="text-button" onClick={() => setReceipt(s)}><ReceiptText size={16}/>Lihat struk</button></td></tr>)}</tbody></table></div> : <div className="empty"><ReceiptText size={40}/><h2>Belum ada pembayaran.</h2><p>Transaksi akan muncul setelah pembayaran kasir selesai.</p></div>}</section>}
    {view === 'usaha' && role === 'owner' && <section className="card"><div className="section-head"><div><h2>Riwayat keputusan & stok</h2><p>Aktivitas usaha serta bahan masuk dan keluar.</p></div></div>{[...events.map(e => ({ ...e, sort: e.timestamp || 0 })), ...ledger.movements.map(m => ({ id: m.id, title: `${m.quantity < 0 ? 'Bahan terpakai' : 'Bahan masuk'}: ${m.name}`, detail: `${m.quantity > 0 ? '+' : ''}${number(m.quantity)} ${m.unit} · ${m.reason}`, time: when(m.createdAt), sort: new Date(m.createdAt).getTime() }))].sort((a, b) => b.sort - a.sort).map(e => <div className="event" key={e.id}><span className="metric-icon sage"><History size={21}/></span><div><strong>{e.title}</strong><p>{e.detail}</p><small>{e.time}</small></div></div>)}{!events.length && !ledger.movements.length && <div className="empty">Belum ada aktivitas usaha.</div>}</section>}
    {cancel && <Modal title="Batalkan pesanan ini?" onClose={() => setCancel(false)}><p>Keranjang akan dikosongkan. Belum ada stok atau pembayaran yang berubah.</p><div className="dialog-actions"><Action secondary onClick={() => setCancel(false)}>Lanjutkan pesanan</Action><Action onClick={() => { reset(); setCancel(false); }}>Ya, batalkan</Action></div></Modal>}
    {payment && <Modal title="Selesaikan pembayaran" onClose={() => { if (!busy) { setPayment(false); setError(''); } }}><form onSubmit={pay}><div className="payment-total"><span>Total pembayaran</span><strong>{currency(Math.max(0, total))}</strong><small>{customer || 'Pelanggan umum'} · {service}</small></div><div className="payment-methods">{[['Tunai', Banknote], ['QRIS', QrCode], ['Debit', CreditCard]].map(([m, Icon]) => <button type="button" key={m} className={method === m ? 'selected' : ''} aria-pressed={method === m} onClick={() => { setMethod(m); setVerified(false); setReference(''); setError(''); }}><Icon size={22}/>{m}</button>)}</div>
      {method === 'Tunai' ? <><label>Uang diterima (Rp)<input aria-label="Uang diterima" name="tendered" type="number" required min={Math.max(0, total)} max="1000000000000" step="1" value={tendered} onChange={e => setTendered(e.target.value)} autoFocus/></label><div className="quick-cash">{[...new Set([Math.max(0, total), Math.ceil(total / 50000) * 50000, Math.ceil(total / 100000) * 100000])].map(n => <button type="button" key={n} onClick={() => setTendered(String(n))}>{n === total ? 'Uang pas' : currency(n)}</button>)}</div><div className="change-due"><span>Kembalian</span><strong>{currency(Math.max(0, Number(tendered || 0) - total))}</strong></div></> : <><div className="notice"><CreditCard size={22}/><span>Gunakan QRIS atau EDC kedai. Periksa dana masuk pada aplikasi merchant sebelum menandai pembayaran diterima.</span></div><label>Nomor referensi pembayaran<input name="reference" value={reference} maxLength={80} required onChange={e => setReference(e.target.value)} placeholder="Nomor transaksi QRIS / EDC"/></label><label className="check-label payment-check"><input type="checkbox" required checked={verified} onChange={e => setVerified(e.target.checked)}/>Saya sudah memverifikasi pembayaran diterima.</label></>}
      {error && <p className="pos-error" role="alert" tabIndex="-1" ref={errorRef}>{error}</p>}<p className="order-hint">Transaksi dan pemakaian bahan dicatat bersama di browser ini. Tidak terhubung ke payment gateway.</p><Action disabled={busy || shortage || discountInvalid || !!summary.issue}>{busy ? 'Menyimpan transaksi…' : 'Selesaikan pembayaran'}<Check size={18}/></Action>
    </form></Modal>}
    {receipt && <Receipt sale={receipt} store={store} onClose={() => setReceipt(null)}/>}
  </>;
}

export function RecipeInventory({ ledger, commitLedger, notify }) {
  const [view, setView] = useState('resep');
  const [editing, setEditing] = useState(null);
  const [adjusting, setAdjusting] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <section className="card recipe-section"><div className="section-head"><div><h2>Takaran menu & pemakaian bahan</h2><p>Takaran per porsi dipakai langsung oleh kasir. Gula aren: 1 kemasan = 500 g.</p></div><div className="segmented"><button className={view === 'resep' ? 'selected' : ''} aria-pressed={view === 'resep'} onClick={() => setView('resep')}>Takaran menu</button><button className={view === 'mutasi' ? 'selected' : ''} aria-pressed={view === 'mutasi'} onClick={() => setView('mutasi')}>Mutasi stok</button></div></div>
    {view === 'resep' ? <><div className="recipe-grid">{ledger.menus.map(menu => <article className="recipe-card" key={menu.id}><div><h3>{menu.name}</h3><span>{currency(menu.price)} / porsi</span></div><ul>{menu.recipe.map(r => <li key={r.productId}><span>{ledger.products.find(p => p.id === r.productId)?.name || 'Bahan tidak tersedia'}</span><strong>{number(r.amount)} {INGREDIENTS[r.productId]?.unit}</strong></li>)}</ul><button className="text-button" onClick={() => { setError(''); setEditing(menu); }}><SlidersHorizontal size={16}/>Ubah takaran & harga</button></article>)}</div><div className="stock-adjustments"><h3>Stok aktual & penerimaan bahan</h3><p>Barang diterima atau hasil stok opname? Sesuaikan jumlah yang benar-benar tersedia.</p><div>{ledger.products.map(p => <button key={p.id} className="button secondary" onClick={() => { setError(''); setAdjusting(p); }}><Package size={15}/>{p.name}: {number(p.qty)} {p.unit}</button>)}</div></div></> : ledger.movements.length ? <div className="table-scroll"><table><thead><tr><th>Waktu</th><th>Bahan</th><th>Perubahan</th><th>Keterangan</th></tr></thead><tbody>{ledger.movements.map(m => <tr key={m.id}><td>{when(m.createdAt)}</td><td>{m.name}</td><td className={m.quantity < 0 ? 'negative' : 'positive'}>{m.quantity > 0 ? '+' : ''}{number(m.quantity)} {m.unit}</td><td>{m.reason}{m.saleId && <small className="block-muted">Transaksi {m.saleId.slice(0, 8)}</small>}</td></tr>)}</tbody></table></div> : <div className="empty">Belum ada pemakaian atau penyesuaian stok. Pembayaran kasir akan mencatatnya di sini.</div>}
    {editing && <Modal title={'Takaran ' + editing.name} onClose={() => setEditing(null)}><form onSubmit={async e => { e.preventDefault(); const data = new FormData(e.currentTarget); const recipe = editing.recipe.map(r => ({ ...r, amount: Number(data.get(String(r.productId))) })); const price = Number(data.get('price')); if (!Number.isSafeInteger(price) || price < 1 || price > 1e9 || recipe.some(r => !Number.isFinite(r.amount) || r.amount <= 0 || r.amount > 100000)) { setError('Isi harga dan seluruh takaran dengan nilai positif yang valid.'); return; } setBusy(true); try { await commitLedger(current => ({ ...current, menus: current.menus.map(m => m.id === editing.id ? { ...m, price, recipe } : m), revision: current.revision + 1 })); setEditing(null); notify('Takaran dan harga menu berhasil disimpan.'); } catch (e) { setError(e.message); } finally { setBusy(false); } }}><p>Perubahan berlaku untuk transaksi berikutnya. Struk lama tetap memakai harga dan takaran saat transaksi.</p><label>Harga jual per porsi (Rp)<input name="price" type="number" min="1" max="1000000000" step="1" required defaultValue={editing.price}/></label>{editing.recipe.map(r => <label key={r.productId}>{ledger.products.find(p => p.id === r.productId)?.name} ({INGREDIENTS[r.productId]?.unit} / porsi)<input name={String(r.productId)} type="number" min="0.001" max="100000" step="0.001" defaultValue={r.amount} required/></label>)}{error && <p className="pos-error" role="alert">{error}</p>}<Action disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan takaran'}</Action></form></Modal>}
    {adjusting && <Modal title={'Sesuaikan ' + adjusting.name} onClose={() => setAdjusting(null)}><form onSubmit={async e => { e.preventDefault(); const data = new FormData(e.currentTarget); setBusy(true); try { await commitLedger(current => adjustStock(current, adjusting.id, Number(data.get('quantity')), String(data.get('reason')))); setAdjusting(null); notify('Stok aktual dan mutasi berhasil disimpan.'); } catch (e) { setError(e.message); } finally { setBusy(false); } }}><p>Isi jumlah total yang tersedia sekarang, termasuk barang yang baru diterima.</p><label>Stok aktual ({adjusting.unit})<input name="quantity" type="number" min="0" max="10000000" step="0.000001" defaultValue={adjusting.qty} required/></label><label>Alasan penyesuaian<input name="reason" required maxLength={120} placeholder="Mis. penerimaan bahan dari pemasok"/></label>{error && <p role="alert" className="pos-error">{error}</p>}<Action disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan stok aktual'}</Action></form></Modal>}
  </section>;
}

export function SalesAnalysis({ sales, menus }) {
  const [days, setDays] = useState(7);
  const analysis = analyzeSales(sales, menus, days);
  const { gainer, loser } = analysis;
  function exportSales() {
    const escape = v => '"' + String(v).replaceAll('"', '""') + '"';
    const csv = [['Menu', 'Porsi periode ini', 'Porsi periode sebelumnya', 'Perubahan porsi', 'Omzet bersih (Rp)'], ...analysis.rows.map(r => [r.name, r.qty, r.prevQty, r.delta, r.revenue])].map(row => row.map(escape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `laris-penjualan-${days}-hari.csv`; a.click(); URL.revokeObjectURL(url);
  }
  return <section className="sales-analysis"><div className="section-head"><div><h2>Performa penjualan menu</h2><p>Dihitung dari pembayaran kasir yang sudah selesai.</p></div><label className="analysis-period">Periode<select aria-label="Periode analisis penjualan" value={days} onChange={e => setDays(Number(e.target.value))}><option value="1">Hari ini vs kemarin</option><option value="7">7 hari vs 7 hari sebelumnya</option><option value="30">30 hari vs 30 hari sebelumnya</option></select></label></div><p className="analysis-date">{analysis.start.toLocaleDateString('id-ID')}–{new Date(analysis.end.getTime() - 1).toLocaleDateString('id-ID')} dibandingkan {analysis.previousStart.toLocaleDateString('id-ID')}–{new Date(analysis.start.getTime() - 1).toLocaleDateString('id-ID')}. Peringkat berdasarkan perubahan jumlah porsi.</p>
    <div className="analysis-cards"><article className="card analysis-revenue"><span>Omzet bersih periode ini</span><strong>{currency(analysis.total)}</strong><small>{analysis.current.length} pembayaran · {analysis.items} porsi</small></article><article className="card"><span className="gain-label"><ArrowUpRight size={19}/>Top gainer</span><h3>{gainer?.name || 'Belum ada kenaikan'}</h3>{gainer ? <><strong className="positive">+{gainer.delta} porsi</strong><Change row={gainer}/><small>{gainer.prevQty} → {gainer.qty} porsi{gainer.percent === null ? ' · Belum ada penjualan periode sebelumnya' : ''}</small></> : <p>Belum ada menu dengan peningkatan penjualan.</p>}</article><article className="card"><span className="loss-label"><ArrowDownRight size={19}/>Top loser</span><h3>{loser?.name || 'Belum ada penurunan'}</h3>{loser ? <><strong className="negative">{loser.delta} porsi</strong><Change row={loser}/><small>{loser.prevQty} → {loser.qty} porsi</small></> : <p>Belum ada menu dengan penurunan penjualan.</p>}</article></div>
    <div className="card"><div className="section-head"><div><h2>Penjualan setiap menu</h2><p>Omzet setelah diskon. Menu tanpa penjualan tetap ditampilkan.</p></div><Action secondary onClick={exportSales}>Ekspor penjualan CSV</Action></div><div className="table-scroll"><table><thead><tr><th>Menu</th><th>Porsi saat ini</th><th>Sebelumnya</th><th>Perubahan</th><th>Omzet bersih</th><th>Kontribusi omzet</th></tr></thead><tbody>{analysis.rows.map(r => <tr key={r.id}><td><strong>{r.name}</strong></td><td>{r.qty}</td><td>{r.prevQty}</td><td><Change row={r}/></td><td>{currency(r.revenue)}</td><td><div className="revenue-share"><span style={{ width: `${analysis.total ? r.revenue / analysis.total * 100 : 0}%` }}/></div><small>{analysis.total ? number(Math.round(r.revenue / analysis.total * 1000) / 10) : 0}%</small></td></tr>)}</tbody></table></div>{!analysis.current.length && <p className="footnote">Belum ada penjualan pada periode ini. Selesaikan pembayaran di Kasir untuk mulai menganalisis.</p>}</div>
  </section>;
}

export function ActualSalesChart({ sales, days = 7 }) {
  const daily = Array.from({ length: days }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - days + 1 + i); const end = new Date(d); end.setDate(end.getDate() + 1); return { date: d, value: sales.filter(s => s.status === 'paid' && new Date(s.createdAt) >= d && new Date(s.createdAt) < end).reduce((sum, s) => sum + s.total, 0) }; });
  const max = Math.max(1, ...daily.map(d => d.value));
  return <div className="actual-chart" aria-label={'Penjualan harian selama ' + days + ' hari'}>{daily.map(d => <div className="actual-bar-column" key={d.date.toISOString()}><span className="actual-bar-space" title={d.date.toLocaleDateString('id-ID') + ': ' + currency(d.value)}><span style={{ height: d.value ? Math.max(3, d.value / max * 100) + '%' : '2px' }}/></span><small>{days <= 7 ? d.date.toLocaleDateString('id-ID', { weekday: 'short' }) : d.date.getDate()}</small><span className="sr-only">{currency(d.value)}</span></div>)}</div>;
}
