export const ROLE_CONFIG = {
  owner: { label: 'Owner', description: 'Seluruh operasional, penjualan, stok, pemasaran, dan pengaturan.', home: 'ringkasan', pages: ['ringkasan', 'stok', 'pemasaran', 'aktivitas', 'laporan', 'pengaturan'] },
  cashier: { label: 'Kasir', description: 'Melayani pesanan, mencatat pembayaran, dan melihat riwayat transaksi kasir.', home: 'aktivitas', pages: ['aktivitas'] },
  logistics: { label: 'Manajer logistik', description: 'Mengatur bahan, takaran menu, dan keputusan pembelian stok.', home: 'stok', pages: ['stok'] },
  marketing: { label: 'Tim marketing', description: 'Merencanakan kampanye dan memantau performa penjualan menu.', home: 'pemasaran', pages: ['pemasaran', 'laporan'] },
};

// Credentials are deliberately public demo fixtures. Replace with server-managed identity before deployment.
export const DEMO_USERS = [
  { id: 'owner', role: 'owner', name: 'Rani Putri', email: 'owner@laris.demo', password: 'owner1234' },
  { id: 'cashier', role: 'cashier', name: 'Dina Pratiwi', email: 'kasir@laris.demo', password: 'kasir1234' },
  { id: 'logistics', role: 'logistics', name: 'Bima Saputra', email: 'logistik@laris.demo', password: 'stok1234' },
  { id: 'marketing', role: 'marketing', name: 'Nadia Putri', email: 'marketing@laris.demo', password: 'promo1234' },
];

export const canAccess = (role, page) => Boolean(ROLE_CONFIG[role]?.pages.includes(page));
export const permittedPage = (role, page) => canAccess(role, page) ? page : ROLE_CONFIG[role]?.home || 'ringkasan';
export function authenticate(role, email, password) {
  return DEMO_USERS.find(user => user.role === role && user.email.toLowerCase() === email.trim().toLowerCase() && user.password === password) || null;
}
export function restoreSession() {
  try {
    const data = JSON.parse(sessionStorage.getItem('laris:session'));
    if (!data || typeof data.id !== 'string') return null;
    const user = DEMO_USERS.find(item => item.id === data.id && item.role === data.role);
    return user ? { id: user.id, role: user.role, name: user.name, email: user.email } : null;
  } catch { return null; }
}
export function saveSession(user) {
  const safe = { id: user.id, role: user.role, name: user.name, email: user.email };
  sessionStorage.setItem('laris:session', JSON.stringify(safe));
  return safe;
}
export function clearSession() { sessionStorage.removeItem('laris:session'); }
