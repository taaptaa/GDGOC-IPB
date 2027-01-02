# Laris — Design System & Architecture Specification (`DESIGN.md`)

> Living design and architecture specification for **Laris**, an integrated operational prototype for F&B micro, small, and medium enterprises (UMKM).  
> This document reflects the current implementation across both the **React + Vite + Tailwind CSS v4** application and the standalone offline showcase file **`public/laris.html`**.

---

## 1. Brand Identity, Aesthetic Direction & Visual Assets

- **Concept**: *Atmospheric Deep Navy Liquid Glass* — a calm, high-contrast, dark-surface visual language tailored for any F&B UMKM segment (quick-service eateries, modern warungs, bakeries, beverage stalls, coffee shops, and catering).
- **Surface Character**: Optical frost (`backdrop-filter: blur + saturate`), subtle diagonal caustic sheen, 360-degree inset specular rims, recessed glass inputs, and *ice-white luminous meniscus* primary buttons.
- **Atmospheric Canvas**: Multi-stop Deep Navy radial backdrop paired with 3 drifting ambient orbs that respond to scroll depth (*parallax*).
- **Visual Assets**: 6 stylized F&B illustrations (hero panorama, ecosystem footer scene, and 4 module showcase cards: POS Cashier, Inventory/SAK EMKM, SVG Studio, and Analytics). All raster artwork melts cleanly into the canvas via `.img-blend-mask` (radial vignette + slight desaturation) and atmospheric scrims.
- **Prototype Identity**: Laris runs as a self-contained browser simulation with zero external database, cloud authentication, or Google Drive integration.

---

## 2. Color System & Semantic Tokens

All core CSS custom properties are defined under `:root` in `src/index.css`.

### Canvas & Glass Surfaces
| Token | Value | Usage |
| --- | --- | --- |
| `--bg-canvas` | `#090B12` | Deepest base canvas |
| `--bg-deep` | `#141622` | Inner depth transitions & chart tooltip surfaces |
| `--bg-plum` | `#1C1C28` | Primary *Deep Navy* tone & native `<option>` background |
| `--bg-surface` | `rgba(28, 30, 44, 0.42)` | Base translucent glass card tint |
| `--bg-surface-solid` | `#1C1C28` | Solid fallback surface |
| `--bg-subtle` | `rgba(255, 255, 255, 0.06)` | Soft secondary surface areas |
| `--border` | `rgba(255, 255, 255, 0.16)` | Standard glass border |
| `--border-strong` | `rgba(255, 255, 255, 0.30)` | Active/hover glass border |

### Ink & Metallic Accents
| Token | Value | Usage |
| --- | --- | --- |
| `--ink` | `#F1F5FA` | Primary high-contrast text |
| `--ink-secondary` | `#BAC4D8` | Secondary text, subtitles, descriptions |
| `--ink-muted` | `#8290AC` | Metadata labels, sidebar group headers, chart axes |
| `--slate` | `#4F5F76` | Atmospheric orb depth & primary button shadow tint |
| `--accent` | `#9AA6C0` | Steel-silver accent, revenue chart bars |
| `--accent-hover` | `#C2CCE0` | Accent hover state |
| `--accent-2` | `#EEF3FA` | *Glowing Ice-White* — trend line, primary buttons, focus ring, spotlight |
| `--accent-soft` | `rgba(154, 166, 192, 0.18)` | Subtle translucent accent fill |

### Semantic Status Colors
| Token | Value | Soft Background | Usage |
| --- | --- | --- | --- |
| `--success` | `#34D399` | `rgba(52, 211, 153, 0.14)` | Gross profit, Healthy stock, Paid invoices, Journal Debit |
| `--warn` | `#FBBF24` | `rgba(251, 191, 36, 0.14)` | Low stock, Pending PO suggestions, Journal Credit, Unpaid payables |
| `--danger` | `#FB7185` | `rgba(251, 113, 133, 0.14)` | Critical stock, validation errors, Reject actions, Top Loser items |

### Important Accent Distinction (`.btn-coral` vs Assistant Warm Coral)
- **`.btn-coral`** (legacy class name retained for continuity) does **not** render coral. It renders the *ice-white luminous meniscus* gradient (`#FFFFFF → #E8EFFA → #C2CEE4`) with dark navy text (`#141622`) for primary actions across the app, including the React chatbot send button.
- **Warm Coral-Orange (`#E85D2A` / `#F4A261`)** is reserved exclusively for the floating **Role Assistant Chatbot** so users can immediately distinguish conversational controls from operational surfaces:
  - `#E85D2A`: User message bubbles, numeric attention badge on the launcher, and the send button in `public/laris.html`.
  - `#F4A261`: `MessageSquare` icon inside the collapsed launcher button.

### Global Backdrop Gradient (`body`)
```css
background:
  radial-gradient(circle at 14% 12%, rgba(79, 95, 118, 0.36), transparent 44%),
  radial-gradient(circle at 86% 20%, rgba(154, 166, 192, 0.24), transparent 42%),
  radial-gradient(circle at 48% 88%, rgba(238, 243, 250, 0.11), transparent 46%),
  radial-gradient(circle at 72% 68%, rgba(79, 95, 118, 0.22), transparent 40%),
  linear-gradient(180deg, #090B12 0%, #12141E 46%, #1C1C28 100%);
background-attachment: fixed;
```

### Thermal Receipt Print Exception (`#receipt-print-area`)
- Strictly **black-on-white** (`#000000` on `#FFFFFF`).
- Zero glassmorphism, spotlight, or 3D transforms.
- Fixed print width of `320px`, horizontally centered; all UI chrome marked `.no-print` is hidden during printing.

---

## 3. Typography & Accessibility Scaling

Laris standardizes on a single modern geometric sans-serif family: **Plus Jakarta Sans** (`ital,wght@0,200..800;1,200..800`), loaded via Google Fonts in `index.html`, `public/laris.html`, and embedded inside exported SVG templates (`src/lib/svgStudio.ts`).

| Token | Font Stack | Notes |
| --- | --- | --- |
| `--font-display` | `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` | Headings (`h1`–`h4`), `letter-spacing: -0.025em` |
| `--font-body` | `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` | Body copy, controls, navigation |
| `--font-mono` | `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` | Tabular currency/table figures via `.font-mono-num` / `.tabular-nums` |

### Root Font Scaling
- **Standard (`html`)**: `15px`
- **Large Text Mode (`html.text-scale-lg`)**: `17px` (persisted via `localStorage` key `laris_large_text`, value `'1'` or `'0'`, toggled inside Settings).

---

## 4. Liquid Glass Component System (`@layer components`)

> **Tailwind v4 Rule**: All Liquid Glass classes (`.surface`, `.btn-coral`, `.btn-glass`, `.floating-pill`, `.floating-sidebar`, `.spotlight-surface`) **must** live inside `@layer components` so Tailwind utilities (`lg:sticky`, `overflow-hidden`, `rounded-3xl`, `p-5`, etc.) always win specificity.

| Class | Visual & Behavioral Characteristics |
| --- | --- |
| `.surface` | Primary glass card: diagonal caustic gradient, `border-radius: 22px`, `backdrop-filter: blur(26px) saturate(185%)`, multi-edge inset specular rims, deep ambient drop shadow. |
| `.surface-subtle` | Nested panel / cart line item: `border-radius: 14px`, `blur(14px) saturate(150%)`. |
| `.glass-panel` | Chromed frosted rail for secondary persistent panels/drawers. |
| `.glass-input` | Recessed dark glass input (`blur(14px) saturate(160%)`), inset top shadow, focus ring `#EEF3FA` + `#9AA6C0` halo. |
| `.btn-coral` | Primary luminous action button: ice-white meniscus gradient (`#FFFFFF → #E8EFFA → #C2CEE4`), `#141622` ink, diagonal hover light-sweep sheen (`::before`). |
| `.btn-glass` | Secondary frosted button: translucent white sheen, `#F1F5FA` ink, diagonal hover light-sweep sheen (`::before`). |
| `.floating-pill` | Detached pill navbar (landing header & mobile topbar): `rounded-full`, `blur(28px) saturate(195%)`, 360° specular rim. |
| `.floating-sidebar` | Detached desktop sidebar: `rounded-3xl`, `blur(30px) saturate(195%)`, floating margin (`ml-4 my-4`, `h-[calc(100vh-2rem)] sticky top-4`). |
| `.spotlight-surface` | Cursor-reactive radial glow driven by `--mx`, `--my`, `--spot-opacity`: `::before` illuminates the border via `mask-composite: exclude`, `::after` casts soft caustic glow. |
| `.tilt-glare` | Specular sheen overlay tracking cursor coordinates on 3D tilt cards. |
| `.img-blend-mask` | Radial vignette mask softening raster illustrations into the Deep Navy canvas (`saturate(0.72) contrast(1.04) brightness(0.94)`). |
| `.table-wrap` | Responsive horizontal scroll container (`-webkit-overflow-scrolling: touch`). |

---

## 5. Motion System & 7 Interactive Effects

All React motion primitives are centralized in `src/components/MotionPrimitives.tsx` (mirrored in vanilla JS inside `public/laris.html`).

### Physics Constants
- `SPRING_SNAPPY`: `{ stiffness: 400, damping: 29, mass: 0.85 }`
- `SPRING_SMOOTH`: `{ stiffness: 300, damping: 27, mass: 0.92 }`
- `SPRING_BOUNCY`: `{ stiffness: 340, damping: 22, mass: 0.82 }`
- `MASK_EASE`: `[0.22, 1, 0.36, 1]`

### Active Effect Catalog
1. **Magnetic Button (`SpringButton` / `MagneticButton`)**: Subtle spring pull toward cursor (`stiffness: 260, damping: 20, mass: 0.55`), disabled automatically when `disabled` is true.
2. **Spotlight Card (`SpotlightCard`)**: Mutates `--mx`, `--my`, and `--spot-opacity` directly on DOM refs (*zero React re-renders*). Applied to long tables, chart containers, mutation forms, sticky cashier cart, auth/registration panels, and marketing signal banners.
3. **3D Tilt Card (`TiltCard`, `TiltButton`, `ShowcaseCarouselCard`)**: Combines spotlight glow with spring-damped perspective rotation (`stiffness: 260, damping: 24, mass: 0.7`) and `.tilt-glare`. Applied to KPI cards, POS menu items, recipe cards, restock suggestions, campaign cards, role cards, and landing showcase carousel cards.
4. **Scroll Reveal & Mask Reveal (`ScrollReveal`, `MaskReveal`)**: `clip-path: inset(...)` wipe + gentle vertical slide on viewport entry; directional mask transitions across all 12 operational views via `AnimatePresence mode="wait"`.
5. **Count-Up Numbers (`AnimatedNumber`)**: Exponential ease-out count-up from `0` on mount, then smooth interpolation on value updates. Used for KPIs, menu prices, cart totals, change due, stock counts, days-left estimates, invoice amounts, SAK EMKM debit/credit columns, and margins.
6. **Floating Pill Navigation & Detached Floating Sidebar**:
   - Landing header: centered glass pill (`fixed top-4`, `max-w-4xl rounded-full floating-pill`) with shared `layoutId` hover indicator.
   - Mobile topbar: `sticky top-3 mx-3 mt-3 rounded-full floating-pill lg:hidden`.
   - Desktop sidebar: detached floating `rounded-3xl floating-sidebar` with shared `layoutId` active nav pill.
7. **4-Layer Parallax Scroll Depth**:
   - Layer 1 (`AtmosphericBackdrop`): 3 orbs driven by `useScroll` + `useSpring` (`stiffness: 120, damping: 28, mass: 0.5`) at distinct vertical offsets (`-78px`, `+96px`, `-118px`).
   - Layers 2 & 3 (Landing Hero): Background panorama and title/CTA block moving at decoupled vertical/scale/opacity curves.
   - Layer 4 (Showcase Carousel & Ecosystem Footer): Subtle vertical depth offset across the 3D card stage and bottom ecosystem backdrop.

---

## 6. Entry Flows, Authentication & UMKM Business Registration

Laris supports three frictionless entry paths — all strictly client-side simulations with zero Google OAuth or remote databases:

1. **Landing Hero & Live Sandbox (`LandingSandbox`)**:
   - Primary CTA: **`Coba Demo Tanpa Masuk`** (Try Demo Without Login) — launches immediately into Mode Demo with pre-loaded sample data.
   - Secondary CTA: **`Pilih Peran`** (Choose Role) — opens the role simulation view.
   - Embedded interactive `LandingSandbox` lets visitors experience key F&B actions right on the landing page before entering a workspace.
2. **Demo Mode (`?demo=1`)**:
   - QR-code friendly direct entry URL parameter (`?demo=1`) handled in `src/App.tsx`.
   - Enables instant switching across all 4 roles (`Owner`, `Logistik`, `Pemasaran`, `Kasir`) without logging out.
3. **2-Tab `RoleRegistrationView` (`src/components/AuthViews.tsx`)**:
   Uses `SegmentedTabs` to separate existing simulation access from new UMKM onboarding:
   - **Tab 1 — `Masuk Simulasi` (Simulation Sign-In)**: Enter display name, business name, and pick one of 4 roles. Workspace data persists seamlessly when switching roles via **Keluar sesi** (Sign out).
   - **Tab 2 — `Daftar Usaha Baru` (Register New Business)**: Structured local onboarding capturing both **Company Information** and **Owner Information**, with inline validation and a quick link back to Tab 1.

### New Business Registration Schema (`Workspace` extensions in `src/types.ts`)
| Section | Fields | Notes |
| --- | --- | --- |
| **Company Info** | `name`, `businessType`, `establishedYear`, `businessPhone`, `businessEmail`, `businessCity`, `businessAddress`, `nibOrLegal` | Localized `businessType` presets (`BUSINESS_TYPES_ID` / `BUSINESS_TYPES_EN`) |
| **Owner Info** | `ownerName`, `ownerTitle`, `ownerPhone`, `ownerEmail` | Localized `ownerTitle` presets; validated (name ≥ 2 chars, phone ≥ 8 chars, email format) |
| **Sample Data Toggle** | Pre-load 14-day F&B sample dataset checkbox | Defaults to checked; invokes `seedInitialWorkspaceData` inside `registerNewBusiness()` |

Registering a new business creates a fresh local workspace assigned to the `owner` role, clears prior per-role assistant chat histories, and saves company & owner profile details locally for display in **Settings (`Pengaturan`)**.

---

## 7. Navigation Architecture, RBAC Roles & Settings Profile

### 5 Sidebar Navigation Groups (`PAGE_GROUPS`)
Groups filter dynamically against the active role's `allowedPages`; empty groups are hidden automatically.

1. **Utama** (Overview): `ringkasan`
2. **Penjualan & Kasir** (Sales & POS): `kasir`, `riwayat`
3. **Stok & Pembelian** (Inventory & Purchasing): `stok`, `saran-beli` (displays pending count-up badge), `pembelian`, `mutasi`
4. **Menu & Pemasaran** (Menu & Marketing): `takaran`, `pemasaran`
5. **Laporan & Sistem** (Reports & System): `laporan`, `aktivitas`, `pengaturan`

### 4 Simulated Roles (`ROLE_META` in `src/types.ts`)
| Role ID | Title | Short Label | Default Landing Page | Module Access |
| --- | --- | --- | --- | --- |
| `owner` | General Manager | Owner | `ringkasan` | Full access (all 12 modules) |
| `logistik` | Supply Chain Management | Logistik | `stok` | `stok`, `saran-beli`, `pembelian`, `takaran`, `mutasi` |
| `marketing` | Marketing Executive | Pemasaran | `pemasaran` | `pemasaran`, `laporan` |
| `kasir` | Cashier | Kasir | `kasir` | `kasir`, `riwayat` |

### Settings Page (`PengaturanPage`)
Consolidates all configuration and prototype controls in one dedicated screen:
- Saved **Company & Owner Profile Summary** (displayed with hairline dividers when registered via `Daftar Usaha Baru`).
- **Language Switcher (`ID` / `EN`)** — the *only* place language switching lives in both React and `public/laris.html`.
- **Large Text Toggle** (`15px` ↔ `17px`).
- **Load Sample Data (`Muat Data Contoh`)** — populates 14 days of realistic F&B transactions, stock, invoices, and journals.
- **Reset Simulation Data (`Reset Data Simulasi`)** — clears workspace records and all per-role chatbot histories.
- **Download Project ZIP (`Unduh ZIP Proyek`)** — links to `/api/export/zip?includeMedia=1`.

---

## 8. Floating Role-Aware Local Assistant Chatbot

Both the React app (`src/components/RoleAssistantWidget.tsx` + `src/lib/assistantEngine.ts`) and `public/laris.html` include a 100% local, zero-API rule/keyword assistant that reads live operational state tailored to the active role.

### Layout & Positioning
- **Launcher**: `fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 no-print`, pill-shaped (`rounded-full min-h-[48px]`), dark glass surface (`bg-[#1C1F2E]/92 backdrop-blur-xl`), `#F4A261` `MessageSquare` icon, label hidden on narrow mobile (`hidden sm:inline`), **numeric attention badge** in `#E85D2A` (`tabular-nums`, capped at `99+`, strictly no pulsing dot).
- **Panel**: Liquid Glass floating drawer above the launcher:
  - Width: `w-[calc(100vw-2rem)] sm:w-[392px]`
  - Height: `h-[min(560px,calc(100dvh-6.25rem))]`
  - Header shows localized role assistant title, role subtitle + `Simulasi Lokal` / `Local Simulation`, clear-history button (trash icon), and close button.
- **Toast Clearance**: Global toast stack in `src/App.tsx` is offset upward to `fixed bottom-20 right-4 z-[60]` so notifications never collide with the launcher.
- **Print Safety**: Entire widget carries `.no-print` and is hidden during thermal receipt printing.

### Visual & Interaction Parity (React vs `public/laris.html`)
| Property | React App (`RoleAssistantWidget`) | Standalone (`public/laris.html`) |
| --- | --- | --- |
| User bubble | `#E85D2A`, white ink, `rounded-br-md` | `#E85D2A`, white ink, `border-bottom-right-radius: 6px` |
| Assistant bubble | `bg-white/[0.08]`, subtle white border, `#EEF3FA` ink | Translucent light glass surface, light ink |
| Attention badge | `#E85D2A` pill, white bold tabular count | `#E85D2A` pill, white bold count |
| Launcher icon | `MessageSquare` stroke `#F4A261` | Inline SVG chat bubble stroke `#F4A261` |
| Send button | `.btn-coral` (ice-white meniscus) | `#E85D2A` warm coral button |
| Input mode | Scrollable quick-prompt chips + free text (`maxLength={280}`) | Quick-prompt chips + free text |
| Keyboard shortcuts | `Enter` to send, `Escape` to close | `Enter` to send, `Escape` to close |
| History storage | `laris_assistant_chat_v1_<role>` (max **40** messages) | `laris_html_chat_v1_<role>` (max **30** messages) |
| Live context read | `WorkspaceData`, `cart`, `isOffline`, `pendingSyncCount`, `lang` | `MENU`, `cart`, visible demo figures, `activeRole`, `currentLang` |

### Reset & Language Behavior
- Switching roles loads that role's isolated chat thread.
- Switching `ID` / `EN` refreshes the welcome message if it is the only message in the thread.
- Triggering **Reset Simulation Data** or **Register New Business** invokes `clearAllRoleChatHistories()` so stale business context never leaks across sessions.

---

## 9. Language System & Everyday Copywriting Rules

Managed by `src/lib/i18n.tsx` (React) and an inline dictionary object (in `public/laris.html`).

- **Default Language**: Indonesian (`id`).
- **Shared Persistence Key**: `laris_lang` (`'id'` or `'en'`).
- **Strict Placement Rule**: The language toggle lives **only inside Settings (`Pengaturan`)** — never in the navbar, hero, sidebar footer, or chatbot header.
- **Everyday Copywriting**: UI buttons, headings, tooltips, and explanations use plain, approachable language for non-technical UMKM owners (avoid unnecessary engineering jargon).
- **Preserved Economic & Accounting Terms**: Core F&B business terms remain intact even when switching interface copy to simplify readability or switch to English:  
  **HPP, PO, SAK EMKM, Omzet, Laba Kotor, Margin, Debit, Kredit, Utang Usaha, Persediaan, Faktur, Kas, Tunai / QRIS / Debit**.

---

## 10. Core Prototype Capabilities & Data Visualization

### 7 Flagship Prototype Capabilities
1. **AI Restock + Human-in-the-Loop Draft PO**: Generates restock recommendations constrained by a budget cap, requiring human review/approval before becoming purchase orders.
2. **ActionCards → LayeredSvgStudio + Caption**: Contextual `ActionCardsBar` links directly into `LayeredSvgStudio` pre-seeded with campaign signals and marketing captions.
3. **Mode Demo Tanpa Login (`?demo=1`)**: One-click entry with instant 4-role switching and pre-seeded 14-day F&B operations data.
4. **Voice & Casual-Language Cashier**: Parses natural Indonesian order phrases via `/api/ai/pos-parse` with deterministic local parsing fallback when offline or unconfigured.
5. **Receipt Photo OCR (`ReceiptOcrModal`)**: Extracts invoice line items via `/api/ai/ocr-receipt` (`8mb` JSON limit) and presents a mandatory human review modal before posting to stock/SAK EMKM journals.
6. **Offline-First Mode & Auto-Sync Queue**: Top status pill indicates online/offline state, supports simulated offline toggle, queues POS receipts in `localStorage`, and auto-flushes to `/api/sync/transactions` on reconnect.
7. **Landing Sandbox (`LandingSandbox`)**: Interactive mini-workflow preview directly inside the landing page.

### Charts, Tabs, Modals & SVG Studio
- **Charts (`Recharts`)**:
  - Dual-axis `ComposedChart`: `#9AA6C0` revenue bars + `#EEF3FA` customer count line.
  - Horizontal `BarChart`: menu revenue contribution (`#CBD5E7`).
  - Deep Navy glass tooltip (`#141622`, `rgba(255,255,255,0.16)` border, `12px` radius).
- **Segmented Tabs (`SegmentedTabs`)**: Dark translucent pill track with animated ice-white active indicator via `layoutId`.
- **Modals (`SpringModal`)**: `#05060A/78` blurred backdrop, `rounded-3xl surface` panel, `SPRING_BOUNCY` entrance, `Escape` key dismissal.
- **Layered SVG Studio (`LayeredSvgStudio`)**: Supports `1:1`, `4:3`, `4:5`, and `9:16` ratios; renders with `Plus Jakarta Sans`; allows layer visibility toggles, z-order reordering, text/palette edits, browser save, and `.svg` export.

---

## 11. Local Simulation Architecture, Storage Map & Prototype Boundaries

### Zero External Account / Cloud Database Dependencies
- **Removed**: Firebase SDK, `firebase-applet-config.json`, `security_spec.md` (old Firestore rules), Google Sign-In, and Google Drive OAuth scopes/export UI have all been fully removed.
- **Kept Local**: All business data, sessions, offline queues, language preferences, and chatbot histories live in browser `localStorage`.
- **Project Documentation**: Root `README.md`, `DESIGN.md`, and the synced archive copy `public/assets/aistudio/design_9e085bcf.md` reflect the current local simulation build.

### Active `localStorage` Key Map
| Key | Scope | Purpose |
| --- | --- | --- |
| `laris_lang` | React + `laris.html` | Active language (`'id'` / `'en'`) |
| `laris_large_text` | React | Root font accessibility scale (`'1'` = `17px`, `'0'` = `15px`) |
| `laris_proto_session_v1` | React | Active simulated user profile & role |
| `laris_proto_workspace_v1` | React | Workspace profile (incl. company/owner info), inventory, POS history, POs, invoices, SAK EMKM journals, campaigns |
| `laris_offline_sync_queue_v1` | React | Pending offline POS transactions (max 200 items) |
| `laris_simulated_offline_v1` | React | Manual offline simulation toggle (`'1'` / `'0'`) |
| `laris_assistant_chat_v1_<role>` | React | Isolated role assistant history (`owner`, `logistik`, `marketing`, `kasir`; max 40 msgs each) |
| `laris_html_chat_v1_<role>` | `laris.html` | Isolated vanilla-JS assistant history (max 30 msgs each) |
| `laris_html_business_v1` | `laris.html` | Locally registered UMKM company & owner profile (displayed in Settings & read by chatbot) |

### Express Local Server Routes (`server.ts`)
| Method & Path | Purpose |
| --- | --- |
| `GET /api/health` | Simple server health check |
| `GET /api/studio/capabilities` | Reports available studio generation capabilities |
| `POST /api/sync/transactions` | Simulated sync endpoint acknowledging queued offline POS IDs |
| `POST /api/ai/pos-parse` | Casual/voice order parsing (with local client fallback) |
| `POST /api/ai/restock` | Restock suggestion helper (with local fallback) |
| `POST /api/ai/ocr-receipt` | Receipt photo extraction (`8mb` JSON body limit) |
| `POST /api/svg/generate` | SVG graphic layout helper |
| `GET /api/export/manifest` | Read-only file manifest for project export (`?includeMedia=0` omits media) |
| `GET /api/export/zip` | Streams `laris-ui-ux-ipb.zip` via `jszip` (`?includeMedia=1` default) |
| `GET /api/export/design-md` | Serves root `DESIGN.md` directly as a downloadable Markdown attachment |
| `GET /api/export/design-md` | Serves root `DESIGN.md` directly as a downloadable Markdown attachment |

**ZIP Export Security Exclusions**: Automatically skips `node_modules`, `dist`, `.git`, `.aistudio`, `.cache`, `.env*` (except `.env.example`), `*.log`, `*.pem`, `*.key`, `*.zip`, `service-account*.json`, `.ds_store`, and `firebase-applet-config.json`.

### Known Prototype Boundaries
- Data is scoped strictly to a single browser profile; clearing browser storage wipes local workspace records.
- No multi-device real-time sync, payment gateway settlement, tax filing submission, or persistent server database.
- The role-aware floating chatbot is a deterministic local rule/keyword simulation reading live workspace state — it does not invoke any external LLM API.

---

## 12. Accessibility, Reduced Motion & Performance Guardrails

- **Pointer Gating**: Magnetic buttons, spotlight glow, and 3D tilt activate only under `@media (hover: hover) and (pointer: fine)` to keep touch scrolling smooth.
- **Reduced Motion**: Honors both OS `prefers-reduced-motion: reduce` CSS rules and Framer Motion `<MotionConfig reducedMotion="user">`.
- **GPU-First Animation**: Cursor tracking updates CSS custom properties and Framer Motion values (`transform`, `opacity`, `clip-path`) without triggering React state re-renders on `mousemove`.
- **Keyboard Focus**: `:focus-visible` renders a crisp `2.5px solid #EEF3FA` outline with `outline-offset: 2px`.
- **Touch Target Discipline**: Collapsed assistant launcher enforces `min-h-[48px]`, header action buttons are `h-9 w-9`, and tables wrap inside `.table-wrap`.

---

## 13. Standalone Offline File Parity (`public/laris.html`)

`public/laris.html` (automatically copied to `dist/laris.html`, approx. **`702 KB`**) delivers an offline single-file showcase aligned with the React application:

- **Visual Parity**: Deep Navy canvas (`#1C1C28`), Liquid Glass surfaces, `.btn-coral` / `.btn-glass` buttons, and `Plus Jakarta Sans` typography.
- **Zero-Internet Assets**: All **6 raster illustrations** are embedded inline as base64 `data:image/` URIs.
- **6 Interactive Showcase Tabs**:
  1. `Kasir` (POS Cashier)
  2. `Jurnal SAK EMKM` (Accounting Journal)
  3. `Poster Promo` (SVG Promo Poster Preview)
  4. `Laporan Laba` (Profit Report)
  5. `Daftar Usaha` (UMKM New Business Registration — company & owner form saved locally in `laris_html_business_v1`)
  6. `Pengaturan` (Settings — houses the sole ID/EN switcher synced via `laris_lang` plus saved business & owner profile summary)
- **Vanilla-JS Motion Replicas**: Floating Pill navigation, Magnetic buttons, Spotlight cards, 3D Tilt cards, Scroll Reveal stagger, Count-Up numbers (`IntersectionObserver`), and 4-layer Parallax scroll depth.
- **Vanilla-JS Floating Role Assistant**: Mirrors the React chatbot's bottom-right placement, warm coral `#E85D2A` / `#F4A261` accents, quick-prompt chips, free-text input, `ID`/`EN` sync, live `cart`/`MENU`/registered business profile awareness, numeric attention badge, and isolated per-role storage (`laris_html_chat_v1_<role>`, capped at 30 messages).
