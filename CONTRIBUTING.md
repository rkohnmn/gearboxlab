# Contributing to GearboxLab

GearboxLab welcomes mechanical engineers, numerical analysts, airsoft technicians with empirical bench oscilloscope data, and software engineers. Because GearboxLab is a deterministic, zero-dependency single-file engineering application (`gearboxlab.html`), every change must preserve **mathematical consistency**, **dimensional integrity**, **reproducibility**, and **regression safety**.

---

## 1. Local Setup (Zero Build, Zero npm Install)

Requirements:
- **Node.js ≥ 18** (for running the verification suites)
- Any modern browser (for interactive UI / 3D CAD testing)
- Optional: **Python 3** for local HTTP serving (`python3 -m http.server 8000` on Linux/macOS, or `python -m http.server 8000` on Windows)

```bash
git clone https://github.com/rkohnmn/gearboxlab.git
cd gearboxlab

# Verify your clean checkout passes self-tests, doc sync, and symbol checks:
node gearboxlab_selfdoc.js --check
# Or run the unified fast verification gate (~12s, skips 1.12M-eval fuzzer):
node gearboxlab_verify.js --quick
```

You should see `Documentation Sync : IN_SYNC`, `Config Schema Sync : IN_SYNC`, and `Built-In Self-Test Suite : 23/23 PASS`.

---

## 2. Pick Your First Contribution (By Skillset)

| Background | High-Impact Entry Points | Key Files |
| :--- | :--- | :--- |
| **Numerical / Physics** | Add a `LabKernel.registerModel()` solver (e.g., thermal feedback or RK45), audit IEEE-754 primitives, or refine physical bounds. | `gearboxlab.html` (`MathKernel`, `Dim`, `Solver`), `gearboxlab_math_equiv.js`, [Engineering Reference](docs/engineering-reference.md) |
| **Mechanical / Airsoft Tech** | Contribute real bench shunt-resistor current + chronograph CSV traces or verified hardware specs (`PARTS_CATALOG`). | `Catalog.PARTS_CATALOG`, `SAMPLE_BENCH_CSV`, [Physics Discrepancy Template](.github/ISSUE_TEMPLATE/physics_discrepancy.yml) |
| **Frontend / 3D CAD / Security** | Harden `innerHTML` paths with `escHtml()`, improve keyboard/ARIA accessibility, or enhance `Gearbox3DStage`. | `gearboxlab.html` (`Module 05`, `Module 07`), [ROADMAP.md](ROADMAP.md) |
| **Testing / Tooling / Docs** | Add Playwright browser smoke checks, expand `gearboxlab_fuzzer.js` regressions, or improve guides. | `gearboxlab_verify.js`, `gearboxlab_fuzzer.js`, `docs/` |

## 3. Understanding the Codebase Quickly

All application code lives in `gearboxlab.html` (`16` exported subsystems on `window.AirsoftLab`, delimited across `MODULE 01`–`MODULE 09`, `Maintenance`, `MODULE 11`–`MODULE 15`, plus `MathKernel`, `Dim`, and internal `Controller` in `MODULE 07`; `MODULE 10` is intentionally unused). Before editing code:

1. Read [docs/architecture.md](docs/architecture.md) for the data flow and physics dependency diagrams.
2. Read [docs/subsystems.md](docs/subsystems.md) for the exact line ranges and verified exported symbols of each module.
3. Read [docs/engineering-reference.md](docs/engineering-reference.md) before touching any equation in `Solver`, `MathKernel`, or `Dim`.

---

## 4. Common Contribution Workflows

### A. Adding a New Component to the Catalog (or Runtime Plugin)

- For **experimental or one-off hardware**, prefer registering it at runtime via `LabKernel.registerPart(slot, partDef)` without modifying `gearboxlab.html`.
- For **permanent catalog additions** in `MODULE 01` (`Catalog.PARTS_CATALOG`):
  1. Follow the strict unit-suffix convention audited by `gearboxlab_dim_audit.js` (`DIM-07`): every numeric field must carry an explicit unit suffix (e.g., `preloadN`, `fullCompressedN`, `mohm`, `kvRpmV`, `capacityMah`) or be classified as a dimensionless count/ratio.
  2. Include `compat` (`['V2']`, `['V3']`, or `['V2', 'V3']`), `manufacturer`, `partNumber`, `sourceUrl`, and realistic `fitmentWarnings`.
  3. Run `node gearboxlab_dim_audit.js` and `node gearboxlab_selfdoc.js --generate && node gearboxlab_selfdoc.js --check`.

### B. Modifying a Physical Equation

Never duplicate formulas inline inside `solveCorePhysics` or UI renderers:

1. If the mathematical primitive is reusable or numerically sensitive, implement it once in **`MathKernel`** (`gearboxlab.html:1588`) and add an IEEE-754 ULP comparison case in `gearboxlab_math_equiv.js`.
2. Verify dimensional homogeneity in **`Dim.verifyPhysicsEquations`** (`gearboxlab.html:1609`) and run `node gearboxlab_dim_audit.js`.
3. Update **`KnowledgeGraph`** (`MODULE 11`) if you added a new equation, parameter, assumption, or limitation, and verify `node gearboxlab_knowledge_graph.js` reports `HEALTHY (0 undocumented, 0 disconnected)`.
4. Document the equation, variables, SI units, valid domain, and limitations in [docs/engineering-reference.md](docs/engineering-reference.md).
5. **Preset Hash Policy:** If your physical change intentionally alters baseline preset outputs (`stateHash`), explain the physical justification and empirical evidence (e.g., oscilloscope CSV RMSE improvement) in your PR description and update the expected hashes transparently.

### C. Adding a Regression Test

1. **Built-in self-test (`TEST-XX`):** Add a deterministic `run('TEST-XX', ...)` entry inside `Research.runSelfTestSuite()` (`MODULE 08`), map its covered targets in `KnowledgeGraph.TEST_COVERAGE_MAP` (`MODULE 11`) so `auditGraph()` does not flag an orphan test, and regenerate docs with `node gearboxlab_selfdoc.js --generate`.
2. **Fuzzer / Robustness regression:** If you discover a numerical instability, edge-case crash, or invariant violation, minimize the failing configuration and add it to `gearboxlab_regressions.json` or `gearboxlab_robustness_regressions.json`.

### D. Validating Any Change Before Opening a PR

Run the complete unified CI gate (runs all 8 suites, offline boot without `THREE`, JS syntax, Markdown links, and doc-vs-code symbol/line checks):

```bash
node gearboxlab_verify.js
```

Or run individual checks during focused development:

```bash
node gearboxlab_verify.js --quick          # ~12s (skips 1.12M-eval fuzzer)
node gearboxlab_verify.js --docs-only      # ~0.4s (syntax, links, symbols, line counts)
node gearboxlab_selfdoc.js --check
node gearboxlab_math_equiv.js
node gearboxlab_dim_audit.js
node gearboxlab_robustness_lab.js
node gearboxlab_knowledge_graph.js
node gearboxlab_repro.js
node gearboxlab_opt_engine.js
node gearboxlab_fuzzer.js --seed 20261223
```

### E. Generated Reports vs. Committed Baselines

Running the verification scripts regenerates local JSON reports (`gearboxlab_math_report.json`, `gearboxlab_dim_report.json`, `gearboxlab_robustness_report.json`, `gearboxlab_knowledge_graph.json`, `gearboxlab_experiment_bundle.json`, `gearboxlab_opt_report.json`) and increments `totalHistoricalRuns` in `gearboxlab_regressions.json`.

- **Always regenerate & commit** `gearboxlab_selfdoc.md` and `gearboxlab_config_schema.json` (`node gearboxlab_selfdoc.js --generate`) when modifying exported APIs, self-tests, or catalog bounds.
- **Avoid committing timestamp-only churn** in `*_report.json` or `totalHistoricalRuns` unless your PR intentionally updates baseline test/regression results.

---

## 5. Examples of High-Value Contributions

- **Empirical Bench Datasets:** Anonymized oscilloscope motor current (`A` vs `ms`) and chronograph (`FPS` / `J`) CSV traces paired with exact part specifications to expand validation beyond `SAMPLE_BENCH_CSV`.
- **Alternative Physics Models via `LabKernel.registerModel`:** Implementing a 2D nozzle leakage model, thermal decay model, or surrogate solver and benchmarking it against `rk4_coupled_v3` using `LabKernel.compareModels`.
- **UI Security & Accessibility:** Adding `escHtml()` sanitization across `innerHTML` paths and improving keyboard/ARIA navigation.
- **Headless Browser Testing:** Adding lightweight, zero-bloat browser smoke tests for the 3D viewport and UI controls.

---

## 6. Pull Request Process

1. Keep PRs focused on one logical change (do not mix physics refactors with unrelated UI redesigns).
2. Fill out all sections of [.github/pull_request_template.md](.github/pull_request_template.md).
3. Ensure all checks in `node gearboxlab_verify.js` and `.github/workflows/ci.yml` pass without warnings.
4. Be responsive to technical review—engineering claims should be backed by test output, dimensional proofs, or empirical bench measurements.
