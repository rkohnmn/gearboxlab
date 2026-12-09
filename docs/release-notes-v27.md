# Release Notes — GearboxLab v27 & Repository Metadata

## Release Highlights (`v27` / Release Candidate `v0.27.0` — 2026-12-09)
- **Offline / Air-Gapped Boot Resilience:** Guarded top-level Three.js scratch vectors, `CALLOUT_ANCHORS`, and `Gearbox3DStage` so GearboxLab boots cleanly and passes all built-in self-tests without external network access.
- **Cache Integrity & Memory Safety:** Upgraded `SIM_CACHE` and `PNEU_CACHE` to true LRU, froze cached `simulateBuild()` results against caller mutation poisoning, capped `DISC_CACHE` at `32` entries, and wired automatic cache invalidation into `LabKernel.registerPart` / `unregisterPart`.
- **Custom-Part Reproducibility:** `Repro.captureExperiment` snapshots active `LabKernel` custom parts into `bundle.customParts`, and `Repro.replayExperiment` cleanly restores them for bit-exact clean-session replay (`BIT_EXACT_MATCH`).
- **Strict Optimizer Constraints & Event Diagnostics:** Added strict constraint-key validation (`minFps`/`maxFps`) in `OptEngine` and a bounded 32-entry diagnostic error ring buffer (`getLastErrors()` / `clearErrors()`) in `LabKernel.emit()`.
- **Release-Prep Fixes & Unified Verification (`v0.27.0` RC):** Fixed `Gearbox3DStage.updateCallouts()` (`targetX`/`targetY` + `store.state`) and BOM `undefined` spec cells (`formatPartSpecSummary()`), added `TEST-23`, added unified `gearboxlab_verify.js` with doc-vs-code symbol/line checks, and shipped full visual showcase assets and [releasing.md](releasing.md).

## Versioning Conventions
- **GitHub Releases (SemVer `vMAJOR.MINOR.PATCH`):** Pre-1.0 releases start at **`v0.27.0`** (aligned with engineering revision `v27`) until P1 UI sanitization is resolved for `v1.0.0`. See [releasing.md](releasing.md).
- **Solver Semantic Version (`Solver.SOLVER_VERSION`):** `3.0.0-RK4-TWIN` — bumped only when core physical/numerical integration semantics change.
- **Artifact Schemas:** Explicitly versioned (`gearboxlab-repro-v1`, `gearboxlab-experiment-v2`, `gearboxlab-kg-v1`) and upgradable via `LabKernel.migrateArtifact()`.

## Recommended GitHub Repository Metadata

- **About / Pinned Description (148 chars ≤ 160):**
  `Zero-build single-file RK4 electromechanical & pneumatic digital twin: WebGL 3D cutaway CAD, 5-base-SI algebra, GUM uncertainty, and Pareto optimizer.`
- **Recommended GitHub Topics (14):**
  `digital-twin`, `physics-simulation`, `runge-kutta`, `dimensional-analysis`, `uncertainty-quantification`, `pareto-optimization`, `multi-objective-optimization`, `reproducible-research`, `threejs`, `webgl-cad`, `electromechanical`, `zero-dependency`, `javascript`, `airsoft-engineering`
- **Social Preview Image:** Upload [`assets/social-preview.png`](../assets/social-preview.png) (`1280×640`) under **Settings → General → Social preview**.
- **Project Status:** Pre-1.0 Release (`v0.27.0`, MIT Licensed); P1 `escHtml()` UI sanitization tracked in [ROADMAP.md](../ROADMAP.md).
