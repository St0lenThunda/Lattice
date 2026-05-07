# 📌 Pinned Context

> Last pinned: 2026-05-06T20:07 EST
> Session: Tech debt scan verified — all four priority tiers (P0–P3) now represented. P0 gap identified: no git repository initialized.

---

## What Was Done
- Ran full tech debt scan across all 14 source files (1,948 lines total)
- Identified 2 God Components exceeding the 500-line threshold
- Found 5× TypeScript `any` violations
- Discovered `AimingSystems.ts` is entirely orphaned (never imported)
- Found 4+ dead exports in `LatticeEngine.ts` and `DrillEngine.ts`
- Confirmed TSC passes clean (zero compile errors)
- Confirmed zero TODO/FIXME/HACK markers in codebase

---

## What's Next

- [ ] [P0] **Initialize git repository** — No VCS = no rollback safety net. All planned P1 refactors (God Component decompositions) are high-risk without the ability to `git reset`. Run `git init && git add -A && git commit -m "chore: initial commit"` before any structural changes.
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
- No git repository initialized — no commit history to reference. **Note:** `git init` fails from automated tools due to `com.apple.provenance` macOS security attribute on the directory. Must be run from a native terminal (Terminal.app or iTerm2) manually.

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
