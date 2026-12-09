# Testing Methodology & Performance Benchmarks

GearboxLab uses **zero external test frameworks**—every verification harness is a self-contained Node.js script (Node ≥ 18) that loads `gearboxlab.html` in a `vm.runInContext` sandbox.

## 1. Complete Verification Suite (All 8 Harnesses)

| Harness | Command | What It Verifies | Verified v27 Result |
| :--- | :--- | :--- | :--- |
| **Unified CI Runner** | `node gearboxlab_verify.js` | Runs all 8 harnesses, offline boot without `THREE`, JS syntax, Markdown links, and doc-vs-code symbol/line checks (`--quick` skips fuzzer) | `ALL GATES PASS` |
| **Self-Doc & Self-Tests** | `node gearboxlab_selfdoc.js --check` | `23/23` built-in self-tests (`TEST-01`–`TEST-23`), doc/schema sync, negative drift injection | `IN_SYNC`, `23/23 PASS` (`~3.2 s`) |
| **Math Equivalence** | `node gearboxlab_math_equiv.js` | `8/8` duplicate-free static audit, `8/8` IEEE-754 ULP proofs | `8/8` static, `8/8` ULP, `23/23` |
| **Dimensional Audit** | `node gearboxlab_dim_audit.js` | `9/9` SI checks, `84/84` live equation proofs, `30` catalog fields, CSV/JSON boundaries | `9/9 PASS` (`84/84` SI proofs) |
| **Robustness Lab** | `node gearboxlab_robustness_lab.js` | `160` adversarial builds, Lipschitz sensitivity, stall discontinuity, FP accumulation, Joule creep | `0` numerical failures, `4/4` regressions |
| **Knowledge Graph** | `node gearboxlab_knowledge_graph.js` | `131` nodes, `325` edges, `8/8` sync checks, negative-injection audit | `HEALTHY`, `8/8 PASS` |
| **Reproducibility** | `node gearboxlab_repro.js` | Cross-sandbox replay, FNV-1a tamper rejection, 4-way root-cause attribution | `6/6 PASS` (`bundleHash=F214DA8D33595244`) |
| **Multi-Objective Opt** | `node gearboxlab_opt_engine.js` | `160` explored builds, Pareto dominance, ±95% CI robustness, independent replay gate | `14/14` bit-exact (`runHash=88288239F0BCFDB7`) |
| **6-Tier Fuzzer** | `node gearboxlab_fuzzer.js --seed 20261223` | `1,122,536` evaluations across compat, metamorphic, extreme FP, CSV, JSON, 3D sync, discovery | `30/30` regressions, `0` failures (`6.30 s`) |

## 2. Measured Performance & Memory Benchmarks (v27, Node 18)

| Benchmark | Measured Value | Notes |
| :--- | :--- | :--- |
| Uncached full RK4 solve (`50 μs / 10 μs` + GUM CI + compiler) | **`0.879 ms` / build** | Measured across 100 cache-busted builds |
| Uncached fast RK4 solve (`80 μs / 15 μs`) | **`0.080 ms` / build** | `11×` speedup used for optimizer search |
| Cached `SIM_CACHE` hit (true LRU, max `96`) | **`0.007 ms` / call** | Frozen object reference (`0` recomputation) |
| Full result JSON footprint | **`31.4 KB`** (`23.2 KB` fast) | Includes full oscilloscope trace & GUM ledger |
| `DISC_CACHE` memory bound | **Max `32` entries (LRU)** | Bounded in v27 to prevent campaign memory leaks |
| Offline boot (`THREE` undefined) | **`23/23 PASS`** | Zero crash; 3D pane renders offline fallback card |
