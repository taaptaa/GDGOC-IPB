import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MENUS, migrateLedger, completeSale, requirements, capacity, adjustStock, analyzeSales } from '../src/commerce.js';

const baseProducts = [
  { id: 1, name: 'Kopi Arabika', qty: 6, unit: 'kg', price: 120000, days: 3 },
  { id: 2, name: 'Gula aren', qty: 12, unit: 'pcs', price: 18000, days: 5 },
  { id: 3, name: 'Susu UHT', qty: 8, unit: 'liter', price: 19000, days: 4 },
  { id: 4, name: 'Cokelat bubuk', qty: 29, unit: 'kg', price: 85000, days: 18 },
  { id: 5, name: 'Cup', qty: 240, unit: 'pcs', price: 900, days: 31 },
];
const ledger = () => migrateLedger(null, baseProducts);
const order = (overrides = {}) => ({ id: crypto.randomUUID(), cart: [{ menuId: 'aren', qty: 2 }], discount: 0, method: 'Tunai', tendered: 100000, ...overrides });

test('legacy data migration adds bread without resetting existing stock or decisions', () => {
  const saved = { products: [{ ...baseProducts[0], qty: 1 }, ...baseProducts.slice(1)], sales: [] };
  const next = migrateLedger(saved, []);
  assert.equal(next.products.find(p => p.id === 1).qty, 1);
  assert.equal(next.products.find(p => p.id === 6).qty, 30);
  assert.equal(next.products.length, 6);
  assert.equal(migrateLedger(next, []).products.length, 6);
});

test('paid sale consumes exact grams, ml, packaging and calculates cash change atomically', () => {
  const before = ledger();
  const next = completeSale(before, order(), new Date('2026-12-20T10:00:00Z'));
  const qty = id => next.products.find(p => p.id === id).qty;
  assert.equal(qty(1), 5.964);
  assert.equal(qty(2), 11.92); // 40 g / 500 g per pack
  assert.equal(qty(3), 7.7);
  assert.equal(qty(5), 238);
  assert.equal(qty(4), 29);
  assert.equal(next.sales[0].total, 56000);
  assert.equal(next.sales[0].change, 44000);
  assert.equal(next.movements.length, 4);
  assert.equal(before.products[0].qty, 6);
  assert.equal(before.sales.length, 0);
  assert.equal(next.revision, 1);
});

test('shared ingredients are aggregated across menus; insufficient combined stock rejects whole sale', () => {
  const before = ledger();
  before.products.find(p => p.id === 3).qty = .3;
  const cart = [{ menuId: 'aren', qty: 1 }, { menuId: 'latte', qty: 1 }];
  assert.equal(capacity(before.menus.find(m => m.id === 'aren'), before.products), 2);
  assert.equal(capacity(before.menus.find(m => m.id === 'latte'), before.products), 1);
  assert.throws(() => completeSale(before, order({ cart })), /Stok tidak cukup: Susu UHT/);
  assert.equal(before.products.find(p => p.id === 3).qty, .3);
  assert.equal(before.sales.length, 0);
  assert.equal(before.movements.length, 0);
});

test('receipt discount allocation is exact and duplicate payment does not deduct stock twice', () => {
  const request = order({ cart: [{ menuId: 'aren', qty: 1 }, { menuId: 'roti', qty: 1 }, { menuId: 'americano', qty: 1 }], discount: 10001 });
  const next = completeSale(ledger(), request);
  const sale = next.sales[0];
  assert.equal(sale.total, 57999);
  assert.equal(sale.lines.reduce((sum, l) => sum + l.discount, 0), 10001);
  assert.equal(sale.lines.reduce((sum, l) => sum + l.net, 0), sale.total);
  assert.throws(() => completeSale(next, request), /sudah dicatat/);
  assert.equal(next.sales.length, 1);
});

test('invalid cash, discounts, empty orders and invalid quantities cannot complete', () => {
  for (const patch of [{ tendered: 1 }, { discount: -1 }, { discount: 999999 }, { discount: 0.2 }, { tendered: NaN }, { cart: [] }, { cart: [{ menuId: 'aren', qty: 0 }] }, { cart: [{ menuId: 'aren', qty: 1.5 }] }, { cart: [{ menuId: 'missing', qty: 1 }] }]) {
    assert.throws(() => completeSale(ledger(), order(patch)));
  }
});

test('non-cash requires explicit merchant verification and reference; cash given is not used', () => {
  for (const method of ['QRIS', 'Debit']) {
    assert.throws(() => completeSale(ledger(), order({ method, verified: false, reference: 'REF123' })), /Periksa pembayaran/);
    assert.throws(() => completeSale(ledger(), order({ method, verified: true, reference: ' ' })), /Periksa pembayaran/);
    const next = completeSale(ledger(), order({ method, verified: true, reference: ' REF123 ', tendered: 0 }));
    assert.equal(next.sales[0].reference, 'REF123');
    assert.equal(next.sales[0].change, 0);
    assert.equal(next.sales[0].tendered, next.sales[0].total);
  }
});

test('bundle deducts bread and coffee and recipe edits do not mutate historical snapshots', () => {
  let state = ledger();
  const menu = state.menus.find(m => m.id === 'paket');
  state = { ...state, menus: state.menus.map(m => m.id === menu.id ? { ...m, price: 39000, recipe: m.recipe.map(r => r.productId === 1 ? { ...r, amount: 20 } : r) } : m) };
  const next = completeSale(state, order({ cart: [{ menuId: 'paket', qty: 3 }], tendered: 120000 }));
  assert.equal(next.products.find(p => p.id === 1).qty, 5.94);
  assert.equal(next.products.find(p => p.id === 6).qty, 27);
  assert.equal(next.sales[0].total, 117000);
  assert.equal(next.sales[0].usage.find(u => u.productId === 1).quantity, .06);
  assert.equal(menu.price, 36000);
});

test('stock adjustments log delta and do not alter sales', () => {
  const next = adjustStock(ledger(), 3, 12.5, 'Penerimaan pemasok');
  assert.equal(next.products.find(p => p.id === 3).qty, 12.5);
  assert.equal(next.movements[0].quantity, 4.5);
  assert.equal(next.sales.length, 0);
  assert.throws(() => adjustStock(next, 3, -1, 'stok opname'));
  assert.throws(() => adjustStock(next, 3, 5, ' '));
});

test('previews and cancellations have no stock side effects; exact stock can be depleted to zero', () => {
  const state = ledger(); state.products.find(p => p.id === 1).qty = .018;
  requirements([{ menuId: 'americano', qty: 1 }], state.menus, state.products);
  assert.equal(state.products.find(p => p.id === 1).qty, .018);
  const next = completeSale(state, order({ cart: [{ menuId: 'americano', qty: 1 }] }));
  assert.equal(next.products.find(p => p.id === 1).qty, 0);
  assert.equal(capacity(DEFAULT_MENUS[0], next.products), 0);
  assert.throws(() => completeSale(next, order({ cart: [{ menuId: 'americano', qty: 1 }] })), /Stok tidak cukup/);
});

test('analysis handles date boundaries, discounts, new products, losers and excludes unpaid/future sales', () => {
  const now = new Date(2026, 11, 20, 12);
  const sale = (day, lines, status = 'paid') => ({ id: crypto.randomUUID(), createdAt: new Date(2026, 11, day, 12).toISOString(), status, total: lines.reduce((s, l) => s + l.net, 0), lines });
  const line = (menuId, qty, net = qty * 10000) => ({ menuId, qty, net, name: menuId });
  const sales = [sale(13, [line('aren', 5), line('roti', 10)]), sale(14, [line('aren', 8), line('roti', 2)]), sale(20, [line('aren', 2, 15000), line('chocolate', 4)]), sale(6, [line('roti', 999)]), sale(21, [line('roti', 999)]), sale(20, [line('roti', 999)], 'pending')];
  const a = analyzeSales(sales, DEFAULT_MENUS, 7, now);
  assert.equal(a.gainer.id, 'aren'); assert.equal(a.gainer.delta, 5); assert.equal(a.gainer.percent, 100);
  assert.equal(a.loser.id, 'roti'); assert.equal(a.loser.delta, -8); assert.equal(a.loser.percent, -80);
  assert.equal(a.current.length, 2); assert.equal(a.previous.length, 1);
  assert.equal(a.rows.find(r => r.id === 'chocolate').percent, null);
  assert.equal(a.total, 155000);
  assert.equal(a.rows.find(r => r.id === 'aren').revenue, 95000);
  assert.equal(a.rows.find(r => r.id === 'latte').qty, 0);
});

test('empty and all-growing periods never invent a top loser or infinite growth percent', () => {
  const empty = analyzeSales([], DEFAULT_MENUS);
  assert.equal(empty.gainer, null); assert.equal(empty.loser, null); assert.equal(empty.total, 0);
  const next = completeSale(ledger(), order());
  const a = analyzeSales(next.sales, next.menus);
  assert.equal(a.gainer.id, 'aren'); assert.equal(a.gainer.percent, null); assert.equal(a.loser, null);
});
