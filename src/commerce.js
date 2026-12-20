export const currency = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
export const number = value => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(value);
const round = value => Math.round(value * 1e6) / 1e6;

// Recipe amounts use grams, millilitres or pieces. Inventory keeps its original units.
export const INGREDIENTS = {
  1: { unit: 'g', stockUnit: 'kg', factor: 1000 },
  2: { unit: 'g', stockUnit: 'pcs', factor: 500 },
  3: { unit: 'ml', stockUnit: 'liter', factor: 1000 },
  4: { unit: 'g', stockUnit: 'kg', factor: 1000 },
  5: { unit: 'pcs', stockUnit: 'pcs', factor: 1 },
  6: { unit: 'pcs', stockUnit: 'pcs', factor: 1 },
};
export const DEFAULT_MENUS = [
  { id: 'americano', name: 'Americano', category: 'Kopi', price: 22000, description: 'Arabika dengan karakter ringan dan bersih.', recipe: [{ productId: 1, amount: 18 }, { productId: 5, amount: 1 }] },
  { id: 'aren', name: 'Kopi Susu Aren', category: 'Kopi', price: 28000, description: 'Espresso, susu segar, dan manis gula aren.', recipe: [{ productId: 1, amount: 18 }, { productId: 2, amount: 20 }, { productId: 3, amount: 150 }, { productId: 5, amount: 1 }] },
  { id: 'latte', name: 'Caffè Latte', category: 'Kopi', price: 30000, description: 'Espresso dengan susu yang lembut.', recipe: [{ productId: 1, amount: 18 }, { productId: 3, amount: 180 }, { productId: 5, amount: 1 }] },
  { id: 'chocolate', name: 'Cokelat Susu', category: 'Non-kopi', price: 27000, description: 'Cokelat pekat, susu, dan sedikit gula aren.', recipe: [{ productId: 4, amount: 25 }, { productId: 3, amount: 180 }, { productId: 2, amount: 10 }, { productId: 5, amount: 1 }] },
  { id: 'roti', name: 'Roti Panggang', category: 'Makanan', price: 18000, description: 'Roti siap panggang, hangat saat disajikan.', recipe: [{ productId: 6, amount: 1 }] },
  { id: 'paket', name: 'Paket Kopi & Roti', category: 'Paket', price: 36000, description: 'Americano dan satu roti panggang.', recipe: [{ productId: 1, amount: 18 }, { productId: 5, amount: 1 }, { productId: 6, amount: 1 }] },
];
export const breadStock = { id: 6, name: 'Roti siap panggang', detail: 'Makanan · 1 porsi per pcs', qty: 30, unit: 'pcs', days: 7, price: 6000, amount: 30 };

export function migrateLedger(saved, fallback) {
  const products = (saved?.products || fallback).map(p => ({ ...p }));
  if (!products.some(p => p.id === 6)) products.push({ ...breadStock });
  return { products, sales: saved?.sales || [], movements: saved?.movements || [], menus: saved?.menus || DEFAULT_MENUS, revision: saved?.revision || 0 };
}

export function requirements(cart, menus, products) {
  const needs = new Map();
  const lines = cart.map(item => {
    const menu = menus.find(m => m.id === item.menuId);
    if (!menu || !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 999) throw new Error('Jumlah menu harus antara 1 dan 999.');
    if (!menu.recipe?.length) throw new Error('Takaran ' + menu.name + ' belum diatur.');
    for (const ingredient of menu.recipe) {
      const config = INGREDIENTS[ingredient.productId];
      const product = products.find(p => p.id === ingredient.productId);
      if (!config || !product || config.stockUnit !== product.unit || !Number.isFinite(ingredient.amount) || ingredient.amount <= 0) throw new Error('Periksa bahan dan satuan resep ' + menu.name + '.');
      const usage = ingredient.amount * item.qty / config.factor;
      needs.set(product.id, round((needs.get(product.id) || 0) + usage));
    }
    return { menuId: menu.id, name: menu.name, price: menu.price, qty: item.qty, gross: menu.price * item.qty };
  });
  const usage = [...needs].map(([productId, quantity]) => {
    const product = products.find(p => p.id === productId);
    return { productId, name: product.name, quantity, unit: product.unit, available: product.qty, shortage: quantity > product.qty + 1e-8, cost: Math.round(quantity * product.price) };
  });
  return { lines, usage, subtotal: lines.reduce((sum, l) => sum + l.gross, 0) };
}

export function capacity(menu, products) {
  try {
    const { usage } = requirements([{ menuId: menu.id, qty: 1 }], [menu], products);
    return Math.max(0, Math.min(...usage.map(u => Math.floor((u.available + 1e-8) / u.quantity))));
  } catch { return 0; }
}

export function completeSale(ledger, order, now = new Date()) {
  if (ledger.sales.some(s => s.id === order.id)) throw new Error('Transaksi ini sudah dicatat.');
  if (!order.id || !order.cart?.length) throw new Error('Tambahkan menu ke pesanan terlebih dahulu.');
  const { lines, usage, subtotal } = requirements(order.cart, ledger.menus, ledger.products);
  const shortage = usage.filter(u => u.shortage);
  if (shortage.length) throw new Error('Stok tidak cukup: ' + shortage.map(u => u.name).join(', ') + '. Kurangi jumlah pesanan atau sesuaikan stok.');
  const discount = Number(order.discount || 0);
  if (!Number.isSafeInteger(discount) || discount < 0 || discount > subtotal) throw new Error('Diskon harus antara Rp 0 dan subtotal pesanan.');
  const total = subtotal - discount;
  if (!['Tunai', 'QRIS', 'Debit'].includes(order.method)) throw new Error('Pilih metode pembayaran.');
  const tendered = order.method === 'Tunai' ? Number(order.tendered) : total;
  if (!Number.isSafeInteger(tendered) || tendered < total || tendered > 1e12) throw new Error('Uang diterima belum cukup untuk membayar pesanan.');
  if (order.method !== 'Tunai' && (!order.verified || !order.reference?.trim())) throw new Error('Periksa pembayaran dan isi nomor referensi sebelum menyelesaikan transaksi.');
  // Allocate rounding remainder to the last line so the line totals equal the receipt total.
  let allocated = 0;
  const saleLines = lines.map((line, index) => {
    const part = index === lines.length - 1 ? discount - allocated : Math.floor(discount * line.gross / subtotal);
    allocated += part;
    return { ...line, discount: part, net: line.gross - part };
  });
  const sale = {
    id: order.id, createdAt: now.toISOString(), status: 'paid', customer: order.customer?.trim() || 'Pelanggan umum',
    service: order.service === 'Makan di tempat' ? 'Makan di tempat' : 'Bawa pulang', table: order.table?.trim() || '',
    note: order.note?.trim() || '', method: order.method, reference: order.method === 'Tunai' ? '' : order.reference.trim(),
    subtotal, discount, total, tendered, change: tendered - total, lines: saleLines, usage,
  };
  const products = ledger.products.map(p => {
    const item = usage.find(u => u.productId === p.id);
    if (!item) return p;
    const qty = round(Math.max(0, p.qty - item.quantity));
    return { ...p, qty, days: p.qty > 0 ? round(p.days * qty / p.qty) : 0 };
  });
  const movements = usage.map(u => ({ id: `${sale.id}:${u.productId}`, saleId: sale.id, productId: u.productId, name: u.name, quantity: -u.quantity, unit: u.unit, createdAt: sale.createdAt, reason: 'Penjualan kasir' }));
  return { ...ledger, products, sales: [sale, ...ledger.sales], movements: [...movements, ...ledger.movements], revision: ledger.revision + 1 };
}

export function adjustStock(ledger, productId, quantity, reason, now = new Date()) {
  const p = ledger.products.find(p => p.id === productId);
  if (!p || !Number.isFinite(quantity) || quantity < 0 || quantity > 1e7 || !reason.trim()) throw new Error('Isi stok aktual dan alasan penyesuaian yang valid.');
  const amount = round(quantity);
  const delta = round(amount - p.qty);
  if (!delta) throw new Error('Jumlah stok belum berubah.');
  return { ...ledger, products: ledger.products.map(item => item.id === p.id ? { ...item, qty: amount, days: p.qty > 0 ? round(p.days * amount / p.qty) : 7 } : item), movements: [{ id: crypto.randomUUID(), productId, name: p.name, quantity: delta, unit: p.unit, createdAt: now.toISOString(), reason: reason.trim() }, ...ledger.movements], revision: ledger.revision + 1 };
}

export function analyzeSales(sales, menus, days = 7, now = new Date()) {
  // Local calendar dates: today + the previous N-1 days, versus N days immediately before that.
  const end = new Date(now); end.setHours(24, 0, 0, 0);
  const start = new Date(end); start.setDate(start.getDate() - days);
  const previousStart = new Date(start); previousStart.setDate(previousStart.getDate() - days);
  const current = sales.filter(s => s.status === 'paid' && new Date(s.createdAt) >= start && new Date(s.createdAt) < end);
  const previous = sales.filter(s => s.status === 'paid' && new Date(s.createdAt) >= previousStart && new Date(s.createdAt) < start);
  const ids = new Set([...menus.map(m => m.id), ...current.flatMap(s => s.lines.map(l => l.menuId)), ...previous.flatMap(s => s.lines.map(l => l.menuId))]);
  const rows = [...ids].map(id => {
    const a = current.flatMap(s => s.lines).filter(l => l.menuId === id), b = previous.flatMap(s => s.lines).filter(l => l.menuId === id);
    const qty = a.reduce((sum, l) => sum + l.qty, 0), prevQty = b.reduce((sum, l) => sum + l.qty, 0);
    return { id, name: menus.find(m => m.id === id)?.name || a[0]?.name || b[0]?.name || id, qty, prevQty, delta: qty - prevQty, percent: prevQty ? (qty - prevQty) / prevQty * 100 : null, revenue: a.reduce((sum, l) => sum + l.net, 0) };
  }).sort((a, b) => b.revenue - a.revenue || b.qty - a.qty || a.name.localeCompare(b.name));
  const gainers = rows.filter(r => r.delta > 0).sort((a, b) => b.delta - a.delta || b.revenue - a.revenue);
  const losers = rows.filter(r => r.delta < 0).sort((a, b) => a.delta - b.delta || a.revenue - b.revenue);
  return { rows, current, previous, start, end, previousStart, gainer: gainers[0] || null, loser: losers[0] || null, total: current.reduce((sum, s) => sum + s.total, 0), previousTotal: previous.reduce((sum, s) => sum + s.total, 0), items: rows.reduce((sum, r) => sum + r.qty, 0) };
}
