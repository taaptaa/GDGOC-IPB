# Laris — Ruang Usaha UMKM F&B

**Laris** is an integrated operational prototype for food & beverage (F&B) micro, small, and medium enterprises (UMKM). It runs completely as a **local browser simulation** using `localStorage` — with **no Firebase, no Google Sign-In, no Google Drive OAuth, and no external database** required.

> Also included: **`public/laris.html`** — a standalone single-file offline showcase with embedded base64 illustrations, 6 interactive demo tabs, ID/EN settings, and a floating role-aware local chatbot.

---

## Core Features

- **Landing Hero & Interactive Sandbox**: Quick preview directly on the landing page with one-click demo access (`Coba Demo Tanpa Masuk` / `?demo=1`).
- **Role Simulation & New UMKM Registration**: Two-tab entry screen (**`Masuk Simulasi`** | **`Daftar Usaha Baru`**) capturing company and owner details, inline validation, optional 14-day F&B sample data pre-load, and a saved profile summary in Settings.
- **4 Simulated Roles (RBAC)**:
  - `owner` (*General Manager*) — Full access to all 12 modules.
  - `logistik` (*Supply Chain Management*) — Stock, restock suggestions, purchasing, recipes, and stock mutations.
  - `marketing` (*Marketing Executive*) — Marketing campaigns, SVG poster studio, and reports.
  - `kasir` (*Cashier*) — Fast POS cashier and transaction history.
- **POS Cashier & Voice/Casual Order Entry**: Fast checkout (`Tunai / QRIS / Debit`), recipe-based stock deduction, thermal black-on-white receipt printing (`#receipt-print-area`), and casual Indonesian order parsing with deterministic local fallback.
- **Inventory, AI Restock & SAK EMKM Purchasing**: Restock suggestions with budget caps and human-in-the-loop Draft PO approval, receipt photo OCR review modal, payable tracking, and automatic Debit/Kredit journals.
- **Marketing & Layered SVG Studio**: Action cards tied to sales signals, editable layered SVG poster generator (`1:1`, `4:3`, `4:5`, `9:16`), browser save, and `.svg` download.
- **Floating Role-Aware Local Assistant Chatbot**: Bottom-right Liquid Glass assistant widget reading live workspace state tailored to each role, with quick-prompt chips, free-text input, numeric attention badge, separate per-role `localStorage` history, and matching vanilla-JS version in `public/laris.html`.
- **Offline-First Mode & Sync Queue**: Simulated offline toggle, status pill, and local receipt queue that auto-flushes to the local server route on reconnect.
- **Settings-Only Language Switcher (`ID` / `EN`)**: Default Indonesian (`id`), stored under `laris_lang`, toggled exclusively inside **Settings (`Pengaturan`)** while preserving economic/accounting terms (**HPP, PO, SAK EMKM, Omzet, Laba Kotor, Margin, Debit, Kredit, Utang Usaha, Persediaan, Faktur, Kas, Tunai/QRIS/Debit**).
- **Local Export Endpoints**:
  - `GET /api/export/zip?includeMedia=1` — Downloads the live project archive (`laris-ui-ux-ipb.zip`).
  - `GET /api/export/manifest` — Returns the JSON file manifest included in the ZIP.
  - `GET /api/export/design-md` — Downloads `DESIGN.md` directly.

---

## Local Development

```bash
npm install
npm run dev
```

The development server listens on `http://localhost:3000`.

### Build & Lint

```bash
npm run lint
npm run build
```

### Environment Variables (`.env.example`)

Copy `.env.example` to `.env` if you want to configure optional server-side environment values (`GEMINI_API_KEY`, `APP_URL`). All core workflows — POS, inventory, SAK EMKM journals, UMKM registration, settings, and the role-aware floating chatbot — work locally without external keys.

---

## Key Project Files

- `src/App.tsx` — App shell, navigation, `?demo=1` mode, offline status, toast stack (`bottom-20`), and role-aware chatbot integration.
- `src/components/AuthViews.tsx` — Landing hero, carousel, and 2-tab `RoleRegistrationView` (`Masuk Simulasi` | `Daftar Usaha Baru`).
- `src/components/RoleAssistantWidget.tsx` & `src/lib/assistantEngine.ts` — Local role-aware floating chatbot widget and deterministic response engine.
- `src/components/DashboardAndReportPages.tsx` — Dashboard, reports, and Settings (`PengaturanPage` with ID/EN switcher, large text toggle, company/owner profile summary, sample data loader, reset, and **Unduh ZIP Proyek**).
- `src/lib/i18n.tsx` — Shared bilingual ID/EN dictionary (`laris_lang`).
- `src/lib/workspaceService.ts` — Local `localStorage` persistence, `registerNewBusiness()`, and 14-day F&B sample dataset seeder.
- `public/laris.html` — Standalone offline HTML showcase (6 embedded base64 images, 6 interactive tabs including `Daftar Usaha` and `Pengaturan`, vanilla-JS motion & role-aware chatbot).
- `DESIGN.md` — Full visual, token, component, motion, flow, and architecture specification (mirrored in `public/assets/aistudio/design_9e085bcf.md`).
- `server.ts` — Local Express server serving Vite/static build, simulated sync/optional AI helpers, and local export routes.

---

## Prototype Boundaries

- Data is stored locally inside the browser (`localStorage`); clearing browser storage resets the workspace.
- No multi-device real-time sync, real payment gateway settlement, tax submission, or external database.
- The floating assistant chatbot is a deterministic local keyword/rule simulation reading live workspace state — it does not call any external LLM API.
