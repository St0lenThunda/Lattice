# Global Code Style Guide

## Pillars of Design
Every change to this codebase must be weighed against these three pillars:

1. **Single Source of Truth (SSOT)**:
   - Data should reside in a single location (usually a Pinia store).
   - Components should reflect that state, not maintain a duplicated local copy that can drift.
   
2. **Modularity**:
   - Build components as "Plug-and-Play" units.
   - A component should do one thing well and be easily swappable or removable without breaking the entire application.

3. **Efficiency**:
   - Optimize for performance from the start (e.g., using `shallowRef` for large objects like Chess.js instances).
   - Avoid unnecessary re-renders by using precise watchers and computed properties.

# Continuous Architectural Auditing

## Line Count Monitoring
Proactively monitor the line count of components during development. 
- **Threshold**: 500 lines.
- **Action**: Once a component approaches 400 lines, begin planning the extraction of logic into **Composables** or sub-components. Never allow a component to exceed 500 lines without a documented architectural justification.

## Pillar Awareness (The Triple-Threat)
Every code change must be explicitly audited against the three core pillars:
1. **Single Source of Truth (SSOT)**: Does this data live in exactly one place?
2. **Modularity**: Is this component/function a "Plug-and-Play" unit?
3. **Efficiency**: Is this change optimized for performance (e.g., using `shallowRef` for large objects)?

## Mandatory Testing
Every new component, store, or significant logic block must be accompanied by relevant tests.
- **Unit Tests**: For logic-heavy composables, stores, or sub-components (Vitest).
- **E2E Tests**: For critical user flows like onboarding, gameplay, or settings (Playwright).
- **Parity**: Tests must verify the "Spectral" aesthetics and educational triggers where applicable.

## Mandatory Type Safety
To ensure structural integrity and prevent "Silent Regressions," every code change must pass a type check.
- **Requirement**: Run `npx tsc --noEmit` after every significant edit or before concluding a task.
- **Action**: If errors are found, they must be resolved immediately before the work is considered complete.

*Rule: If a change violates any pillar, lacks required testing, or fails `tsc --noEmit`, it must be refactored/updated before merging.*
