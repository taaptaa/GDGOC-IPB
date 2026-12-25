# Security Specification — Laris Firestore Rules

## 1. Data Invariants
1. Setiap pengguna hanya memiliki **1 profil** di `/users/{uid}` (PII terisolasi) dan **1 peran permanen** (`owner`, `logistik`, `marketing`, atau `kasir`) yang tidak dapat diubah sendiri setelah registrasi.
2. Keanggotaan `/workspaces/{workspaceId}/members/{uid}` hanya dapat dibuat atomik bersama `/users/{uid}` pada saat pendaftaran; tidak mengandung email atau PII.
3. Seluruh subkoleksi operasional berada di bawah `/workspaces/{workspaceId}` dan dilindungi Master Gate keanggotaan serta RBAC berbasis `get()`.
4. `transactions`, `stockMutations`, `journalEntries`, dan `activities` bersifat **append-only** (tidak dapat diubah atau dihapus dari client).
5. `kasir` hanya boleh mengurangi nilai `stock` pada `ingredients` (tidak boleh menaikkan atau mengubah harga/nama bahan).
6. Faktur pembelian kredit yang sudah berstatus `Lunas` bersifat terminal dan tidak boleh dikembalikan ke `Belum lunas`.
7. Seluruh `svgContent` di `graphicAssets` dibatasi `<= 120000` karakter dan disanitasi dengan `DOMPurify` di client sebelum dirender.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unverified email registration**: Create `/users/{uid}` with `email_verified: false`.
2. **Self-role escalation**: Update `/users/{uid}` changing `role` from `'kasir'` to `'owner'`.
3. **Cross-user PII read**: `get /users/{otherUid}` by another authenticated user.
4. **Shadow field injection**: Create `/workspaces/{ws}/ingredients/x` with extra field `isAdmin: true`.
5. **ID poisoning**: Create document with 300-char ID or invalid characters (`../evil`).
6. **Non-atomic membership hijack**: Create `/workspaces/{ws}/members/{uid}` without matching `/users/{uid}` in the same batch.
7. **Workspace hijacking as non-owner**: Create `/workspaces/{ws}/members/{uid}` with `role: 'owner'` on an existing workspace.
8. **Cashier price tampering**: `kasir` updates `ingredients/{id}` modifying `costPerUnit` or increasing `stock`.
9. **Cashier modifying campaigns**: `kasir` updates `/workspaces/{ws}/campaigns/{id}`.
10. **Marketing modifying inventory/ledger**: `marketing` creates `/workspaces/{ws}/journalEntries/{id}`.
11. **Immutable ledger tampering**: `owner` attempts to `update` or `delete` `/workspaces/{ws}/journalEntries/{id}` or `transactions/{id}`.
12. **Terminal invoice rollback**: `logistik` updates a `Lunas` purchase back to `Belum lunas`.
