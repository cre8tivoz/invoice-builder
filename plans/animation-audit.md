# Animation Audit — invoice-builder renderer

Commit: `da0023a` (main)
Method: Emil Kowalski's `improve-animations` workflow (recon → audit → vet → plan).
Stack: React + MUI v9.6 (theme-level transitions at MUI defaults), dnd-kit for sortable lists, no framer-motion/GSAP. 8 hand-written transitions; the rest of the motion surface is MUI component defaults (Dialog 225ms fade, Menu grow, ripple), which are correct for the stack.

Frequency map: invoice-card selection + list hovers (tens/day), sidebar collapse (occasional), toasts (occasional), DB chooser (first-run only), sortables (drag = dynamic).

## Vetted findings

| # | Severity | Category | Location | Finding | Fix summary |
| --- | --- | --- | --- | --- | --- |
| 1 | HIGH | Performance | `app/Sidebar.tsx:320` | `transition: 'width 0.3s'` — animates a layout property; the entire main content reflows every frame for 300ms on each sidebar toggle | Inherent to a collapsible sidebar (content must rewrap; transform can't fake it). Reduced to 240ms on MUI's standard easing via `theme.transitions.create` | 
| 2 | MED | Easing & duration | `pages/invoices/List.tsx:112` | `transition: '0.25s'` — bare duration defaults to CSS `ease` and transitions **every** property on the card | Scoped to `background-color 150ms ease` (colour change, tens/day) |
| 3 | MED | Performance / cohesion | 5 files (below) | `transition: 'all 0.2s ease-in-out'` — `all` animates unintended properties off-GPU; `ease-in-out` is the wrong curve for hover/color | Scoped per file (4× `background-color 150ms ease`, UploadImage adds `border-color`), the documented `ease` curve for hover/colour |
| 4 | MED | Accessibility | `theme.ts` (reduced-motion block, shipped in #2) | Global `transitionDuration: 0.01ms !important` nukes **all** feedback — opacity/color included. Reduced motion should mean fewer and gentler, not zero | Changed to drop movement while keeping 150ms colour/opacity fades (transition-property allow-list) |
| 5 | LOW | Easing & duration | `toast.tsx:27` | Toast stack uses `transform 300ms ease`; documented Sonner-style value is `400ms ease` | Bumped to 400ms; `transform` and `ease` already correct |

Files in finding 3: `LanguageDropdown.tsx:79`, `LocalDatabase.tsx:233`, `ServerDatabase.tsx:228`, `GenericList.tsx:81`, `UploadImage.tsx:83`.

## Explicitly cleared

- dnd-kit `SortableItem` transitions — library-managed, retargetable, correct.
- MUI Dialog/Menu/Snackbar defaults — stock, correct for MUI apps.
- No `@keyframes` anywhere in the renderer (so nothing non-interruptible).
- No animation on keyboard-initiated actions.

## Missed opportunities (max 4, observed)

1. **Save button disabled state** (Camillo audit #4) — the form's primary action flickers enabled/disabled with no visible transition on `opacity`; a 150ms opacity transition would stop the flicker reading as a glitch. Cross-reference, not new.
2. **Detail-pane swap** — selecting a list card teleports the detail content; a 150ms fade on content change would explain the swap. Gated on Camillo #4's button-state fix (same pane).

## Verdict

The motion here is **already mostly right** — small surface, right primitives (transitions not keyframes, transform on toasts). The real work is scoping 5 blanket `all`/bare transitions, easing consistency, and softening my own reduced-motion kill switch from #2.
