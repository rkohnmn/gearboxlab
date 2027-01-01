# Changelog

All notable engineering changes to GearboxLab are documented in this file.
Internal engineering revisions (`v17`–`v27`) track architectural milestones; starting with `[0.27.0]`, public releases follow [Semantic Versioning](https://semver.org/) (`v0.x.y` pre-1.0 until P1 UI sanitization is finalized), aligned with `Solver.SOLVER_VERSION` (`3.0.0-RK4-TWIN`) and FNV-1a preset `stateHash` invariance guarantees.

## [Unreleased]

### Fixed
- **Bench CSV unit headers (`parseAndCompareBenchCsv`):** Restored `\b` word-boundary matching that had been corrupted into backspace characters, so headers such as `time_s`, `current_ma`, and `piston_cm` convert to ms/A/mm instead of being treated as native units.
- **Project JSON import/load (`Store.importProjectFromJson`):** Restores serialized `channelBActive` and `baselineRig` so hiding Channel B or locking a custom baseline survives save/export round-trips.
- **Optimizer fitment screening (`OptEngine.optimize`):** Resolves candidate slot IDs to catalog parts before `evaluateFitmentMatrix`, so DSG builds with springs below M140 are excluded as `FIT-DSG-SPRING` DANGER rather than appearing on the Pareto frontier.
- **`simulateBuild({ noCache: true })`:** Honors `noCache` for `SIM_CACHE` writes as well as reads.
- **Stale catalog IDs:** `TEST-09` and Discovery gear-inversion probes now use live part IDs (`shs_15t_steel_rack`, `v2_mech_contacts`) instead of silently falling back to catalog defaults.
- **`Dim` unit `N_m`:** Corrected the registered dimension vector from `[M T^-2]` to torque `[L^2 M T^-2]`.

## [0.27.0] — 2026-12-09 (First GitHub Release · Engineering Revision v27)

### Added (Release Preparation & Contributor Infrastructure)
- **GitHub Pages Entry Point Promotion (`index.html` & `gearboxlab_argon.html`):** Moved Argon 4's original Oct–Nov 2026 prototype from `index.html` to [`gearboxlab_argon.html`](gearboxlab_argon.html) and promoted the v27 application (`gearboxlab.html`) to [`index.html`](index.html) so GitHub Pages and local HTTP roots serve the latest workbench directly.
- **MIT License ([`LICENSE`](LICENSE)):** Added standard MIT open-source license.
- **Unified Local CI & Doc Integrity Runner ([`gearboxlab_verify.js`](gearboxlab_verify.js)):** Single zero-dependency command (`node gearboxlab_verify.js`, `--quick`, `--docs-only`) executing all 8 verification suites, offline/air-gapped boot check (`THREE` undefined), JS syntax checks, Markdown link/media integrity, and automated doc-vs-code exported symbol and line-count audits (wired into `.github/workflows/ci.yml`).
- **Release Engineering Policy & GitHub Release Draft:** Added [`docs/releasing.md`](docs/releasing.md) (SemVer mapping, `v*` tag conventions, branch/rollback workflow, release checklist) and [`docs/github-release-draft-v0.27.0.md`](docs/github-release-draft-v0.27.0.md).
- **Visual Showcase & Media Assets (`assets/`):** Added live-captured `hero-3d-studio.png`, 3 workflow demonstration GIFs (`demo-3d-studio.gif`, `demo-ab-oscilloscope.gif`, `demo-pareto-constraints.gif`), 6 annotated capability gallery cards (`gallery-01` through `gallery-06`), and a regenerated `1280 × 640` `social-preview.png` built from an authentic WebGL cutaway render and `traceData` waveform.
- **`TEST-23` Regression Coverage (`index.html`):** Added `TEST-23` in `Research.runSelfTestSuite()` (mapped into `KnowledgeGraph` at `131` nodes / `325` edges) verifying 3D callout `targetX`/`targetY` projection and complete 8-slot BOM spec coverage.

### Fixed
- **3D Tethered Part Callouts (`Gearbox3DStage.updateCallouts`, `index.html`):** Replaced undefined `this.cam.panX`/`panY` with `this.cam.targetX`/`targetY`, initialized `this.nodeSmoothPos` in the constructor, and fixed `Store.state` → `store.state`, eliminating a 60fps `TypeError` and restoring all 8 interactive 3D part nodes and SVG leader lines.
- **BOM Table & CSV `undefined` Spec Cells (`index.html`):** Extracted shared `formatPartSpecSummary()` helper so spring, gearset, ETU, and battery rows display structured specs instead of `undefined` in `BOM & Physics` and blank cells in BOM CSV exports.
- **Documentation-to-Code Accuracy:** Corrected stale symbol names, line numbers, spring helix segment count (`168`), and module numbering across `docs/subsystems.md`, `docs/engineering-reference.md`, `docs/architecture.md`, `CONTRIBUTING.md`, `docs/getting-started.md`, `docs/testing-and-benchmarks.md`, `docs/known-limitations.md`, and `ROADMAP.md`.

### Preserved Platform Baseline (`v17`–`v27`)
All core simulation, math kernel, dimensional algebra, knowledge graph, reproducibility, optimization, and `LabKernel` capabilities from engineering revisions `v17`–`v27` below remain bit-exact (`v2_stock_m4` `stateHash=6A99A64455740A16`, `v2_dsg_brushless` `stateHash=2DE04EEBF1A954A2`).

## [v27] — 2026-12-09 (Independent Technical Review Board Remediations)

### Fixed
- **Offline / Air-Gapped Boot Crash**: Lazy-initialized Three.js helical scratch vectors and `CALLOUT_ANCHORS`, and guarded `Gearbox3DStage` against `typeof THREE === 'undefined'` with a graceful offline fallback card (`22/22` self-tests now pass completely offline).
- **Stale Simulation Cache & Cache Poisoning**: Added `Solver.clearCache()` and `Discovery.clearCache()` auto-invoked by `LabKernel.registerPart` / `unregisterPart`; froze cached `simulateBuild()` results (`Object.freeze`) to block caller mutation poisoning; upgraded `SIM_CACHE` and `PNEU_CACHE` to true LRU; bounded `DISC_CACHE` to `32` entries.
- **Custom-Part Reproducibility Divergence**: `Repro.captureExperiment` now snapshots active custom `LabKernel` parts into `bundle.customParts` (omitted for standard presets to preserve bit-exact `bundleHash`), and `Repro.replayExperiment` temporarily restores them cleanly in a `try/finally` block (`BIT_EXACT_MATCH` in clean sessions).
- **Silent Optimizer Constraint Ignorance**: Added strict constraint-key validation (`ALLOWED_CONSTRAINT_KEYS`) and native `minFps`/`maxFps` enforcement in `OptEngine.evaluateConstraints` and `OptEngine.evaluateRobustness`.
- **Silent Event Bus Failures**: Replaced empty `catch (_) {}` in `LabKernel.emit()` with a bounded 32-entry diagnostic error buffer exposed via `LabKernel.getLastErrors()` and `LabKernel.clearErrors()`.

### Added
- `TEST-22` permanent regression test covering all five remediations, wired into `KnowledgeGraph` (`130` nodes, `317` edges) and `SelfDoc`.
- Full open-source repository transformation: rewritten `README.md`, 14-document `docs/` manual including the Engineering Reference Manual, GitHub governance files, issue/PR templates, GitHub Actions CI workflows, and visual assets.

## [v26] — 2026-12-08 (10-Year Research Laboratory Kernel)

### Added
- **Module 15: `LabKernel`**: Runtime custom part registry (`registerPart`/`unregisterPart`), multi-fidelity model registry and bench comparator (`registerModel`/`listModels`/`runModel`/`compareModels`), chainable multi-hop schema migration pipeline (`registerMigration`/`migrateArtifact`, shipping `gearboxlab-experiment-v1 -> v2`), and typed event bus (`on`/`emit`).
- `TEST-21` verifying plugin parts, event bus, `v1 -> v2` migration, and model-vs-bench RMSE comparison.

## [v25] — 2026-12-08 (Multi-Objective Robust Optimization Engine)

### Added
- **Module 14: `OptEngine`**: Seeded multi-objective Pareto frontier search with ±95% CI worst-case robustness filtering and independent full-precision replay verification.
- Interactive Pareto Frontier Canvas UI inside the BOM/Analytics view.
- `gearboxlab_opt_engine.js`, `gearboxlab_opt_report.json`, and `TEST-20`.

## [v24] — 2026-12-08 (Independent Experiment Reproducibility)

### Added
- **Module 13: `Repro`**: 9-domain experiment provenance capture, FNV-1a signed JSON bundle export/import with tamper rejection, cross-sandbox replay, and 4-way root-cause attribution (`CHANGED_INPUTS`, `CHANGED_MODEL`, `NUMERICAL_BEHAVIOR`, `EXECUTION_ENVIRONMENT`).
- `gearboxlab_repro.js`, `gearboxlab_experiment_bundle.json`, and `TEST-19`.

## [v23] — 2026-12-08 (Live Self-Documentation Engine)

### Added
- **Module 12: `SelfDoc`**: Code-generated Markdown documentation (`gearboxlab_selfdoc.md`) and JSON configuration schema (`gearboxlab_config_schema.json`) with automated CI drift detection (`--check`).
- `gearboxlab_selfdoc.js` and `TEST-18`.

## [v22] — 2026-12-08 (Engineering-Comprehension UI Redesign)

### Changed
- Added hatched ±95% GUM CI bands to modeled telemetry bars and shaded ±95% CI envelope to `drawOscilloscope`.
- Upgraded `Guide`/`Eng` mode with inline SI equations (`K_t`, `R_tot`), Operating Regime Strip, Cause → Consequence → Fix warnings, and live `KnowledgeGraph.traceOutput()` lineage inside `openMetricAudit()`.

## [v21] — 2026-12-08 (Architectural Archaeology Excavation)

### Fixed
- Exposed live `peakForceN`, `strokeMm`, and `vActualMs` on `digitalTwin`, replacing hardcoded `86 N / 67.2 mm` proxies.
- Fixed ghost Knowledge Graph parameter keys (`SYNC-08`) and routed 8 remaining naive linear interpolations in `solveCorePhysics` through `MathKernel.lerp`.
- Published `docs/archaeology-report.md`.

## [v20] — 2026-12-08 (Connected Engineering Knowledge Graph)

### Added
- **Module 11: `KnowledgeGraph`**: Live code-synchronized graph across 9 entity classes with backward provenance tracing and negative-injection health auditing.
- `gearboxlab_knowledge_graph.js`, `gearboxlab_knowledge_graph.json`, and `TEST-17`.

## [v19] — 2026-12-08 (Dimensional Consistency & Robustness Laboratory)

### Added
- Frozen 5-base-SI `Dim` algebra (`40` units, `DimensionalError`, 14-equation verifier), `keMnma`/`ktMnma` disambiguation, unit-aware CSV import, and 19-metric `unitRegistry` JSON export.
- `gearboxlab_dim_audit.js` (`9/9 PASS`, `84/84` SI proofs) and `gearboxlab_robustness_lab.js` (160-config Operating Domain Map, `4/4` regressions), plus `TEST-15` and `TEST-16`.

## [v18] — 2026-12-08 (Mathematical Equivalence & Canonical `MathKernel`)

### Added
- Frozen `MathKernel` (`13` canonical IEEE-754 primitives), eliminating duplicated formulas and divergent spring force recomputation.
- `gearboxlab_math_equiv.js`, `gearboxlab_math_report.json`, and `TEST-14`.

## [v17] — Baseline Preserved Reference

- Established canonical bit-exact `stateHash` baselines across all 6 reference presets (`v2_stock_m4`, `v2_g2_ssg_crisp`, `v3_stock_ak74`, `v3_cnc_13_1_ak`, `v2_dsg_brushless`, `v2_pme_hazard`) and the 6-tier invariant fuzzer (`gearboxlab_fuzzer.js`).
