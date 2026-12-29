# WDL rework phases (large)

Goal: finish the audited WDL rework of invoice-builder, phases 1-6, each its own merged PR.
Phases 7-8 (invoice template, icon) gated on Billy's approval.

## Phases

1. [done] Save-button + validation feedback (PR #5, merged aabce4f)
2. [done] Reports polish (PR #6, merged 9d0826d)
3. [done] Plain-language database chooser (PR #7, merged 2c25e0f)
4. [done] Layout-builder: new layouts start on V2 + friendly node labels (PR #8, merged bead526)
5. [done] Mobile form: grouped accordion sections (PR #9, merged 3a1281d)
6. [done] Field styles: shared tokens for the form's selector rows (PR #10, merged 7c30ed8)
7. [blocked: Billy] Default invoice template (WDL-designed)
8. [blocked: Billy] App icon + docs theme

Conventions held: unit suite (869) + e2e suite (5/5) green before every merge; Codex review
comments resolved before merging (three P2 review findings addressed across phases 2, 5);
strip-ban and em-dash ban respected throughout.
