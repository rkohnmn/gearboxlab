<p align="center">
  <img src="assets/social-preview.png" alt="GearboxLab social preview featuring a live WebGL 3D cutaway gearbox and 50 microsecond RK4 armature current and piston displacement waveforms" width="100%">
</p>

<h1 align="center">GearboxLab</h1>

<p align="center">
  <strong>Zero-build, single-file electromechanical &amp; pneumatic digital twin — pairing a deterministic RK4 ODE solver, 5-base-SI dimensional algebra, ±95% ISO GUM uncertainty propagation, WebGL 3D cutaway CAD, and reproducible Pareto optimization in one standalone HTML workbench.</strong>
</p>

<p align="center">
  <code>Single-File (~500 KB)</code> •
  <code>Zero Dependencies</code> •
  <code>RK4 50 μs / 10 μs</code> •
  <code>5-Base-SI Verified</code> •
  <code>23/23 Self-Tests</code> •
  <code>MIT License</code> •
  <code>v0.27.0</code>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> •
  <a href="https://rkohnmn.github.io/gearboxlab/">Live Web App</a> •
  <a href="#why-choose-gearboxlab">Why GearboxLab</a> •
  <a href="#visual-showcase">Showcase</a> •
  <a href="#interactive-workflows">Workflows</a> •
  <a href="#annotated-feature-gallery">Gallery</a> •
  <a href="#architecture-overview">Architecture</a> •
  <a href="docs/index.md">Docs</a> •
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

---

## What GearboxLab Is

Most mechanical drivetrain calculators rely on static lookup tables ("M120 spring ≈ 400 FPS") that ignore battery internal resistance sag, armature inductance, back-EMF, spring preload nonlinearity, cylinder-to-barrel volume matching, and Premature Engagement (PME) timing collisions.

**GearboxLab** replaces static heuristics with a verifiable, browser-native digital twin modeled on Tokyo Marui-spec **V2 (M4/AR-15)** and **V3 (AK/G36)** electric airsoft gearboxes (AEGs)—an accessible, high-speed coupled DC-motor + compressible-gas + intermittent-gear-impact physical system. Try it directly on **[GitHub Pages](https://rkohnmn.github.io/gearboxlab/)**, or run the single standalone HTML application ([`index.html`](index.html)) locally with **zero build step**, **zero npm dependencies**, and **8 standalone Node.js verification suites** *(the original Argon 4 prototype is preserved at [`gearboxlab_argon.html`](gearboxlab_argon.html))*.

| Audience | What You Can Do Immediately | Start Here |
| :--- | :--- | :--- |
| **Simulation & Numerical Engineers** | Inspect a `50 μs / 10 μs` RK4 coupled ODE kernel, 5-base-SI dimensional algebra (`40` units), IEEE-754 ULP proofs, ±95% ISO GUM confidence intervals, and FNV-1a signed `gearboxlab-repro-v1` replay bundles. | [Engineering Reference](docs/engineering-reference.md) · [Simulation & Numerics](docs/simulation-and-numerics.md) |
| **WebGL & Systems Developers** | Explore a zero-build 16-module single-file architecture, Three.js r128 procedural cutaway CAD with tethered 3D part callouts, `131`-node Knowledge Graph, and `1.12M`-eval fuzzer. | [Architecture](docs/architecture.md) · [Subsystems](docs/subsystems.md) · [Contributing](CONTRIBUTING.md) |
| **Airsoft Technicians & Builders** | Compare 8-slot V2/V3 builds side by side, catch `-1.8 ms` PME rack collisions before stripping pistons, overlay bench shunt CSVs (`RMSE`, `R²`), and search Pareto-optimal setups. | [Getting Started](docs/getting-started.md) · [User Guide](docs/user-guide.md) |

---

## Why Choose GearboxLab

| Dimension | Static Calculators & Spreadsheets | Heavy Desktop CAE / Simulink Suites | **GearboxLab** |
| :--- | :--- | :--- | :--- |
| **Physical Fidelity** | Static rules of thumb; ignores sag, inductance, and return timing | Full 3D FEM/CFD (high setup overhead) | Coupled `50 μs` electromechanical + `10 μs` 1D polytropic RK4 ODEs (`0.0153%` convergence drift) |
| **Deployment & Cost** | Simple web forms | Installers, toolchains, licenses | **Single `~500 KB` HTML file** (`index.html`); zero build, runs online, via `file://`, or air-gapped offline |
| **Unit & Math Safety** | Unchecked unit conversions | Tool-dependent | **5-base-SI `Dim` algebra** (`84/84` live proofs) + **`MathKernel`** (`8/8` ULP audits) |
| **Uncertainty & Calibration** | Single point estimates | Optional add-ons | **±95% ISO GUM CI bars** + **Dual-Trace Bench CSV Oscilloscope** (`RMSE`, `MAE`, `R²`) |
| **Reproducibility & QA** | Manual screenshots | Complex project archives | **FNV-1a signed `gearboxlab-repro-v1` bundles**, 4-way diff attribution, **`1.12M`-eval fuzzer** |

### Genuine Engineering Differentiators

- **Deterministic & bit-exact:** Every configuration produces a 64-bit FNV-1a `stateHash` that reproduces bit-identically across runs and sandboxes (`6/6` reference presets unchanged from `v17` through `v27`).
- **Epistemic transparency:** Outputs explicitly separate **Exact Geometric Identities** (`18.72:1` gear ratio, `N × 3.15 mm` stroke), **1D Modeled Physics** (with ±95% CI), and **Heuristic Screening** (shell load index—withholding CIs rather than fabricating them), while refusing invalid steady-state ROF when PME crashes occur.
- **Code-synchronized Knowledge Graph:** `131` nodes and `325` directed edges trace every displayed output back to physical components, parameters, equations, ODE states, assumptions, limitations, and validation tests (`0` undocumented or disconnected nodes).
- **Air-gapped & offline-resilient:** If Three.js CDN assets are blocked or offline, GearboxLab degrades the 3D viewport to an offline notice while keeping the RK4 solver, oscilloscope, Pareto optimizer, knowledge graph, and all `23/23` self-tests operational.

---

## Visual Showcase

<p align="center">
  <img src="assets/hero-3d-studio.png" alt="GearboxLab 3D Studio showing the V2 G&G G2 13.65:1 high-torque cutaway gearbox alongside live ±95% confidence interval delta telemetry and cycle playback controls" width="100%">
  <br>
  <em><strong>GearboxLab 3D Studio</strong> running the <code>V2 G&amp;G G2 13.65:1</code> preset against the Stock V2 M4 baseline: real-time WebGL cutaway assembly, ±95% ISO GUM confidence bands, thermal/capacity telemetry, and cycle phase scrubbing.</em>
</p>

---

## Interactive Workflows

All demonstrations below are recorded directly from the running application in headless Chromium with zero mocked data.

### 1. 3D Cutaway Exploration, Exploded View, Load-Path &amp; PME Collision Demo

Orbit the V2 cutaway assembly, expand components along their assembly axes (`Exploded`), inspect tooth-level stress via the `Load-Path` shader, and trigger the `-1.8 ms` Premature Engagement failure diagnostic with inline SI equations (`Eng` mode).

<p align="center">
  <img src="assets/demo-3d-studio.gif" alt="Demonstration of orbiting the GearboxLab 3D cutaway model, switching to exploded assembly and gears load-path view, and triggering the -1.8 ms PME failure diagnostic in Engineering mode" width="100%">
</p>

### 2. A/B Drivetrain Comparison, Bench Shunt CSV Overlay &amp; Sensitivity Sweeps

Compare two complete 8-slot hardware builds side by side, inspect real-time delta ribbons (`ΔROF`, `ΔLock`, `ΔFPS`, `ΔPME`), overlay a 16-point shunt-resistor bench CSV onto the Dual-Trace Oscilloscope, and sweep gear ratio, spring rating, and motor TPA curves.

<p align="center">
  <img src="assets/demo-ab-oscilloscope.gif" alt="Demonstration of comparing builds in GearboxLab A/B view, loading the 16-point reference shunt CSV onto the dual-trace oscilloscope, and cycling sensitivity sweep modes" width="100%">
</p>

### 3. Multi-Objective Pareto Search, Elasticity Tornado &amp; Live Self-Tests

Search constrained design spaces for non-dominated Pareto builds (distinguishing nominal Pareto points from strictly robust `±95% CI` builds), inspect local parameter elasticities, and execute all `23/23` invariant self-tests live in the browser.

<p align="center">
  <img src="assets/demo-pareto-constraints.gif" alt="Demonstration of running the Multi-Objective Robust Pareto Search across objective pairs, inspecting sensitivity tornado elasticities, and executing the 23/23 in-browser regression self-test suite" width="100%">
</p>

---

## Annotated Feature Gallery

### 1. Interactive 3D Cutaway Workbench &amp; Live ±95% CI Telemetry

<p align="center">
  <img src="assets/gallery-01-3d-workbench.png" alt="Annotated screenshot of GearboxLab 3D Studio highlighting the platform/preset rig, 3D cutaway assembly, live ±95% CI delta HUD, and stage/phase playback dock" width="100%">
</p>

### 2. Exploded Assembly &amp; V3 Load-Path Mechanical Stress

<p align="center">
  <img src="assets/gallery-02-exploded-loadpath.png" alt="Annotated side-by-side screenshots showing the 90% exploded V2 assembly on the left and the V3 AK caged gearset with Load-Path stress colorization on the right" width="100%">
</p>

### 3. Premature Engagement (PME) Detection &amp; Inline SI Equations (`Eng` Mode)

<p align="center">
  <img src="assets/gallery-03-pme-diagnostics.png" alt="Annotated screenshot of GearboxLab detecting a -1.8 ms PME collision failure, marking invalid steady-state metrics, displaying Cause-Consequence-Fix guidance, and showing inline SI equations in Eng mode" width="100%">
</p>

### 4. Dual-Channel A/B Configurator, Virtual Oscilloscope &amp; Bench CSV Validation

<p align="center">
  <img src="assets/gallery-04-ab-oscilloscope.png" alt="Annotated screenshot of the A/B Drivetrain Workbench comparing Channel A and Channel B across 8 hardware slots, dual-trace piston displacement and current oscilloscope with bench CSV overlay, and sensitivity sweep curves" width="100%">
</p>

### 5. Multi-Objective Pareto Frontier, Causal DAG &amp; Regression Self-Tests

<p align="center">
  <img src="assets/gallery-05-pareto-and-research.png" alt="Annotated screenshot of the Multi-Objective Pareto Frontier chart, Parameter Dependency Graph DAG, Sensitivity Tornado elasticity chart, and 22/22 passing automated regression self-tests" width="100%">
</p>

### 6. Runtime SI Physics Verifier, Conservation Ledger &amp; Parametric Discovery Engine

<p align="center">
  <img src="assets/gallery-06-physics-compiler.png" alt="Annotated screenshot of the 13/13 verified SI Physics Compiler, Conservation Law Ledger showing 0.019% electrical residual and 0.0153% RK4 drift, and the Parametric Discovery and Bisection Engine" width="100%">
</p>

### 7. Verified Solver Benchmarks &amp; 160-Config Adversarial Domain Map

<p align="center">
  <img src="assets/benchmark-pareto-and-waveforms.png" alt="Live verified RK4 motor current waveforms including 85A brushless clamp, 3-objective Pareto frontier projection, and 160-build adversarial robustness domain map with 0 numerical failures" width="100%">
  <br>
  <em>Live outputs generated directly from <code>index.html</code> (v27): (A) 50 μs RK4 motor current traces including 85 A brushless ESC current clamping, (B) 2D projection of the 3-objective Pareto frontier (14 Pareto / 11 strictly robust ±95% CI), and (C) 160-build adversarial robustness domain map (0 numerical failures).</em>
</p>

---

## Engineering Capabilities

| Subsystem | What It Actually Implements | Verification Evidence |
| :--- | :--- | :--- |
| **Coupled RK4 Digital Twin (`Solver`)** | `50 μs` electromechanical + `10 μs` polytropic pneumatic (`n = 1.38`) fixed-step RK4 integrator, ISO GUM ±95% CI propagation, and `13`-check runtime physics verifier. | `0.879 ms` avg uncached full solve; `0.080 ms` fast solve (`11×` speedup). |
| **Canonical Math (`MathKernel`)** | `13` frozen IEEE-754 primitives (exact rational gear ratios, factored difference of squares, endpoint-exact `lerp`, `springEnergy`, `batteryOpVoltage`). | `8/8` static duplicate-free audit; `8/8` ULP equivalence tests. |
| **Dimensional Algebra (`Dim`)** | 5-base-SI dimensional checker (`40` registered units) blocking incompatible additions, comparisons, and fractional exponents; auto-converts CSV (`s/mA/cm → ms/A/mm`). | `9/9` dimensional audit checks; `84/84` live SI proofs across 6 presets. |
| **3D Cutaway CAD Viewport (`Gearbox3DStage`)** | Procedural Three.js r128 cutaway gearbox with 168-segment instanced helical spring, tethered 3D part callouts, Load-Path overlay, and offline fallback when `THREE` is absent. | Full `23/23` offline boot verified without `THREE`. |
| **Bench Oscilloscope Validation** | Parses real-world motor current / displacement CSV traces with unit-aware header parsing, reporting `RMSE (A)`, `MAE (A)`, and `R²`. | Verified on built-in `SAMPLE_BENCH_CSV` + `50,000` fuzzed CSV inputs. |
| **Multi-Objective Robust Optimizer (`OptEngine`)** | Seeded Pareto frontier search across competing objectives (`ROF`, `steadyCurrentA`, `lockTimeMs`) with ±95% CI worst-case robustness filtering and strict constraint validation (`minFps`, `maxFps`, `minEnergyJ`, `maxEnergyJ`, `minPmeMs`, `maxSteadyCurrentA`, `maxShellLoadPct`). | `14/14` Pareto solutions bit-exact on full-precision replay (`runHash=88288239F0BCFDB7`). |
| **Experiment Reproducibility (`Repro`)** | Captures all 9 provenance domains (including custom `LabKernel` parts) into FNV-1a signed JSON bundles with 4-way root-cause diff attribution (`CHANGED_INPUTS`, `CHANGED_MODEL`, `NUMERICAL_BEHAVIOR`, `EXECUTION_ENVIRONMENT`). | `6/6` cross-sandbox reproducibility &amp; tamper-rejection checks. |
| **Connected Knowledge Graph (`KnowledgeGraph`)** | Live graph linking `8` components, `28` parameters, `27` equations, `8` states, `12` outputs, `14` constraints, `23` tests, `6` assumptions, and `5` limitations. | `8/8` code-to-graph sync checks; `0` undocumented or disconnected nodes. |
| **Plugin &amp; Extension Kernel (`LabKernel`)** | Runtime custom part registration (`registerPart`), multi-fidelity model comparator (`registerModel`, `compareModels`), multi-hop schema migrations (`v1 → v2`), and diagnostic event bus (`on`, `emit`, `getLastErrors`). | Verified by `TEST-21` and `TEST-22` (including cache invalidation &amp; clean replay). |

---

## Quick Start

### Launch Online or Locally (Zero Build)

- **Live Web App (GitHub Pages):** https://rkohnmn.github.io/gearboxlab/ *(original Argon 4 prototype: [gearboxlab_argon.html](https://rkohnmn.github.io/gearboxlab/gearboxlab_argon.html))*

```bash
git clone https://github.com/rkohnmn/gearboxlab.git
cd gearboxlab
```

Open [`index.html`](index.html) directly in any modern Chromium, Firefox, or Safari browser — or serve locally:

```bash
python3 -m http.server 8000    # Windows: python -m http.server 8000
# Visit http://localhost:8000/
```

> **Offline / Air-Gapped Note:** The 3D viewport loads Three.js r128 from `cdnjs.cloudflare.com`. If offline or behind a firewall, GearboxLab automatically degrades the 3D viewport to an offline notice while keeping the RK4 solver, oscilloscope, optimizer, knowledge graph, and research workbench 100% operational.

### Run the Full Verification Suite (Node.js ≥ 18, Zero Dependencies)

```bash
node gearboxlab_verify.js                  # Unified gate: all 8 suites + offline boot + doc/symbol checks
# Or run focused checks:
node gearboxlab_verify.js --quick          # Fast gate (~12s, skips 1.12M-eval fuzzer)
node gearboxlab_selfdoc.js --check         # 23/23 built-in self-tests + doc/schema drift gate
node gearboxlab_math_equiv.js              # MathKernel static audit + IEEE-754 ULP proofs
node gearboxlab_dim_audit.js               # 5-base-SI dimensional audit (84 live proofs)
node gearboxlab_robustness_lab.js          # 160-config adversarial operating domain map
node gearboxlab_knowledge_graph.js         # 131-node KG sync & negative-injection audit
node gearboxlab_repro.js                   # Cross-sandbox replay & 4-way root-cause attribution
node gearboxlab_opt_engine.js              # Multi-objective Pareto & independent replay gate
node gearboxlab_fuzzer.js --seed 20261223  # 1,122,536-eval 6-tier invariant fuzzer (~6.0 s)
```

---

## Architecture Overview

GearboxLab is organized into **16 exported JavaScript modules** (`window.AirsoftLab`) plus the internal UI `Controller` inside [`index.html`](index.html), grouped into four architectural layers:

```mermaid
flowchart TB
  subgraph Foundation["Layer 1: Mathematical & Physical Kernel"]
    MK["MathKernel (13 IEEE-754 primitives)"]
    DIM["Dim (5-base-SI algebra, 40 units)"]
    CAT["Catalog & Compatibility (V2/V3, 8 slots)"]
    SOL["Solver (50us Elec + 10us Pneu RK4, GUM CI, LRU Cache)"]
  end

  subgraph Intelligence["Layer 2: Verification, Provenance & Optimization"]
    KG["KnowledgeGraph (131 nodes, 325 edges)"]
    SD["SelfDoc (Live Markdown & JSON Schema)"]
    REP["Repro (Signed Bundles & 4-Way Attribution)"]
    OPT["OptEngine (Pareto + ±95% CI Robustness)"]
    DISC["Discovery & Research (23 Self-Tests)"]
  end

  subgraph Extension["Layer 3: Plugin & Extension Kernel"]
    LK["LabKernel (Parts, Models, Migrations, Event Bus)"]
  end

  subgraph UI["Layer 4: Interactive Workbench"]
    ST["Store & Controller (A/B Diff, Telemetry, Audit)"]
    CH["Charts (Oscilloscope, Sweeps, Pareto Canvas)"]
    CAD["Gearbox3DStage (Three.js r128 + Offline Fallback)"]
  end

  MK --> SOL
  DIM --> SOL
  CAT --> SOL
  SOL --> KG & SD & REP & OPT & DISC
  LK --> CAT & SOL & REP
  SOL --> ST --> CH & CAD
```

See [docs/architecture.md](docs/architecture.md) for all 7 architecture diagrams and [docs/subsystems.md](docs/subsystems.md) for exact source line ranges and exported symbols of every module.

---

## Programmatic Console &amp; Node.js Examples

### 1. Register a Prototype Spring and Replay Reproducibly

```javascript
const { Catalog, LabKernel, Repro } = window.AirsoftLab;

// Register a custom prototype M140 spring at runtime
LabKernel.registerPart('spring', {
  id: 'proto_m140_ti', name: 'Prototype M140 Titanium', shortName: 'Proto M140',
  manufacturer: 'Lab', partNumber: 'LAB-140', compat: ['V2'],
  ratingMetric: 140, preloadN: 76, fullCompressedN: 168, coils: 15,
  guideBearing: true, sourceUrl: 'local', fitmentWarnings: [], notes: 'Prototype'
});

const cfg = { ...Catalog.PRESET_BUILDS.v2_stock_m4, slots: { ...Catalog.PRESET_BUILDS.v2_stock_m4.slots, spring: 'proto_m140_ti' } };
const bundle = Repro.captureExperiment({ config: cfg, name: 'Proto M140 Trial' });
// bundle.customParts preserves the prototype definition for clean-session replay
const replay = Repro.replayExperiment(bundle);
console.log(replay.comparison.status); // "BIT_EXACT_MATCH"
```

### 2. Run a Constrained Multi-Objective Pareto Search

```javascript
const { OptEngine } = window.AirsoftLab;
const run = OptEngine.optimize({
  gbType: 'V2',
  budget: 160,
  seed: 20261209,
  constraints: { minPmeMs: 2.0, maxEnergyJ: 1.14, maxFps: 350, maxSteadyCurrentA: 35 }
});
console.log(`${run.paretoCount} Pareto builds (${run.robustCount} strictly robust ±95% CI)`);
```

---

## Supported Configurations &amp; Known Limitations

- **Supported Platforms:** Tokyo Marui-spec **V2** (M4/AR-15) and **V3** (AK/G36) AEG gearboxes across 8 component slots (`shell`, `spring`, `piston`, `cylinder`, `motor`, `gears`, `etu`, `battery`), 6 validated reference presets, and custom runtime parts via `LabKernel.registerPart`.
- **Known Limitations (Transparent Disclosure):**
  1. **1D lumped-parameter pneumatics:** Models cylinder compression and barrel acceleration as a 1D polytropic process (`n = 1.38`); does not model 2D/3D nozzle turbulence, hop-up bucking spin dynamics, or supersonic choking.
  2. **Single-threaded RK4 scratch buffers:** `_eK1.._pK4` `Float64Array` buffers are non-reentrant (isolated to single-threaded execution until moved into Web Workers).
  3. **Limited empirical bench corpus:** Ships with one built-in oscilloscope trace (`SAMPLE_BENCH_CSV`); broader multi-build empirical calibration data is a top community priority.
  4. **Browser DOM tests &amp; HTML escaping:** Automated CI suites run in Node.js VM sandboxes; Playwright CI smoke checks and universal `escHtml()` sanitization across `46` `innerHTML` paths are tracked as P1 items in [ROADMAP.md](ROADMAP.md).

Full details: [docs/known-limitations.md](docs/known-limitations.md).

---

## Documentation Index

Start at the **[Documentation Hub](docs/index.md)** or jump directly to any guide:

| Document | Purpose |
| :--- | :--- |
| [docs/getting-started.md](docs/getting-started.md) | Installation, browser launch, offline mode, and CLI verification |
| [docs/user-guide.md](docs/user-guide.md) | Walkthrough of presets, oscilloscope, bench CSV import, A/B diff, and Pareto explorer |
| [docs/architecture.md](docs/architecture.md) | 7 Mermaid diagrams covering architecture, simulation flow, data flow, 3D pipeline, and testing |
| [docs/subsystems.md](docs/subsystems.md) | Module-by-module guide to all 16 exported namespaces with exact line numbers |
| [docs/engineering-reference.md](docs/engineering-reference.md) | Complete equation reference (14 SI equations + 13 `MathKernel` primitives, domains, tests) |
| [docs/simulation-and-numerics.md](docs/simulation-and-numerics.md) | RK4 integration, convergence analysis, IEEE-754 arithmetic, and stability |
| [docs/dimensional-analysis.md](docs/dimensional-analysis.md) | 5-base-SI unit algebra, catalog unit conventions, and import/export boundaries |
| [docs/configuration-and-constraints.md](docs/configuration-and-constraints.md) | JSON configuration schema, 13 runtime physics constraints, and invariants |
| [docs/testing-and-benchmarks.md](docs/testing-and-benchmarks.md) | Unified verification runner, all 8 harnesses, fuzzing tiers, and benchmarks |
| [docs/known-limitations.md](docs/known-limitations.md) | Physical, numerical, architectural, and UI/security boundaries |
| [docs/troubleshooting-and-faq.md](docs/troubleshooting-and-faq.md) | Common issues, cache behavior, offline mode, and engineering FAQ |
| [gearboxlab_selfdoc.md](gearboxlab_selfdoc.md) | Auto-generated live API &amp; benchmark reference (CI drift-checked) |
| [docs/archaeology-report.md](docs/archaeology-report.md) | Architectural archaeology excavation (`v4 → v21`) |
| [docs/releasing.md](docs/releasing.md) | SemVer policy, `v*` tag conventions, pre-release checklist, and rollback procedure |

---

## Contributing, Release Status &amp; License

- **Want to Contribute?** See [CONTRIBUTING.md](CONTRIBUTING.md) (includes a contribution guide by skillset—from bench CSV datasets and `LabKernel` physics plugins to UI sanitization) and open priorities in [ROADMAP.md](ROADMAP.md).
- **Community &amp; Support:** [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SUPPORT.md](SUPPORT.md), [SECURITY.md](SECURITY.md), and [.github/DISCUSSION_GUIDELINES.md](.github/DISCUSSION_GUIDELINES.md).
- **Releases &amp; History:** [CHANGELOG.md](CHANGELOG.md), [docs/releasing.md](docs/releasing.md), [docs/release-notes-v27.md](docs/release-notes-v27.md), and [docs/github-release-draft-v0.27.0.md](docs/github-release-draft-v0.27.0.md).
- **License:** Licensed under the [MIT License](LICENSE).

## Acknowledgments

Research, governing equations, and experimental design by **Robbie Kohn**; original procedural 3D modeling concept and rigging by **Argon 4**. Built on classical DC motor electromechanical theory, 1D polytropic gas dynamics, ISO/IEC Guide 98-3 (GUM) uncertainty propagation, and [Three.js r128](https://threejs.org/) for WebGL CAD visualization.
