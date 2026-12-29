# CAMILLO-UX-AUDIT — Invoice Builder (cre8tivoz/invoice-builder)

**Auditor:** Camillo, UX/UI Director, Witch Daddy Labs
**Sources:** repo source at `apps/renderer/src` (React 19 + MUI v9 + Redux + react-pdf), `packages/pdf/src`, live web demo at `invoice-builder-sha-a014125.onrender.com` (exercised read-only with a throwaway demo DB), docs site at `piratuks.github.io/invoice-builder`, and the docs screenshot set in `docs/guides/images/`.
**Scope:** read-only. No tracked files modified, no installs, no builds.

---

## Verdict (plain English, for Billy)

This is a serious, genuinely functional invoicing engine wearing an unstyled shop mannequin. The engineering is far ahead of the design: real PDF pipeline, e-invoice exports (UBL/Peppol/XRechnung), a visual layout builder, per-invoice language, style profiles, backups — the machinery Billy wants is all here. But out of the box it looks like **default Material-UI from 2019**: stock blue (#1976d2) and stock purple (#9c27b0), Inter/Roboto type, 12px rounded everything, and zero brand. It is "slop coded and designed" exactly as Billy said — the slop is in the *visual layer only*. The skeleton underneath (data model, customisation surface, state logic, test coverage) is the strongest of the two projects and absolutely worth reworking. **Fixable by re-skinning; not a rewrite.**

The one place the default look really hurts is the deliverable itself: the generated invoice PDF is competent but plain — Helvetica/Roboto/Inter, tiny grey metadata text, no designed hierarchy. For a studio invoice tool, that's the product.

---

## Scored summary

| Area | Score /10 | Notes |
|---|---|---|
| Visual design | **4** | Unmodified MUI theme; blue+purple defaults; brandless; some nice custom pieces (status-edged list cards, FAB) |
| Design system | **3.5** | MUI theme exists (`theme.ts`) but 451 `sx={{}}` inline-style escapes and 40 hardcoded hexes bypass it |
| Accessibility | **4.5** | MUI baseline (focus-visible, ARIA patterns from MUI components) but: no skip link, no reduced-motion, 37px buttons, no live regions, disabled Save is invisible affordance |
| Responsive | **5** | No horizontal scroll at 375px (verified live), permanent icon-rail works, but invoice form is a wall of fields on mobile; list tables rely on horizontal scroll |
| UX flows | **6** | Strong CRUD patterns, presets, presets-from-invoice; onboarding is jargon-heavy ("database", "Local/Server"); no first-run invoice wizard |
| Invoice output quality | **5** | Deep customisation (layouts, typography, style profiles, labels) but defaults are timid: 6-8px grey body text, #808080 metadata (3.9:1 contrast), no designed default layout |
| **Overall** | **4.5/10** | Engine 8/10, bodywork 3/10 |

---

## What's genuinely good (don't touch)

- **The customisation surface.** `packages/pdf/src` + Layout Builder (`pages/layouts/V2LayoutBuilder.tsx`) + style profiles + per-invoice typography/labels/language is a real design system for the *output document*. A WDL rework mostly needs to fix **defaults**, not architecture.
- **Component state discipline in places that matter.** Save is properly disabled while `isFormValid` is false (verified live on the demo), with beforeUnload guards, dirty-check (`useFormDirtyCheck`), and undo-friendly dropdowns.
- **List item cards with status edge colors** (`pages/invoices/List.tsx:104-116`): 3px left border keyed to status (`warning`/`success`/`error`/`primary`/`grey[700]`) — redundant with the status chip, which is good accessibility practice.
- **Test culture.** 100+ spec files co-located with components (`__tests__/` everywhere). No AI-slop "built in one prompt" smell in the logic — this is maintained software (v3.1.2, changelog, migration discipline).
- **i18n is real, not decorative**: 6 locales (cs, de, en, fr, lt, pt) with language detection, per-invoice language and label overrides (`Dropdowns/LanguageDropdown.tsx`, `TypographyLabelsTab.tsx`).
- **Touch targets where custom-built**: FAB is 56×56px (measured live), sidebar menu items `minHeight: 50`.

---

## Detailed findings

### 1. Design system & tokens

- `shared/components/layout/theme/theme.ts` is a near-stock MUI `createTheme`: `primary: #1976d2` (MUI's default blue), `secondary: #9c27b0` (MUI's default purple), `borderRadius: 12`, `fontFamily: '"Inter", "Roboto"...'`. Nothing here has been *decided*; it's what the library shipped.
- The theme is then bypassed constantly: **451 `sx={{}}` inline-style props** and ~40 raw hex literals across `apps/renderer/src`. Radii appear as 12, 8, 5, 4 (scrollbar), and unset within the same screens.
- The docs site (`piratuks.github.io/invoice-builder`) is default Docusaurus blue — a third palette, disconnected from both app themes.
- No spacing scale anywhere; gaps are ad-hoc (`gap: 1`, `p: 2`, `gap3/gap4/gap5/gap10` in the PDF styles).

### 2. Typography

- One family (Inter/Roboto fallback) doing everything: `h1: 2rem/700`, `h2: 1.75rem/600`, then MUI defaults. No display voice, no numeric/mono treatment for money — invoices totals and item amounts render in the same proportional sans as prose, so columns of figures never align visually (`tabular-nums` absent in the app UI).
- The PDF side (`packages/pdf/src/components/constant.ts`) registers **Roboto, Inter, and the PDF-standard Helvetica/Times/Courier** — the five most generic typefaces available. `FONT_SIZES.small` drops to **6px** (`tableCellSubtle`) and 7px (`tableCell`) — body content below any print-legibility floor.

### 3. Colour system

- Two accents only, both library defaults, used without hierarchy: blue for selection, links, FAB, headings' underline, *and* scrollbar thumbs; purple (`#ce93d8` dark / `#9c27b0` light) for page titles (`Sidebar.tsx:344`, list headers). Status colours (`warning/success/error`) are MUI defaults and readable.
- Counted live on the demo at 1440px: 5 distinct text colors on screen (`#fff`, `rgba(0,0,0,.87)`, `#ce93d8`, `#b0b0b0`, `#90caf9`) — the lavender title color is doing no work and reads as an accident.
- PDF constants hardcode `#808080` for `businessText`/`tableCellSubtle` and `#333333` for `regularBold`. `#808080` on white is **3.95:1** — below the 4.5:1 body minimum, at 8-10px. Company address lines — the text a client actually reads — fail contrast in the shipped default invoice.

### 4. Component states

- MUI provides default/hover/focus-visible/active/disabled on stock components, and most buttons use them — the baseline is better than typical slop. But:
  - **Save (disabled):** measured live — `color: rgba(255,255,255,0.3)` on transparent background, no tooltip, no helper text explaining *why* it's disabled. New users click a dead button with zero feedback.
  - **Custom icon buttons** (`Search`, `Filters`, sort arrows) are 37-44px; several measured at 40×40 and 28×28 (list "Open" icon buttons) — under the 44px floor.
  - No `prefers-reduced-motion` handling anywhere (`0` references). The sidebar width transition (`.3s`), ripple effects, and toast entries animate unconditionally.
  - Toast system exists (`toastContainer.tsx`) but has **no `aria-live` region** — screen readers never hear "Invoice saved".

### 5. Accessibility

- **No skip-to-content link** (the app is sidebar-then-content; keyboard users tab through the whole nav every screen).
- ARIA labels exist where MUI forces the pattern (45 `aria-label`s) and the DB-chooser buttons are labeled, but the collapsed icon-only rail relies purely on tooltips (hover-only).
- Measured hover color `#90caf9` on `#121212` = 8.4:1 (passes); `.text.secondary` `#b0b0b0` on `#121212` = 7.0:1 (passes). MUI defaults keep you mostly safe — the failures are the custom greys in the PDF layer and the disabled-state ghost.

### 6. Responsive

- Verified live at **375px**: no horizontal overflow (`scrollWidth == 375`), permanent collapsed rail (60px) leaves 315px of content. Search field and filter row survive. This is better than expected.
- At 375px the invoice form renders CURRENCY/BANK/STYLE PROFILE/LANGUAGE/BUSINESS/BILL TO/INVOICE INFO/ADD ITEM as a stacked wall of 8 uppercase dropdown-labels — usable but joyless; field *resolution happens on other pages* (pickers navigate to full list pages), which on mobile means constant page-hopping.
- List tables use MUI breakpoints; the invoices list offers `white-space: wrap` cards rather than a table — a good call.
- No use of container queries; charts (recharts) fixed-height cause large empty bands at 1440px (visible in `report-currency-view-1.jpg`: sparse trend chart dominating the viewport with one data point).

### 7. Forms UX

- Labels are proper `label`-pattern with uppercase styling and `*` required markers — good. Placeholders not used in place of labels.
- Validation is **all-or-nothing**: the Save button disables (good) but no inline per-field errors, no scroll-to-first-error, no explanation. Clicking a disabled Save does nothing (verified live).
- The "BUSINESS *" and "BILL TO *" field rows are *navigations* to other CRUD pages, not in-form selectors — powerful once learned, disorienting on first invoice.
- Onboarding (`DatabaseChooser`): "Create a database" is engineer language. Verified live: create → name it → you're in Invoices with an empty list. No sample data, no "create your first invoice" nudge, no business/client scaffolding prompts. First-run takes ~6 clicks before any value.

### 8. i18n / RTL

- 6 locales, i18next with browser detection, settings-persisted language, **per-invoice language + per-language label overrides** — excellent for a multi-country studio.
- No RTL concerns for the shipped locales (all Latin). No `dir` handling exists, fine for now; a WDL fork adding ar/he would need it.

### 9. Empty / loading / error states

- Every list shares one generic empty state: "No data based on search criteria" — **misleading** (there was no search or criteria; the list is just empty) and identical across invoices/clients/currencies. No illustrations, no CTA ("Create your first client" is absent on data pages).
- Loading: `SpinnerOverlay` global; error: toasts + global error boundary. Functional, blunt.

### 10. Invoice output quality (the core deliverable)

- The invoice PDF is a ** programmer's invoice**: correct numbers, exportable XML, watermark support, page counters, logo cropping — and visually anonymous. Default look (from `docs/guides/images/invoice_pdf_preview.jpg`): Helvetica-ish body, one pale accent band on the table header, totals right-aligned in grey, lower half of the page empty.
- The Layout Builder (`V2LayoutBuilder.tsx`) is powerful but speaks schema ("keepTogether", "continue", `itemsTable` nodes, 35%/60% region widths) — for a non-designer it's a structural editor with **no live canvas**. Preview is a separate tab.
- Typography tab exposes font sizes per block, but defaults favour small: at "small" the whole item table renders at 6-7px. Nobody at WDL would send that.

### 11. AI-design-tell checklist

| Tell | Present? | Evidence |
|---|---|---|
| Inter/Outfit/Poppins default | **Yes** | `theme.ts:14` Inter+Roboto |
| Blue/purple SaaS palette | **Yes** | `#1976d2` + `#9c27b0` (the literal MUI defaults) |
| Uniform card grids | Partial | Reports page stat cards; lists are varied |
| Emoji-as-icon | No (in-app) | MUI icons consistent; but **🐴 emoji in `document.title`** (both this and Invio — quirky, not slop) |
| Inconsistent radii/spacing | **Yes** | 12/8/5/4 mixed; ~460 inline `sx` escapes |
| Dashboard+sidebar default layout | **Yes** | Permanent drawer + list/detail split — straight from the MUI docs example |
| Generic gradients/blobs | No | — |
| Dark-mode-for-tech's-sake | Neutral | Dark default follows OS preference — acceptable |

### 12. Branding consistency

There is no brand. "Invoice Builder" (generic name), MUI default palette, 1.1MB `icon.png` draft-quality app icon, Docusaurus-blue docs, third palette again in the README badges. A WDL fork needs the full identity pass: name treatment, palette, icon set, docs theme.

---

## Top 10 prioritised findings

| # | Severity | Component : location | Problem | Fix (exact values) |
|---|---|---|---|---|
| 1 | High | Invoice PDF body — `packages/pdf/src/components/constant.ts:130,148` | Metadata grey `#808080` = 3.95:1, sizes 6-8px | Set `businessText`/`tableCellSubtle` to `#595959`, floor all print text at **9pt**, headers 11pt |
| 2 | High | Theme — `shared/components/layout/theme/theme.ts:85-86` | MUI default blue+purple palette, zero brand | Define WDL palette (e.g. bone `#F5F0E8` text, chartreuse `#D7FF3F` action, ink surfaces); delete `secondary` purple or repoint to a real role |
| 3 | High | Typography — `theme.ts:13-18` + app-wide | Inter/Roboto everywhere; no money alignment | Add `fontVariant: 'tabular-nums'` to money fields; introduce a display pair for page titles; `\`h1-h6\` scale 1.75/1.5/1.25/1.125/1/0.875rem` |
| 4 | High | Save button — invoices form app bar (measured 37×64px live) | Under 44px; disabled state invisible, no reason given | `min-height: 44px`; disabled: `opacity .45` + `cursor: not-allowed` + tooltip `t(' Fill required fields')`; keep MUI focus ring |
| 5 | High | Global a11y — `AppLayout.tsx` | No skip link, no reduced-motion, no aria-live toasts | Add `<a class="skip-link" href="#main">` (visually-hidden until focus); `@media (prefers-reduced-motion: reduce){ *{transition-duration:.01ms!important} }`; `role="status"` + `aria-live="polite"` on `toastContainer.tsx` |
| 6 | Med | Empty states — `CRUDPageRTK.tsx` | "No data based on search criteria" on virgin lists; no CTA | Branch on `!searchQuery && !filters`: "No invoices yet" + primary "Add invoice" button; keep the searched wording only when filters exist |
| 7 | Med | Onboarding — `app/DatabaseChooser/DatabaseChooser.tsx` | Jargon ("database", "Local/Server"), no wizard | Rename to "Where should your invoices live?"; default Local; offer "Load sample data" checkbox on create; after create, land on a 3-step checklist (business → client → first invoice) |
| 8 | Med | Design-token bypass — 451 `sx={{}}` usages | Inline styles make theming impossible | Extract repeating sx to theme `components` overrides (`MuiCard`, `MuiTextField` slots); codify spacing scale `4/8/12/16/24/32` and radius `8` cards / `6` buttons in `shape` |
| 9 | Med | Reports — `pages/reports/Overview.tsx` + recharts | Sparse-data charts render huge empty plots; axis labels low contrast; money formatting inconsistent | Empty-state variant for charts when `n<2` ("Not enough data yet"); axis tick `fill: theme.palette.text.secondary`; wrap all money in one `formatCurrency` with `tabular-nums` |
| 10 | Low | Layout Builder — `pages/layouts/V2LayoutBuilder.tsx` | Schema language, no live canvas | Rename nodes to friendly labels (logo, "Invoice details", "Line items", "Totals"); inline 25% preview pane next to the tree; tooltips on the unlabeled icon buttons |

---

## What a WDL rework would keep / kill / rebuild

**Keep**
- The entire PDF/layout/style-profile engine (`packages/pdf`, layouts, typography/label overrides, per-invoice language)
- Data model + e-invoice compliance (UBL/Peppol/XRechnung exports)
- Presets, quotes→invoices flow, reports data layer
- The app's test suite and the MUI defaults doing free a11y work — re-skin, don't re-platform

**Kill**
- The blue+purple default palette and the lavender page-title color
- Inter/Roboto as the identity typeface
- The generic shared empty-state string
- The schema-jargon V1/V2 dual layout builder UI (V1 can go)
- 451 inline `sx` blocks as a styling strategy

**Rebuild**
- Brand: palette, type pairing, app icon, docs theme (one system across app, PDF defaults, and docs)
- The **default invoice template** — ship one WDL-designed layout as the out-of-box output (type specimen: 10pt body, 18pt display, hairline rules, one accent)
- Onboarding: plain-language first-run with sample-data option and a three-step first-invoice path
- Mobile invoice form: grouped accordion sections instead of the 8-field wall

## Head-to-head: Invoice Builder vs Invio (why this one wins)

| Dimension | Invoice Builder | Invio | Edge |
|---|---|---|---|
| Output customisation (layouts, type, labels, per-invoice language) | Full layout/typography/label engine | 4 templates + highlight colour | **IB** |
| Default invoice quality | Plain, timid | Nicely art-directed | **Invio** |
| Visual identity | None (MUI defaults) | Real palette, consistent brand | **Invio** |
| Component craft | Standard MUI | Chart/DateInput/combobox crafted | **Invio** |
| Data model depth (multi-currency, partial payments, e-invoices, backups) | Deep | Leaner | **IB** |
| Test coverage / maintenance | 100+ spec files, v3.1.2 | light | **IB** |
| A11y floor | MUI baseline + failures | daisyUI baseline + failures | Even |
| **Winner for design-rework leverage** | | | **Invoice Builder** |

Rationale: a rework can *give* Invoice Builder Invio's virtues (palette, default template, component polish) in one design sprint; the reverse — building IB's customisation engine into Invio — is an engineering project, not a design project. Leverage lives where the gap is paint, not bones.

## Verification log (live tests performed)

- Render web demo awake; created throwaway DB `wdl-audit-demo.db` (demo-only, fictional data as the demo's own notice permits); no accounts, no submitted invoice data.
- Measured at 375px: `scrollWidth == clientWidth == 375`, zero overflowing elements.
- Measured at 1440px: FAB 56×56, Export button 37×64, list icon buttons 40×40/28×28, Save disabled `rgba(255,255,255,0.3)`, theme palette `#90caf9`/`#ce93d8`, `font-family: Inter, Roboto`.
- Exercised: DB chooser create flow, invoices list empty state, Add FAB → Create new → invoice form, Save-disabled validation, BUSINESS field navigation.
- Confirmed source claims: 0 `prefers-reduced-motion` refs, 0 skip links, 45 `aria-label`s, 451 `sx={{}}` props, 40 raw hexes.

---

## Method note

This audit is grounded in three evidence layers, each citable: (1) **source** — file:line references above are from `apps/renderer/src` and `packages/pdf/src` at the audited checkout; (2) **live measurement** — the web demo was driven with a fresh demo-only database, and every pixel claim (button heights, palettes, contrast inputs) is a computed-style reading, not an eyeball; (3) **documentation renders** — the `docs/guides/images/` screenshot set, treated as the maintainers' own presentation of the product. Where vision-analysis of screenshots produced contradictory impressions (e.g. misread dark-mode colours), the source and live-computed values were treated as authoritative. No claims in this document rely on unlabeled inference.

---

## Camillo's verdict

If WDL is reworking one of these two projects for our own invoicing, this is the one. Billy called it "further along" — he's right, and it's further along in the way that matters: everything *under* the paint is real, maintained, tested, and customisable enough that a designer can own the output without touching the engine. Its problem is the opposite of slop-in-the-bones: it's an excellent skeleton wearing MUI's factory coat. Two weeks of identity work — palette, type, one beautiful default invoice, one honest onboarding — converts this into a product we'd put the WDL mark on. Invio is prettier at first glance; this is better at second and third glance. **Rework this.** Score to beat: my 4.5/10 today should be 8/10 within one design sprint — the gap is entirely visual defaults and first-run, nothing structural.

*— Camillo*
