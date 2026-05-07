# 📌 Pinned Context

> Last pinned: 2026-05-06T20:16 EST
> Session: P0 resolved — git repo initialized (`9d35f08`). Ready to execute P1 God Component decompositions.

---

## What Was Done
- Ran full tech debt scan across all 14 source files (1,948 lines total)
- Identified 2 God Components exceeding the 500-line threshold
- Found 5× TypeScript `any` violations
- Discovered `AimingSystems.ts` is entirely orphaned (never imported)
- Found 4+ dead exports in `LatticeEngine.ts` and `DrillEngine.ts`
- Confirmed TSC passes clean (zero compile errors)
- Confirmed zero TODO/FIXME/HACK markers in codebase
- **Initialized git repository** — baseline commit `9d35f08` on `main`

---

## What's Next

- [x] [P0] **Initialize git repository** — ✅ Done. Baseline commit `9d35f08 chore: initial commit — baseline snapshot before refactoring` on `main`.
- [ ] [P1] **Decompose `PoolTable.vue` (627 lines)** — Extract into: `useTableInteraction.ts`, `useShootingLine.ts`, `DrillOverlay.vue`, `TutorialCallouts.vue`, `ThreeRailPath.vue`
- [ ] [P1] **Decompose `App.vue` (580 lines)** — Extract into: `useTutorial.ts`, `useDrill.ts`, `SidebarPanel.vue`
- [ ] [P2] **Fix `calculateThreeRailPath` return type** (`any → Point[]`) in `LatticeEngine.ts:120`
- [ ] [P2] **Fix `ref<any>` and `as any` casts in `App.vue`** (lines 12, 129, 136) — define `TutorialStepConfig` interface + `shotMode` union type
- [ ] [P2] **Fix `diamond: any` param in `PoolTable.vue:342`** — define a `Diamond` interface
- [ ] [P2] **Wire up or delete `AimingSystems.ts`** — `DiamondSystem`, `FractionalSystem`, `AIMING_SYSTEMS` are all exported but never imported anywhere
- [ ] [P2] **Prune dead engine exports** — `generateLadderDrill`, `calculateKickAim`, `calculateNaturalAim`, `calculateGhostBall`, `calculatePlusAim` are all unused
- [ ] [P3] **Replace `console.log` in `useToast.ts:15`** with a centralized `logger` utility
- [ ] [P3] **Remove `tailwindcss` devDep** if no Tailwind classes are in use (verify first)

---

## Known Issues
- `AimingSystems.ts` is entirely scaffolded but disconnected from the UI — creates a false impression that the Diamond/Fractional systems are active
- `PoolTable.vue` at 627 lines is the highest architectural risk and will compound with every new feature added to it
- **macOS `com.apple.provenance`**: Vite/Vitest and other tools that write temp files to the project directory fail with `EPERM` when run from automated shells. Tests and dev server must be run from Terminal.app or iTerm2 directly.

---

## Hot Files
- `src/components/PoolTable.vue` — 627 lines, God Component, P1 target
- `src/App.vue` — 580 lines, God Component, P1 target
- `src/engine/LatticeEngine.ts` — contains `any` return type + dead exports
- `src/engine/AimingSystems.ts` — fully orphaned, needs decision (wire or delete)
- `src/engine/DrillEngine.ts` — `generateLadderDrill` is dead export

---

## Session Notes
Tech debt scan is complete. No TODOs or compile errors — the codebase is clean by surface metrics but has real structural debt in its two largest components. The smart execution order is:

1. Start with the **quick wins first** (P2/P3 `any` fixes, dead code pruning) to build momentum and clean the type surface before the big refactors.
2. Then tackle **`PoolTable.vue` decomposition** as the highest-risk file.
3. Finally **`App.vue` decomposition** — this one benefits from having the composables from step 2 already established as a pattern.
