import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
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
import { db, handleFirestoreError, OperationType } from './firebase';
import { makeId, slugifyId, toDateStr } from './format';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function registerUserAndRole(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: RoleId;
  workspaceName: string;
  workspaceCode: string;
  mode: 'create' | 'join';
}): Promise<UserProfile> {
  const wsId = slugifyId(params.workspaceCode || params.workspaceName, 'ruang-usaha');
  const cleanName = (params.displayName || params.email.split('@')[0] || 'Pengguna').slice(0, 120);
  const cleanBiz = (params.workspaceName || 'Kopi Senja Nusantara').slice(0, 100);
  const path = `users/${params.uid}`;

  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', params.uid);
    const memberRef = doc(db, 'workspaces', wsId, 'members', params.uid);
    const wsRef = doc(db, 'workspaces', wsId);

    const profileData: UserProfile = {
      uid: params.uid,
      email: params.email,
      displayName: cleanName,
      photoURL: params.photoURL || '',
      role: params.role,
      workspaceId: wsId,
      createdAt: serverTimestamp(),
    };

    const memberData: WorkspaceMember = {
      uid: params.uid,
      displayName: cleanName,
      role: params.role,
      joinedAt: serverTimestamp(),
    };

    if (params.mode === 'create' && params.role === 'owner') {
      batch.set(wsRef, {
        id: wsId,
        businessName: cleanBiz,
        ownerUid: params.uid,
        largeTextDefault: false,
        demoSeeded: false,
        createdAt: serverTimestamp(),
      });
    }

    batch.set(memberRef, memberData);
    batch.set(userRef, profileData);

    await batch.commit();
    return { ...profileData, createdAt: new Date().toISOString() };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeWorkspaceData(
  workspaceId: string,
  role: RoleId,
  onUpdate: (partial: Partial<WorkspaceData>) => void,
  onError: (err: unknown) => void
): () => void {
  const unsubs: Unsubscribe[] = [];

  const attach = <T,>(
    subName: string,
    maxDocs: number,
    mapper: (items: T[]) => Partial<WorkspaceData>
  ) => {
    const colPath = `workspaces/${workspaceId}/${subName}`;
    const q = query(collection(db, 'workspaces', workspaceId, subName), limit(maxDocs));
    const u = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
        onUpdate(mapper(rows));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, colPath);
        } catch (wrapped) {
          onError(wrapped);
        }
      }
    );
    unsubs.push(u);
  };

  // Workspace doc
  const wsPath = `workspaces/${workspaceId}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'workspaces', workspaceId),
      (snap) => {
        if (snap.exists()) {
          onUpdate({ workspace: snap.data() as Workspace });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, wsPath);
        } catch (wrapped) {
          onError(wrapped);
        }
      }
    )
  );

  // Shared collections accessible to all members
  attach<WorkspaceMember>('members', 50, (members) => ({ members }));
  attach<Ingredient>('ingredients', 100, (ingredients) => ({ ingredients }));
  attach<MenuItem>('menus', 100, (menus) => ({ menus }));
  attach<PurchaseSuggestion>('purchaseSuggestions', 100, (purchaseSuggestions) => ({
    purchaseSuggestions,
  }));
  attach<Campaign>('campaigns', 100, (campaigns) => ({ campaigns }));
  attach<ActivityLog>('activities', 120, (activities) => ({
    activities: [...activities].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
  }));
  attach<GraphicAsset>('graphicAssets', 80, (graphicAssets) => ({ graphicAssets }));

  // Role-restricted collections
  if (role === 'owner' || role === 'logistik') {
    attach<Purchase>('purchases', 150, (purchases) => ({
      purchases: [...purchases].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    attach<JournalEntry>('journalEntries', 250, (journalEntries) => ({
      journalEntries: [...journalEntries].sort((a, b) => b.date.localeCompare(a.date)),
    }));
  }

  if (role === 'owner' || role === 'kasir' || role === 'marketing') {
    attach<Transaction>('transactions', 250, (transactions) => ({
      transactions: [...transactions].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    }));
  }

  if (role === 'owner' || role === 'logistik' || role === 'kasir') {
    attach<StockMutation>('stockMutations', 200, (stockMutations) => ({
      stockMutations: [...stockMutations].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
    }));
  }

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function seedInitialWorkspaceData(
  workspaceId: string,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    const ingredients = buildSeedIngredients();
    const menus = buildSeedMenus();
    const suggestions = buildSeedSuggestions();
    const { purchases, journalEntries } = buildSeedPurchases(actorUid);
    const campaigns = buildSeedCampaigns();
    const transactions = buildSeedTransactions(ingredients, menus, actorUid, actorName);
    const { mutations, activities } = buildSeedMutationsAndActivities(actorUid, actorName);

    const batch = writeBatch(db);
    ingredients.forEach((ing) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'ingredients', ing.id), {
        ...ing,
        updatedAt: serverTimestamp(),
      })
    );
    menus.forEach((m) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'menus', m.id), {
        ...m,
        updatedAt: serverTimestamp(),
      })
    );
    suggestions.forEach((s) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'purchaseSuggestions', s.id), {
        ...s,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    purchases.forEach((p) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'purchases', p.id), {
        ...p,
        createdAt: serverTimestamp(),
      })
    );
    journalEntries.forEach((j) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'journalEntries', j.id), {
        ...j,
        createdAt: serverTimestamp(),
      })
    );
    campaigns.forEach((c) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'campaigns', c.id), {
        ...c,
        updatedAt: serverTimestamp(),
      })
    );
    transactions.forEach((tx) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'transactions', tx.id), tx)
    );
    mutations.forEach((mut) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'stockMutations', mut.id), mut)
    );
    activities.forEach((act) =>
      batch.set(doc(db, 'workspaces', workspaceId, 'activities', act.id), act)
    );

    batch.update(doc(db, 'workspaces', workspaceId), {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function addIngredient(
  workspaceId: string,
  ing: Ingredient,
  actorUid: string,
  actorName: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/ingredients/${ing.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', workspaceId, 'ingredients', ing.id), {
      ...ing,
      updatedAt: serverTimestamp(),
    });
    const mutId = makeId('mut');
    batch.set(doc(db, 'workspaces', workspaceId, 'stockMutations', mutId), {
      id: mutId,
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
      createdAtIso: new Date().toISOString(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'stok',
      title: `Bahan baru ditambahkan: ${ing.name}`,
      detail: `Stok awal ${ing.stock} ${ing.unit}, batas aman ${ing.minStock} ${ing.unit}.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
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
  const { workspaceId, ingredient, actualStock, reason, note, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/ingredients/${ingredient.id}`;
  const delta = Number((actualStock - ingredient.stock).toFixed(3));
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspaceId, 'ingredients', ingredient.id), {
      stock: Math.max(0, Number(actualStock.toFixed(3))),
      updatedAt: serverTimestamp(),
    });
    const mutId = makeId('mut');
    batch.set(doc(db, 'workspaces', workspaceId, 'stockMutations', mutId), {
      id: mutId,
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      delta,
      stockAfter: Math.max(0, Number(actualStock.toFixed(3))),
      unit: ingredient.unit,
      reason: reason.slice(0, 160),
      note: note.slice(0, 260),
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'stok',
      title: `Mutasi stok ${ingredient.name}`,
      detail: `${reason}: ${delta >= 0 ? '+' : ''}${delta} ${ingredient.unit} → aktual ${actualStock} ${ingredient.unit}.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updatePurchaseSuggestion(params: {
  workspaceId: string;
  suggestion: PurchaseSuggestion;
  status: 'Disetujui' | 'Ditolak' | 'Selesai';
  suggestedQty?: number;
  estimatedCost?: number;
  note?: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, suggestion, status, suggestedQty, estimatedCost, note, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/purchaseSuggestions/${suggestion.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspaceId, 'purchaseSuggestions', suggestion.id), {
      status,
      suggestedQty: suggestedQty ?? suggestion.suggestedQty,
      estimatedCost: estimatedCost ?? suggestion.estimatedCost,
      note: (note ?? suggestion.note ?? '').slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'pembelian',
      title: `Saran pembelian ${status.toLowerCase()}: ${suggestion.ingredientName}`,
      detail: `${suggestedQty ?? suggestion.suggestedQty} ${suggestion.unit} · est. Rp${Math.round(estimatedCost ?? suggestion.estimatedCost).toLocaleString('id-ID')}.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordPurchaseInvoice(params: {
  workspaceId: string;
  purchase: Omit<Purchase, 'createdAt' | 'paidAt'>;
  ingredient: Ingredient;
  linkedSuggestionId?: string | null;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, purchase, ingredient, linkedSuggestionId, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/purchases/${purchase.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', workspaceId, 'purchases', purchase.id), {
      ...purchase,
      createdAt: serverTimestamp(),
    });

    const entryId = makeId('jrn');
    batch.set(doc(db, 'workspaces', workspaceId, 'journalEntries', entryId), {
      id: entryId,
      purchaseId: purchase.id,
      invoiceNo: purchase.invoiceNo,
      date: purchase.date,
      description: `Pembelian ${purchase.method.toLowerCase()} ${purchase.ingredientName} (${purchase.qty} ${purchase.unit})`,
      debitAccount: '1103 Persediaan Bahan Baku',
      creditAccount: purchase.method === 'Tunai' ? '1101 Kas / Bank' : '2101 Utang Usaha',
      amount: purchase.totalCost,
      entryType: purchase.method === 'Tunai' ? 'pembelian_tunai' : 'pembelian_kredit',
      createdAt: serverTimestamp(),
    });

    if (purchase.goodsReceived) {
      const nextStock = Number((ingredient.stock + purchase.qty).toFixed(3));
      batch.update(doc(db, 'workspaces', workspaceId, 'ingredients', ingredient.id), {
        stock: nextStock,
        costPerUnit: purchase.unitPrice > 0 ? purchase.unitPrice : ingredient.costPerUnit,
        updatedAt: serverTimestamp(),
      });
      const mutId = makeId('mut');
      batch.set(doc(db, 'workspaces', workspaceId, 'stockMutations', mutId), {
        id: mutId,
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
        createdAtIso: new Date().toISOString(),
      });
    }

    if (linkedSuggestionId) {
      batch.update(doc(db, 'workspaces', workspaceId, 'purchaseSuggestions', linkedSuggestionId), {
        status: 'Selesai',
        updatedAt: serverTimestamp(),
      });
    }

    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'pembelian',
      title: `Faktur ${purchase.invoiceNo} dicatat (${purchase.method})`,
      detail: `${purchase.ingredientName} ${purchase.qty} ${purchase.unit} · Rp${Math.round(purchase.totalCost).toLocaleString('id-ID')}${purchase.goodsReceived ? ' (barang diterima)' : ''}.`,
      actorName,
      actorUid,
      date: purchase.date,
      createdAtIso: new Date().toISOString(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function settlePurchaseDebt(params: {
  workspaceId: string;
  purchase: Purchase;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, purchase, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/purchases/${purchase.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspaceId, 'purchases', purchase.id), {
      paymentStatus: 'Lunas',
      paidAt: serverTimestamp(),
    });
    const entryId = makeId('jrn');
    batch.set(doc(db, 'workspaces', workspaceId, 'journalEntries', entryId), {
      id: entryId,
      purchaseId: purchase.id,
      invoiceNo: purchase.invoiceNo,
      date: toDateStr(),
      description: `Pelunasan utang usaha ${purchase.invoiceNo} (${purchase.supplier})`,
      debitAccount: '2101 Utang Usaha',
      creditAccount: '1101 Kas / Bank',
      amount: purchase.totalCost,
      entryType: 'pelunasan_utang',
      createdAt: serverTimestamp(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'pembelian',
      title: `Pelunasan faktur ${purchase.invoiceNo}`,
      detail: `Utang usaha sebesar Rp${Math.round(purchase.totalCost).toLocaleString('id-ID')} dilunasi.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateMenuRecipe(params: {
  workspaceId: string;
  menu: MenuItem;
  price: number;
  recipe: MenuItem['recipe'];
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, menu, price, recipe, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/menus/${menu.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspaceId, 'menus', menu.id), {
      price,
      recipe,
      updatedAt: serverTimestamp(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'menu',
      title: `Takaran & harga diperbarui: ${menu.name}`,
      detail: `Harga jual baru Rp${Math.round(price).toLocaleString('id-ID')} (${recipe.length} bahan resep).`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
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
  const { workspaceId, campaign, status, scheduledDate, caption, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/campaigns/${campaign.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', workspaceId, 'campaigns', campaign.id), {
      status,
      scheduledDate,
      caption: caption.slice(0, 1200),
      updatedAt: serverTimestamp(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'pemasaran',
      title: `Kampanye ${status.toLowerCase()}: ${campaign.title}`,
      detail: `Jadwal tayang ${scheduledDate} · Kanal ${campaign.channel}.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createCampaignFromInsight(params: {
  workspaceId: string;
  campaign: Campaign;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, campaign, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/campaigns/${campaign.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', workspaceId, 'campaigns', campaign.id), {
      ...campaign,
      updatedAt: serverTimestamp(),
    });
    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'pemasaran',
      title: `Kampanye baru dibuat: ${campaign.title}`,
      detail: `Target menu ${campaign.targetMenuName} · ${campaign.channel}.`,
      actorName,
      actorUid,
      date: toDateStr(),
      createdAtIso: new Date().toISOString(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function submitPosTransaction(params: {
  workspaceId: string;
  transaction: Transaction;
  deductions: Array<{ ingredient: Ingredient; usedStockUnits: number }>;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const { workspaceId, transaction, deductions, actorUid, actorName } = params;
  const path = `workspaces/${workspaceId}/transactions/${transaction.id}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'workspaces', workspaceId, 'transactions', transaction.id), transaction);

    for (const d of deductions) {
      if (d.usedStockUnits <= 0) continue;
      const nextStock = Math.max(0, Number((d.ingredient.stock - d.usedStockUnits).toFixed(3)));
      batch.update(doc(db, 'workspaces', workspaceId, 'ingredients', d.ingredient.id), {
        stock: nextStock,
        updatedAt: serverTimestamp(),
      });
      const mutId = makeId('mut');
      batch.set(doc(db, 'workspaces', workspaceId, 'stockMutations', mutId), {
        id: mutId,
        ingredientId: d.ingredient.id,
        ingredientName: d.ingredient.name,
        delta: -Number(d.usedStockUnits.toFixed(3)),
        stockAfter: nextStock,
        unit: d.ingredient.unit,
        reason: 'Penjualan kasir',
        note: transaction.receiptNo,
        actorName,
        actorUid,
        date: transaction.date,
        createdAtIso: transaction.createdAtIso,
      });
    }

    const actId = makeId('act');
    batch.set(doc(db, 'workspaces', workspaceId, 'activities', actId), {
      id: actId,
      category: 'kasir',
      title: `Transaksi ${transaction.receiptNo} selesai`,
      detail: `${transaction.customerName} · ${transaction.paymentMethod} · Rp${Math.round(transaction.total).toLocaleString('id-ID')}.`,
      actorName,
      actorUid,
      date: transaction.date,
      createdAtIso: transaction.createdAtIso,
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveGraphicAsset(params: {
  workspaceId: string;
  asset: GraphicAsset;
}): Promise<void> {
  const { workspaceId, asset } = params;
  const path = `workspaces/${workspaceId}/graphicAssets/${asset.id}`;
  try {
    await setDoc(doc(db, 'workspaces', workspaceId, 'graphicAssets', asset.id), {
      ...asset,
      svgContent: asset.svgContent.slice(0, 120000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteGraphicAsset(workspaceId: string, assetId: string): Promise<void> {
  const path = `workspaces/${workspaceId}/graphicAssets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'workspaces', workspaceId, 'graphicAssets', assetId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateWorkspaceSettings(
  workspaceId: string,
  updates: { businessName?: string; largeTextDefault?: boolean }
): Promise<void> {
  const path = `workspaces/${workspaceId}`;
  try {
    await updateDoc(doc(db, 'workspaces', workspaceId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
