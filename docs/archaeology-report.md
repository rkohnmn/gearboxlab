# GearboxLab Architectural Archaeology Report (v4 → v21)

## 1. Reconstructed Architectural Timeline (18 Snapshots)

| Era | Versions | Size (Bytes) | JS Lines | Modules | Self-Tests | Defining Architectural Inflection | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| **3D CAD Explainer** | v4 → v9 | 215,519 → 265,027 | 1,772 → 2,175 | 7 | 0 | Zero-build single-file HTML + Three.js V2/V3 procedural CAD, BOM guide, fitment matrix | 
| **Physics Digital Twin** | v10 | 300,614 | 2,739 | 7 | 0 | Coupled RK4 electromechanical (50 μs, $K_t \equiv K_e$) + 1D polytropic pneumatic (10 μs) solver, SI Physics Compiler, ISO GUM 95% CIs | 
| **Radical Simplification** | v11 | 282,694 | 2,682 | 7 | 0 | Removed 701 lines of dead branches, duplicate rendering paths, and redundant state | 
| **Epistemic & Workbench** | v12 → v14 | 315,569 → 352,863 | 3,038 → 3,449 | 8 | 10 | `EpistemicQuantity` ledger, Research Workbench (DAG, Tornado, Bench CSV, versioning), 11 adversarial audit fixes | 
| **Discovery & Self-Opt** | v15 → v17 | 390,420 → 395,964 | 3,910 → 3,992 | 9 | 13 | Autonomous Discovery Lab, Stage-A/B ODE decoupling (`-33.2%`), Stage-Factored `PNEU_CACHE` (`-96.7%` Discovery Stage-B solves) | 
| **Mathematical & Epistemic Invariants** | v18 → v20 | 397,556 → 432,150 | 4,016 → 4,578 | 10 | 17 | Frozen `MathKernel`, 5-base-SI `Dim` algebra + CSV/JSON unit boundaries, live 125-node `KnowledgeGraph` | 
| **Archaeology Cleanup** | **v21** | **432,474** | **4,581** | **10** | **17** | Closed ghost KG parameter keys, removed hardcoded 86 N / 67.2 mm proxy, unified remaining `lerp` & `keMnma` callers | 

## 2. Verified Archaeological Findings & Decisions

### A. Workarounds That Became Permanent Architecture

1. **`keNmA` / `ktNmA` 1000× Misnamed Legacy Alias (Origin: v10)**

   * **Evidence**: v10 stored `core.ke * 1000` (`mN·m/A`) under `keNmA`/`ktNmA`. Even after v19 added canonical `keMnma`/`ktMnma`, 3 internal call sites (`renderLiveTelemetryRail`, `generateValidationReportMd`, `TEST-02`) still read the misnamed keys.

   * **Decision**: **Reversed internally in v21** (all internal UI, Markdown report, and test callers migrated to `keMnma`/`ktMnma`; legacy keys retained only on `digitalTwin` for external JSON backwards compatibility).

2. **Hardcoded M100 `coreProxy` (`peakForceN: 86, strokeMm: 67.2`) (Origin: v19–v20)**

   * **Evidence**: `solveCorePhysics` computed exact `peakForceN`, `strokeMm`, and `vActualMs`, but `simulateBuild()` did not forward them onto `digitalTwin`. Consequently, both `KnowledgeGraph.buildLive()` and `gearboxlab_dim_audit.js` substituted hardcoded stock M100 constants (`86 N`, `67.2 mm`), which silently misstated spring force and stroke on M150/DSG builds.

   * **Decision**: **Reversed in v21** — exposed `peakForceN`, `strokeMm`, and `vActualMs` directly on `sim.digitalTwin` and deleted both hardcoded proxies.

### B. Historical Bugs Whose Root Causes Still Existed Elsewhere

3. **8 Remaining Naive `a + frac * (b - a)` Interpolations in `solveCorePhysics` (Origin: v10–v14)**

   * **Evidence**: v18 replaced `a + f * (b - a)` with endpoint-exact `MathKernel.lerp` in `interpTrace` and `pneuTrace`, but 8 sub-step crossing interpolations inside `solveCorePhysics` (`c1End`, `c3I0`, `c3W0`, `c3IEnd`, `c3WEnd`, `vExitMs`, `pAtExit`, `vPistonImpactMs`) still used the naive form.

   * **Decision**: **Reversed in v21** — routed all 8 sites through `MathKernel.lerp`, preserving bit-exact `stateHash` across all 6 presets.

### C. Ghost / Drifted Configuration References

4. **Ghost Parameter Keys in `KnowledgeGraph.PARAM_TO_EQ` (`etu.precockPct`, `gears.shortStrokeTeeth`) (Origin: v20)**

   * **Evidence**: `PARTS_CATALOG` actually defines `etu.precockingPct`, `etu.triggerDelayMs`, and `gears.cyclesPerRev` (short-stroking is encoded in `piston.teethEngaged` vs. `gears.sectorTeeth`). The mismatched keys produced `value: undefined` on two `PARAMETER` nodes in `gearboxlab_knowledge_graph.json`.

   * **Decision**: **Reversed in v21** — mapped to exact live catalog keys (`28/28` resolved) and added automated `SYNC-08` gate to reject any future `undefined` `PARAMETER` node.

### D. Configuration Options With Non-Physics Roles (Verified, Not Dead)

5. **`spring.coils`, `spring.guideBearing`, `piston.swissCheesed` (`inSolver = 0`)**

   * **Evidence**: None of these three fields enter `solveCorePhysics`, because their physical effects (spring rate/preload and reduced piston mass) are already captured by `preloadN`, `fullCompressedN`, and `massG`. However, all three are actively consumed by `Gearbox3DStage` (lines 3124, 3145, 3159) to render thrust bearings, helical coil counts, and swiss-cheese cutouts.

   * **Decision**: **Justified — Retained**. Deleting them would regress 3D CAD fidelity.

### E. Duplicate Implementations & Re-Entrancy Trade-Offs (Evaluated Against Evidence)

6. **Static `Research.DEPENDENCY_GRAPH` (v13, 17 nodes) vs. Live `KnowledgeGraph` (v20, 125 nodes)**

   * **Decision**: **Justified — Retained**. `DEPENDENCY_GRAPH` serves the compact 3-tier DAG UI panel where 17 grouped nodes remain legible, while `KnowledgeGraph` serves machine-readable full-fidelity provenance and automated gap auditing.

7. **Module-Level `Float64Array` Scratch Buffers (`_eK1.._pK4`, 18 refs) (Origin: v16)**

   * **Evidence**: Retained in `solveCorePhysics` for zero-allocation RK4 derivative evaluation. Safe under single-threaded JS execution, **but** makes `solveCorePhysics` non-reentrant if ever invoked concurrently in shared-memory contexts.

   * **Decision**: **Justified for single-threaded zero-build HTML; flagged for refactor only if multi-threaded Web Worker sharding is adopted**.

8. **Design-From-Scratch Retrospectives**:

   * Exposing a single immutable `CoreState` SI struct from `solveCorePhysics` directly into `digitalTwin` from v10 onward would have prevented the `keNmA` 1000× naming bug, the `peakForceN` ledger recomputation bug (v18), and the `coreProxy` workaround (v21).

   * Keeping the zero-build single-file HTML architecture paired with external zero-dependency Node.js verification harnesses (`fuzzer`, `optimizer`, `math_equiv`, `dim_audit`, `robustness_lab`, `knowledge_graph`) proved strongly justified: zero build fragility while sustaining `1.12M+` automated evaluations per release.

## 3. Post-Correction Verification Summary (v21)

* **Built-In Self-Tests**: `17/17 PASS`

* **Knowledge Graph Sync**: `8/8 PASS` (`125` nodes, `300` edges, `28/28` live `PARAMETER` values, `0` gaps)

* **Math Equivalence & Static Consistency**: `8/8` static, `8/8` ULP equivalence, `6/6` bit-exact preset `stateHash` parity vs. v17

* **Dimensional Analysis**: `9/9 PASS` (`84/84` live SI proofs using real solved `peakForceN`/`strokeMm`/`vActualMs`)

* **Robustness Laboratory**: `160`-config Operating Domain Map, `0` numerical failures, `4/4` persisted regressions

* **Property Fuzzer (`seed=20261217`)**: `1,122,536` evaluations in `5.84 s`, `30/30` permanent regressions, `0` failures