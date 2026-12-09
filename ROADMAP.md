# GearboxLab Roadmap

This roadmap strictly separates **completed, verified capabilities** from **upcoming milestones and research frontiers**. No item is marked complete unless it is implemented in `gearboxlab.html` and verified by automated tests.

---

## Release Priorities for `v1.0.0` (P1)

- [x] **Open-Source License Selection (P0):** Committed [MIT License](LICENSE).
- [ ] **Universal HTML Sanitization (P1):** Add a shared `escHtml()` helper across all `46` `innerHTML` render paths to eliminate DOM XSS risk from untrusted JSON imports or custom part labels.
- [ ] **Three.js Integrity & Offline 2D Schematic Fallback (P1):** Pin the Three.js r128 CDN `<script>` with a Subresource Integrity (`integrity=`) hash and add a lightweight 2D canvas cutaway schematic when running completely offline.
- [ ] **Headless Browser CI Smoke Tests (P1):** Add an automated Playwright DOM/WebGL smoke job in `.github/workflows/ci.yml` to verify `Module 05` (`Gearbox3DStage`) and `Module 07` (`Controller`) alongside the Node.js VM suites.
- [ ] **Accessibility Pass (P1):** Expand keyboard focus management, modal focus traps, and ARIA labels across interactive controls and canvases.

---

## Platform &amp; Solver Evolution (Medium-Term)

- [ ] **Zero-Churn Report Output Directory:** Route volatile test reports (`*_report.json`) and fuzzer run counters out of tracked root paths (e.g., `.gitignore`d `reports/` unless `--write-baseline` is passed).
- [ ] **Modular Source + Single-File Build Option:** Split the 7,027-line `gearboxlab.html` into maintainable ES modules while keeping a zero-dependency build script that outputs the standalone `gearboxlab.html` release artifact.
- [ ] **Web Worker Parallel Solver Contexts:** Refactor module-level `_eK1.._pK4` `Float64Array` scratch buffers into per-instance solver contexts so Monte Carlo uncertainty sweeps and large Pareto searches scale across CPU cores.
- [ ] **Expanded Empirical Bench Validation Corpus:** Bundle 5–10 real-world oscilloscope + chronograph CSV traces spanning stock V2, 13:1 SSG, DSG, brushless, and high-stress V3 builds to quantify empirical error across operating regimes.

---

## Great First Contributions (High Impact, Low Friction)

1. **Empirical Shunt & Chronograph CSV Traces:** Measure real motor current (`A` vs `ms`) and velocity (`FPS`/`J`) on known hardware specs and submit via [Physics Discrepancy Report](.github/ISSUE_TEMPLATE/physics_discrepancy.yml) or PR.
2. **Alternative Physics Models via `LabKernel.registerModel()`:** Implement a 2D nozzle leakage model, thermal winding derating model, or Dormand-Prince RK45 solver plugin and benchmark against `rk4_coupled_v3` via `LabKernel.compareModels()`.
3. **`innerHTML` Sanitization & Keyboard Accessibility:** Incremental, self-contained PRs hardening `Module 07` DOM renderers.

---

## Research Frontiers (Long-Term)

- **Transient Thermal-Electrical Coupling:** Coupled multi-shot armature winding temperature rise (`100+` shot sustained burst) feeding back into `R_motor(T)` and magnet `K_t(T)` derating.
- **Nozzle-to-Bucking Air-Seal & Hop-Up Loss Modeling:** Higher-fidelity pneumatic plugin modeling compressible orifice flow and hop-up bucking rotational energy extraction.
- **Hardware-in-the-Loop (HIL) Telemetry Streaming:** Streaming live benchtop current clamps and optical chronographs via WebSerial / WebUSB into `LabKernel.emit()`.
- **Cross-Lab Open Experiment Archive:** Versioned collection of FNV-1a signed `gearboxlab-repro-v1` bundles enabling independent replication of gearbox engineering claims.

---

## Completed Engineering Milestones (`v17` – `v0.27.0` RC)

- [x] **Coupled RK4 Digital Twin (`v17`):** `50 μs` electromechanical + `10 μs` 1D polytropic pneumatic integrator, ISO GUM ±95% CI propagation, and `13`-check runtime physics verifier.
- [x] **Canonical Math Kernel (`v18`):** Frozen `MathKernel` (`13` primitives), `8/8` duplicate-free static audit, `8/8` IEEE-754 ULP equivalence tests.
- [x] **Dimensional Consistency Framework (`v19`):** 5-base-SI `Dim` algebra (`40` units, `84/84` live proofs), unit-aware CSV import, explicit `unitRegistry` JSON export.
- [x] **Systematic Robustness Laboratory (`v19`):** 160-config adversarial Operating Domain Map separating physical instability (`PME`) from numerical instability (`0` failures), `4/4` minimized regressions.
- [x] **Connected Engineering Knowledge Graph (`v20`):** Live code-synchronized graph (`131` nodes, `325` edges) with backward metric provenance and negative-injection health audit.
- [x] **Architectural Archaeology (`v21`):** 18-snapshot excavation, ghost-key removal, and live `digitalTwin` telemetry exposure.
- [x] **Engineering-Comprehension UI (`v22`):** ±95% CI envelopes on telemetry bars and oscilloscope, inline SI equations in `Eng` mode, Cause → Consequence → Fix warnings, and live KG lineage in metric audit.
- [x] **Live Self-Documentation & Drift Gate (`v23`):** Auto-generated `gearboxlab_selfdoc.md` and `gearboxlab_config_schema.json` with CI drift failure on mismatch.
- [x] **Independent Experiment Reproducibility (`v24`):** 9-domain FNV-1a signed bundles, tamper rejection, cross-sandbox replay, and 4-way root-cause attribution.
- [x] **Multi-Objective Robust Optimization Engine (`v25`):** Pareto frontier search with ±95% CI robustness filtering, interactive Pareto canvas, and independent full-precision replay gate.
- [x] **Plugin & Extension Kernel (`v26` — `LabKernel`):** Runtime custom parts, multi-fidelity model registration/comparison, chainable schema migrations, and event bus.
- [x] **Hardening, Offline Resilience & Release Prep (`v27` / `v0.27.0` RC):** Air-gapped boot without Three.js, cache invalidation + freeze + true LRU + bounded `DISC_CACHE`, custom-part clean-session replay, strict `OptEngine` constraint validation, event-bus error diagnostics, restored 3D tethered callouts + complete 8-slot BOM spec rendering (`TEST-23`), unified `gearboxlab_verify.js` gate, and visual showcase.
