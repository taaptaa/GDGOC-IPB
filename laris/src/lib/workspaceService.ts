import type {
  ActivityLog,
  Campaign,
  GraphicAsset,
  Ingredient,
  JournalEntry,
  MenuItem,
  Purchase,
  PurchaseSuggestion,
  RoleId,
  StockMutation,
  Transaction,
  UserProfile,
  Workspace,
  WorkspaceData,
  WorkspaceMember,
} from '../types';
import {
  buildSeedCampaigns,
  buildSeedIngredients,
  buildSeedMenus,
  buildSeedMutationsAndActivities,
  buildSeedPurchases,
  buildSeedSuggestions,
  buildSeedTransactions,
} from './demoData';
import { makeId, slugifyId, toDateStr } from './format';

const SESSION_KEY = 'laris_proto_session_v1';
const WORKSPACE_KEY = 'laris_proto_workspace_v1';
const DEFAULT_BIZ_NAME = 'Dapur Nusantara';
const DEFAULT_WS_ID = 'dapur-nusantara';

type StoreListener = () => void;
const listeners = new Set<StoreListener>();

function emitChange(): void {
  listeners.forEach((fn) => fn());
}

function emptyWorkspaceData(ws?: Workspace | null, members: WorkspaceMember[] = []): WorkspaceData {
  return {
    workspace: ws ?? null,
    members,
    ingredients: [],
    menus: [],
    purchaseSuggestions: [],
    purchases: [],
    journalEntries: [],
    campaigns: [],
    transactions: [],
    stockMutations: [],
    activities: [],
    graphicAssets: [],
  };
}

function readRawStore(): WorkspaceData {
  if (typeof window === 'undefined') return emptyWorkspaceData();
  try {
    const raw = window.localStorage.getItem(WORKSPACE_KEY);
    if (!raw) return emptyWorkspaceData();
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    return {
      workspace: parsed.workspace ?? null,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients : [],
      menus: Array.isArray(parsed.menus) ? parsed.menus : [],
      purchaseSuggestions: Array.isArray(parsed.purchaseSuggestions) ? parsed.purchaseSuggestions : [],
      purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
      journalEntries: Array.isArray(parsed.journalEntries) ? parsed.journalEntries : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      stockMutations: Array.isArray(parsed.stockMutations) ? parsed.stockMutations : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      graphicAssets: Array.isArray(parsed.graphicAssets) ? parsed.graphicAssets : [],
    };
  } catch {
    return emptyWorkspaceData();
  }
}

function writeRawStore(next: WorkspaceData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(next));
    emitChange();
  } catch (err) {
    throw new Error(extractFriendlyError(err));
  }
}

function sortWorkspaceData(raw: WorkspaceData): WorkspaceData {
  return {
    ...raw,
    purchases: [...raw.purchases].sort((a, b) => b.date.localeCompare(a.date)),
    journalEntries: [...raw.journalEntries].sort((a, b) => b.date.localeCompare(a.date)),
    transactions: [...raw.transactions].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    stockMutations: [...raw.stockMutations].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    activities: [...raw.activities].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
  };
}

function projectByRole(raw: WorkspaceData, role: RoleId): WorkspaceData {
  const sorted = sortWorkspaceData(raw);
  return {
    ...sorted,
    purchases: role === 'owner' || role === 'logistik' ? sorted.purchases : [],
    journalEntries: role === 'owner' || role === 'logistik' ? sorted.journalEntries : [],
    transactions: role === 'owner' || role === 'kasir' || role === 'marketing' ? sorted.transactions : [],
    stockMutations: role === 'owner' || role === 'logistik' || role === 'kasir' ? sorted.stockMutations : [],
  };
}

function pushActivity(
  store: WorkspaceData,
  activity: Omit<ActivityLog, 'id' | 'date' | 'createdAtIso'> & { date?: string; createdAtIso?: string }
): ActivityLog[] {
  const entry: ActivityLog = {
    id: makeId('act'),
    category: activity.category,
    title: activity.title,
    detail: activity.detail,
    actorName: activity.actorName,
    actorUid: activity.actorUid,
    date: activity.date || toDateStr(),
    createdAtIso: activity.createdAtIso || new Date().toISOString(),
  };
  return [entry, ...store.activities].slice(0, 120);
}

export function extractFriendlyError(err: unknown): string {
  if (!err) return 'Terjadi kesalahan pada simulasi lokal.';
  if (err instanceof DOMException && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
    return 'Penyimpanan browser penuh. Hapus beberapa aset SVG atau reset data simulasi di Pengaturan.';
  }
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.toLowerCase().includes('quota')) {
    return 'Penyimpanan browser penuh. Hapus beberapa aset SVG atau reset data simulasi di Pengaturan.';
  }
  return raw;
}

export function loadActiveSession(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserProfile;
    if (!parsed?.uid || !parsed?.role || !parsed?.workspaceId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearActiveSession(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}

export function getStoredWorkspaceMeta(): Workspace | null {
  return readRawStore().workspace;
}

export async function registerSimulationUser(params: {
  displayName: string;
  role: RoleId;
  workspaceName: string;
  workspaceCode: string;
  isDemoMode?: boolean;
}): Promise<UserProfile> {
  const store = readRawStore();
  const cleanName = (params.displayName || 'Pengguna Demo').trim().slice(0, 120);
  const cleanBiz = (params.workspaceName || store.workspace?.businessName || DEFAULT_BIZ_NAME)
    .trim()
    .slice(0, 100);
  const wsId = slugifyId(
    params.workspaceCode || store.workspace?.id || cleanBiz,
    DEFAULT_WS_ID
  );
  const uid = `sim-${params.role}-${slugifyId(cleanName, 'user').slice(0, 20)}`;
  const nowIso = new Date().toISOString();

  const workspace: Workspace = store.workspace
    ? {
        ...store.workspace,
        id: params.role === 'owner' ? wsId : store.workspace.id,
        businessName: params.role === 'owner' ? cleanBiz : store.workspace.businessName,
        updatedAt: nowIso,
      }
    : {
        id: wsId,
        businessName: cleanBiz,
        ownerUid: uid,
        largeTextDefault: false,
        demoSeeded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  const profile: UserProfile = {
    uid,
    email: `${slugifyId(cleanName, 'demo')}@simulasi.laris`,
    displayName: cleanName,
    photoURL: '',
    role: params.role,
    workspaceId: workspace.id,
    isDemoMode: Boolean(params.isDemoMode),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const memberEntry: WorkspaceMember = {
    uid,
    displayName: cleanName,
    role: params.role,
    joinedAt: nowIso,
  };

  const existingMembers = store.members.filter((m) => m.uid !== uid);
  const nextStore: WorkspaceData = {
    ...store,
    workspace,
    members: [memberEntry, ...existingMembers].slice(0, 50),
    activities: pushActivity(store, {
      category: 'sistem',
      title: `${cleanName} masuk ke simulasi`,
      detail: `Peran aktif: ${params.role.toUpperCase()} · Ruang usaha ${workspace.businessName}.`,
      actorName: cleanName,
      actorUid: uid,
    }),
  };

  writeRawStore(nextStore);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  }
  return profile;
}

export interface NewBusinessPayload {
  businessName: string;
  businessType: string;
  establishedYear?: string;
  businessPhone: string;
  businessEmail?: string;
  businessCity: string;
  businessAddress: string;
  nibOrLegal?: string;
  ownerName: string;
  ownerTitle: string;
  ownerPhone: string;
  ownerEmail: string;
  loadSampleData?: boolean;
}

export async function registerNewBusiness(payload: NewBusinessPayload): Promise<UserProfile> {
  const cleanBiz = payload.businessName.trim().slice(0, 100);
  const cleanOwner = payload.ownerName.trim().slice(0, 120);
  const wsId = slugifyId(cleanBiz, DEFAULT_WS_ID);
  const uid = `sim-owner-${slugifyId(cleanOwner, 'pemilik').slice(0, 20)}`;
  const nowIso = new Date().toISOString();

  const workspace: Workspace = {
    id: wsId,
    businessName: cleanBiz,
    ownerUid: uid,
    largeTextDefault: false,
    demoSeeded: false,
    autoRestockBudget: 750_000,
    businessType: payload.businessType.trim().slice(0, 60),
    establishedYear: (payload.establishedYear || '').trim().slice(0, 10),
    businessPhone: payload.businessPhone.trim().slice(0, 30),
    businessEmail: (payload.businessEmail || '').trim().slice(0, 120),
    businessCity: payload.businessCity.trim().slice(0, 80),
    businessAddress: payload.businessAddress.trim().slice(0, 240),
    nibOrLegal: (payload.nibOrLegal || '').trim().slice(0, 60),
    ownerName: cleanOwner,
    ownerTitle: payload.ownerTitle.trim().slice(0, 60),
    ownerPhone: payload.ownerPhone.trim().slice(0, 30),
    ownerEmail: payload.ownerEmail.trim().slice(0, 120),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const profile: UserProfile = {
    uid,
    email: payload.ownerEmail.trim().slice(0, 120) || `${slugifyId(cleanOwner, 'owner')}@simulasi.laris`,
    displayName: cleanOwner,
    photoURL: '',
    role: 'owner',
    workspaceId: wsId,
    isDemoMode: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const memberEntry: WorkspaceMember = {
    uid,
    displayName: cleanOwner,
    role: 'owner',
    joinedAt: nowIso,
  };

  const freshStore = emptyWorkspaceData(workspace, [memberEntry]);
  freshStore.activities = pushActivity(freshStore, {
    category: 'sistem',
    title: `Usaha baru terdaftar: ${cleanBiz}`,
    detail: `${payload.businessType} · Kota ${payload.businessCity} · Pemilik: ${cleanOwner}.`,
    actorName: cleanOwner,
    actorUid: uid,
  });

  writeRawStore(freshStore);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
  }

  if (payload.loadSampleData) {
    await seedInitialWorkspaceData(wsId, uid, cleanOwner);
  }

  return profile;
}

const DEMO_NAMES: Record<RoleId, string> = {
  owner: 'Tamu Owner (Demo)',
  logistik: 'Staf Logistik (Demo)',
  marketing: 'Tim Marketing (Demo)',
  kasir: 'Kasir Demo',
};

export async function enterDemoMode(role: RoleId = 'owner'): Promise<UserProfile> {
  const profile = await registerSimulationUser({
    displayName: DEMO_NAMES[role],
    role,
    workspaceName: DEFAULT_BIZ_NAME,
    workspaceCode: DEFAULT_WS_ID,
    isDemoMode: true,
  });
  const store = readRawStore();
  if (!store.workspace?.demoSeeded || store.ingredients.length === 0 || store.menus.length === 0) {
    await seedInitialWorkspaceData(profile.workspaceId, profile.uid, profile.displayName);
  }
  return profile;
}

export async function switchDemoRole(current: UserProfile, nextRole: RoleId): Promise<UserProfile> {
  return registerSimulationUser({
    displayName: DEMO_NAMES[nextRole],
    role: nextRole,
    workspaceName: getStoredWorkspaceMeta()?.businessName || DEFAULT_BIZ_NAME,
    workspaceCode: current.workspaceId || DEFAULT_WS_ID,
    isDemoMode: true,
  });
}

export function subscribeWorkspaceData(
  _workspaceId: string,
  role: RoleId,
  onUpdate: (partial: Partial<WorkspaceData>) => void,
  onError: (err: unknown) => void
): () => void {
  const push = () => {
    try {
      const store = readRawStore();
      onUpdate(projectByRole(store, role));
    } catch (err) {
      onError(err);
    }
  };

  push();
  listeners.add(push);

  const onStorage = (e: StorageEvent) => {
    if (e.key === WORKSPACE_KEY) push();
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  return () => {
    listeners.delete(push);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

export async function seedInitialWorkspaceData(
  workspaceId: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  const store = readRawStore();
  const ingredients = buildSeedIngredients();
  const menus = buildSeedMenus();
  const purchaseSuggestions = buildSeedSuggestions();
  const { purchases, journalEntries } = buildSeedPurchases(actorUid);
  const campaigns = buildSeedCampaigns();
  const transactions = buildSeedTransactions(ingredients, menus, actorUid, actorName);
  const { mutations, activities } = buildSeedMutationsAndActivities(actorUid, actorName);
  const nowIso = new Date().toISOString();

  const workspace: Workspace = store.workspace
    ? { ...store.workspace, demoSeeded: true, updatedAt: nowIso }
    : {
        id: workspaceId || DEFAULT_WS_ID,
        businessName: DEFAULT_BIZ_NAME,
        ownerUid: actorUid,
        largeTextDefault: false,
        demoSeeded: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  const nextStore: WorkspaceData = {
    workspace,
    members: store.members,
    ingredients,
    menus,
    purchaseSuggestions,
    purchases,
    journalEntries,
    campaigns,
    transactions,
    stockMutations: mutations,
    activities,
    graphicAssets: store.graphicAssets,
  };

  writeRawStore(nextStore);
}

export async function resetWorkspaceData(
  workspaceId: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  const store = readRawStore();
  const nowIso = new Date().toISOString();
  const workspace: Workspace = store.workspace
    ? { ...store.workspace, demoSeeded: false, updatedAt: nowIso }
    : {
        id: workspaceId || DEFAULT_WS_ID,
        businessName: DEFAULT_BIZ_NAME,
        ownerUid: actorUid,
        largeTextDefault: false,
        demoSeeded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

  const nextStore: WorkspaceData = {
    ...emptyWorkspaceData(workspace, store.members),
    activities: [
      {
        id: makeId('act'),
        category: 'sistem',
        title: 'Data simulasi direset',
        detail: 'Seluruh transaksi, stok, faktur, jurnal, kampanye, dan aset grafis dikosongkan.',
        actorName,
        actorUid,
        date: toDateStr(),
        createdAtIso: nowIso,
      },
    ],
  };

  writeRawStore(nextStore);
}

export async function addIngredient(
  _workspaceId: string,
  ing: Ingredient,
  actorUid: string,
  actorName: string
): Promise<void> {
  const store = readRawStore();
  const nowIso = new Date().toISOString();
  const mut: StockMutation = {
    id: makeId('mut'),
    ingredientId: ing.id,
    ingredientName: ing.name,
    delta: ing.stock,
    stockAfter: ing.stock,
    unit: ing.unit,
    reason: 'Stok awal bahan baru',
    note: `Kategori ${ing.category}`,
    actorName,
    actorUid,
    date: toDateStr(),
    createdAtIso: nowIso,
  };

  writeRawStore({
    ...store,
    ingredients: [...store.ingredients.filter((i) => i.id !== ing.id), { ...ing, updatedAt: nowIso }],
    stockMutations: [mut, ...store.stockMutations].slice(0, 200),
    activities: pushActivity(store, {
      category: 'stok',
      title: `Bahan baru ditambahkan: ${ing.name}`,
      detail: `Stok awal ${ing.stock} ${ing.unit}, batas aman ${ing.minStock} ${ing.unit}.`,
      actorName,
      actorUid,
    }),
  });
}

export async function adjustIngredientStock(params: {
  workspaceId: string;
  ingredient: Ingredient;
  actualStock: number;
  reason: string;
  note: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { ingredient, actualStock, reason, note, actorUid, actorName } = params;
  const store = readRawStore();
  const safeStock = Math.max(0, Number(actualStock.toFixed(3)));
  const delta = Number((safeStock - ingredient.stock).toFixed(3));
  const nowIso = new Date().toISOString();

  const mut: StockMutation = {
    id: makeId('mut'),
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    delta,
    stockAfter: safeStock,
    unit: ingredient.unit,
    reason: reason.slice(0, 160),
    note: note.slice(0, 260),
    actorName,
    actorUid,
    date: toDateStr(),
    createdAtIso: nowIso,
  };

  writeRawStore({
    ...store,
    ingredients: store.ingredients.map((i) =>
      i.id === ingredient.id ? { ...i, stock: safeStock, updatedAt: nowIso } : i
    ),
    stockMutations: [mut, ...store.stockMutations].slice(0, 200),
    activities: pushActivity(store, {
      category: 'stok',
      title: `Mutasi stok ${ingredient.name}`,
      detail: `${reason}: ${delta >= 0 ? '+' : ''}${delta} ${ingredient.unit} → aktual ${safeStock} ${ingredient.unit}.`,
      actorName,
      actorUid,
    }),
  });
}

export async function addPurchaseSuggestions(params: {
  suggestions: PurchaseSuggestion[];
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { suggestions, actorUid, actorName } = params;
  if (suggestions.length === 0) return;
  const store = readRawStore();
  const nowIso = new Date().toISOString();
  const stamped = suggestions.map((s) => ({ ...s, createdAt: nowIso, updatedAt: nowIso }));
  writeRawStore({
    ...store,
    purchaseSuggestions: [...stamped, ...store.purchaseSuggestions],
    activities: pushActivity(store, {
      category: 'pembelian',
      title: `${suggestions.length} draf PO otomatis dibuat`,
      detail: suggestions.map((s) => `${s.ingredientName} (${s.supplierName || 'Pemasok'})`).join(', ').slice(0, 260),
      actorName,
      actorUid,
    }),
  });
}

export async function updatePurchaseSuggestion(params: {
  workspaceId: string;
  suggestion: PurchaseSuggestion;
  status: 'Disetujui' | 'Ditolak' | 'Selesai' | 'Menunggu';
  supplierName?: string;
  unitPrice?: number;
  shippingCost?: number;
  leadTimeDays?: number;
  withinBudget?: boolean;
  aiRationale?: string;
  suggestedQty?: number;
  estimatedCost?: number;
  note?: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const {
    suggestion,
    status,
    supplierName,
    unitPrice,
    shippingCost,
    leadTimeDays,
    withinBudget,
    aiRationale,
    suggestedQty,
    estimatedCost,
    note,
    actorUid,
    actorName,
  } = params;
  const store = readRawStore();
  const nextQty = suggestedQty ?? suggestion.suggestedQty;
  const nextCost = estimatedCost ?? suggestion.estimatedCost;
  const nowIso = new Date().toISOString();

  writeRawStore({
    ...store,
    purchaseSuggestions: store.purchaseSuggestions.map((s) =>
      s.id === suggestion.id
        ? {
            ...s,
            status,
            supplierName: supplierName ?? s.supplierName,
            unitPrice: unitPrice ?? s.unitPrice,
            shippingCost: shippingCost ?? s.shippingCost,
            leadTimeDays: leadTimeDays ?? s.leadTimeDays,
            withinBudget: withinBudget ?? s.withinBudget,
            aiRationale: aiRationale ?? s.aiRationale,
            suggestedQty: nextQty,
            estimatedCost: nextCost,
            note: (note ?? suggestion.note ?? '').slice(0, 300),
            updatedAt: nowIso,
          }
        : s
    ),
    activities: pushActivity(store, {
      category: 'pembelian',
      title: `Draf PO ${status.toLowerCase()}: ${suggestion.ingredientName}`,
      detail: `${nextQty} ${suggestion.unit} · ${supplierName ?? suggestion.supplierName ?? 'Pemasok'} · est. Rp${Math.round(nextCost).toLocaleString('id-ID')}.`,
      actorName,
      actorUid,
    }),
  });
}

export async function recordPurchaseInvoice(params: {
  workspaceId: string;
  purchase: Omit<Purchase, 'createdAt' | 'paidAt'>;
  ingredient: Ingredient;
  linkedSuggestionId?: string | null;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { purchase, ingredient, linkedSuggestionId, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  const newPurchase: Purchase = { ...purchase, createdAt: nowIso };
  const newJournal: JournalEntry = {
    id: makeId('jrn'),
    purchaseId: purchase.id,
    invoiceNo: purchase.invoiceNo,
    date: purchase.date,
    description: `Pembelian ${purchase.method.toLowerCase()} ${purchase.ingredientName} (${purchase.qty} ${purchase.unit})`,
    debitAccount: '1103 Persediaan Bahan Baku',
    creditAccount: purchase.method === 'Tunai' ? '1101 Kas / Bank' : '2101 Utang Usaha',
    amount: purchase.totalCost,
    entryType: purchase.method === 'Tunai' ? 'pembelian_tunai' : 'pembelian_kredit',
    createdAt: nowIso,
  };

  let nextIngredients = store.ingredients;
  let nextMutations = store.stockMutations;
  if (purchase.goodsReceived) {
    const nextStock = Number((ingredient.stock + purchase.qty).toFixed(3));
    nextIngredients = store.ingredients.map((i) =>
      i.id === ingredient.id
        ? {
            ...i,
            stock: nextStock,
            costPerUnit: purchase.unitPrice > 0 ? purchase.unitPrice : i.costPerUnit,
            updatedAt: nowIso,
          }
        : i
    );
    const mut: StockMutation = {
      id: makeId('mut'),
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      delta: purchase.qty,
      stockAfter: nextStock,
      unit: ingredient.unit,
      reason: 'Penerimaan pembelian',
      note: `${purchase.invoiceNo} · ${purchase.supplier}`.slice(0, 260),
      actorName,
      actorUid,
      date: purchase.date,
      createdAtIso: nowIso,
    };
    nextMutations = [mut, ...store.stockMutations].slice(0, 200);
  }

  const nextSuggestions = linkedSuggestionId
    ? store.purchaseSuggestions.map((s) =>
        s.id === linkedSuggestionId ? { ...s, status: 'Selesai' as const, updatedAt: nowIso } : s
      )
    : store.purchaseSuggestions;

  writeRawStore({
    ...store,
    purchases: [newPurchase, ...store.purchases],
    journalEntries: [newJournal, ...store.journalEntries],
    ingredients: nextIngredients,
    stockMutations: nextMutations,
    purchaseSuggestions: nextSuggestions,
    activities: pushActivity(store, {
      category: 'pembelian',
      title: `Faktur ${purchase.invoiceNo} dicatat (${purchase.method})`,
      detail: `${purchase.ingredientName} ${purchase.qty} ${purchase.unit} · Rp${Math.round(purchase.totalCost).toLocaleString('id-ID')}${purchase.goodsReceived ? ' (barang diterima)' : ''}.`,
      actorName,
      actorUid,
      date: purchase.date,
    }),
  });
}

export async function settlePurchaseDebt(params: {
  workspaceId: string;
  purchase: Purchase;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { purchase, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  const newJournal: JournalEntry = {
    id: makeId('jrn'),
    purchaseId: purchase.id,
    invoiceNo: purchase.invoiceNo,
    date: toDateStr(),
    description: `Pelunasan utang usaha ${purchase.invoiceNo} (${purchase.supplier})`,
    debitAccount: '2101 Utang Usaha',
    creditAccount: '1101 Kas / Bank',
    amount: purchase.totalCost,
    entryType: 'pelunasan_utang',
    createdAt: nowIso,
  };

  writeRawStore({
    ...store,
    purchases: store.purchases.map((p) =>
      p.id === purchase.id ? { ...p, paymentStatus: 'Lunas', paidAt: nowIso } : p
    ),
    journalEntries: [newJournal, ...store.journalEntries],
    activities: pushActivity(store, {
      category: 'pembelian',
      title: `Pelunasan faktur ${purchase.invoiceNo}`,
      detail: `Utang usaha sebesar Rp${Math.round(purchase.totalCost).toLocaleString('id-ID')} dilunasi.`,
      actorName,
      actorUid,
    }),
  });
}

export async function updateMenuRecipe(params: {
  workspaceId: string;
  menu: MenuItem;
  price: number;
  recipe: MenuItem['recipe'];
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { menu, price, recipe, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  writeRawStore({
    ...store,
    menus: store.menus.map((m) =>
      m.id === menu.id ? { ...m, price, recipe, updatedAt: nowIso } : m
    ),
    activities: pushActivity(store, {
      category: 'menu',
      title: `Takaran & harga diperbarui: ${menu.name}`,
      detail: `Harga jual baru Rp${Math.round(price).toLocaleString('id-ID')} (${recipe.length} bahan resep).`,
      actorName,
      actorUid,
    }),
  });
}

export async function updateCampaignItem(params: {
  workspaceId: string;
  campaign: Campaign;
  status: Campaign['status'];
  scheduledDate: string;
  caption: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { campaign, status, scheduledDate, caption, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  writeRawStore({
    ...store,
    campaigns: store.campaigns.map((c) =>
      c.id === campaign.id
        ? { ...c, status, scheduledDate, caption: caption.slice(0, 1200), updatedAt: nowIso }
        : c
    ),
    activities: pushActivity(store, {
      category: 'pemasaran',
      title: `Kampanye ${status.toLowerCase()}: ${campaign.title}`,
      detail: `Jadwal tayang ${scheduledDate} · Kanal ${campaign.channel}.`,
      actorName,
      actorUid,
    }),
  });
}

export async function createCampaignFromInsight(params: {
  workspaceId: string;
  campaign: Campaign;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { campaign, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  writeRawStore({
    ...store,
    campaigns: [{ ...campaign, updatedAt: nowIso }, ...store.campaigns],
    activities: pushActivity(store, {
      category: 'pemasaran',
      title: `Kampanye baru dibuat: ${campaign.title}`,
      detail: `Target menu ${campaign.targetMenuName} · ${campaign.channel}.`,
      actorName,
      actorUid,
    }),
  });
}

export async function submitPosTransaction(params: {
  workspaceId: string;
  transaction: Transaction;
  deductions: Array<{ ingredient: Ingredient; usedStockUnits: number }>;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { transaction, deductions, actorUid, actorName } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();

  const dedMap = new Map(deductions.map((d) => [d.ingredient.id, d]));
  const newMutations: StockMutation[] = [];

  const nextIngredients = store.ingredients.map((ing) => {
    const d = dedMap.get(ing.id);
    if (!d || d.usedStockUnits <= 0) return ing;
    const nextStock = Math.max(0, Number((ing.stock - d.usedStockUnits).toFixed(3)));
    newMutations.push({
      id: makeId('mut'),
      ingredientId: ing.id,
      ingredientName: ing.name,
      delta: -Number(d.usedStockUnits.toFixed(3)),
      stockAfter: nextStock,
      unit: ing.unit,
      reason: 'Penjualan kasir',
      note: transaction.receiptNo,
      actorName,
      actorUid,
      date: transaction.date,
      createdAtIso: transaction.createdAtIso,
    });
    return { ...ing, stock: nextStock, updatedAt: nowIso };
  });

  writeRawStore({
    ...store,
    ingredients: nextIngredients,
    transactions: [transaction, ...store.transactions].slice(0, 250),
    stockMutations: [...newMutations, ...store.stockMutations].slice(0, 200),
    activities: pushActivity(store, {
      category: 'kasir',
      title: `Transaksi ${transaction.receiptNo} selesai`,
      detail: `${transaction.customerName} · ${transaction.paymentMethod} · Rp${Math.round(transaction.total).toLocaleString('id-ID')}.`,
      actorName,
      actorUid,
      date: transaction.date,
      createdAtIso: transaction.createdAtIso,
    }),
  });
}

export async function saveGraphicAsset(params: {
  workspaceId: string;
  asset: GraphicAsset;
}): Promise<void> {
  const { asset } = params;
  const store = readRawStore();
  const nowIso = new Date().toISOString();
  const sanitized: GraphicAsset = {
    ...asset,
    svgContent: asset.svgContent.slice(0, 120000),
    updatedAt: nowIso,
  };
  const rest = store.graphicAssets.filter((a) => a.id !== asset.id);
  writeRawStore({
    ...store,
    graphicAssets: [sanitized, ...rest].slice(0, 80),
  });
}

export async function deleteGraphicAsset(_workspaceId: string, assetId: string): Promise<void> {
  const store = readRawStore();
  writeRawStore({
    ...store,
    graphicAssets: store.graphicAssets.filter((a) => a.id !== assetId),
  });
}

export async function markTransactionsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const set = new Set(ids);
  const store = readRawStore();
  writeRawStore({
    ...store,
    transactions: store.transactions.map((t) =>
      set.has(t.id) ? { ...t, syncStatus: 'synced' as const } : t
    ),
  });
}

export async function updateWorkspaceSettings(
  _workspaceId: string,
  updates: { businessName?: string; largeTextDefault?: boolean; autoRestockBudget?: number }
): Promise<void> {
  const store = readRawStore();
  if (!store.workspace) return;
  writeRawStore({
    ...store,
    workspace: {
      ...store.workspace,
      ...updates,
      updatedAt: new Date().toISOString(),
    },
  });
}
