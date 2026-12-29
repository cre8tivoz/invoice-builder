# Bug: filter sheet — second selection throws "Cannot assign to read only property"

Found while QA-ing the empty-state wording fix (PR #3/#4); reproduces on
`main` @ `da0023a` with the same steps, so it is pre-existing upstream
behaviour, not a regression from this fork's rework.

## Repro (web mode)

1. Open a database with invoices, go to Invoices
2. Open the filter sheet, click a status chip (e.g. `closed`) — works, list updates
3. Click another status chip (e.g. `unpaid`) — error toast: `Cannot assign to
   read only property 'value' of object '#<Object>'`, and the filter never applies

First click works when the touched objects are plain (in-memory or the
localStorage round-trip); later clicks throw when the item is frozen
(option arrays for client/business filters come through Redux-connected
selectors, which freeze their objects).

## Root cause

`BottomFilterSheet.updateFilter`
(`apps/renderer/src/shared/components/modals/bottomFilterSheet/BottomFilterSheet.tsx`,
lines ~49–67) mutates filter objects in place after a shallow array copy:

```ts
let sf = [...selectedFilter];              // items are shared references
const filter = sf.find(f => f.type === type);
if (filter) {
  if (type === FilterType.status) {
    if (filter.value !== value) filter.value = value ?? '';   // mutates shared object
```

## Suggested fix

Never mutate — replace the item instead, e.g.:

```ts
const sf = selectedFilter.map(f => (f.type === type ? { ...f, value: value ?? '' } : f));
```

with the status-toggle and removal branches handled the same way
(produce new arrays/objects, keep the originals untouched).

Good candidate to contribute back to piratuks/invoice-builder — non-cosmetic,
cleanly isolated, upstream-relevant.
