# GearboxLab System Architecture

GearboxLab is a single-file, zero-build engineering workstation (`gearboxlab.html`, `~500 KB`, `7,027` lines) structured into **16 exported modules** on `window.AirsoftLab` (plus the internal UI `Controller` in Module 07). The diagrams below reflect the exact v27 implementation.

---

## 1. Overall Application Architecture

```mermaid
flowchart TB
  subgraph Kernel["Layer 1: Core Physics & Math Kernel"]
    MK["MathKernel (L1588)"]
    DIM["Dim SI Algebra (L1609)"]
    CAT["Catalog (L1304)"]
    CMP["Compatibility (L1414)"]
    SOL["Solver RK4 + GUM CI (L1461)"]
  end

  subgraph Analysis["Layer 2: Verification, Provenance & Optimization"]
    RES["Research & 23 Self-Tests (L5027)"]
    DISC["Discovery Platform (L5434)"]
    KG["KnowledgeGraph (L5819)"]
    SD["SelfDoc Engine (L6172)"]
    REP["Repro Provenance (L6371)"]
    OPT["OptEngine Pareto (L6598)"]
    MAINT["Maintenance Perf Audit (L5807)"]
  end

  subgraph Ext["Layer 3: Plugin & Extension Kernel"]
    LK["LabKernel (L6862)<br/>Parts · Models · Migrations · Event Bus"]
  end

  subgraph UI["Layer 4: Interactive UI & 3D CAD"]
    ST["Store (L2790)"]
    CTRL["Controller & A/B Diff (L4016, internal)"]
    CH["Charts / Oscilloscope / Pareto (L3880)"]
    CAD["Gearbox3DStage Three.js (L2870)"]
  end

  MK --> SOL
  DIM --> SOL
  CAT --> CMP --> SOL
  SOL --> RES & DISC & KG & SD & REP & OPT & MAINT
  LK --> CAT & SOL & DISC & REP
  SOL --> ST --> CTRL
  CTRL --> CH & CAD
```

---

## 2. Simulation Execution Flow (`Solver.simulateBuild`)

```mermaid
flowchart TD
  IN["Input Build Config (gbType + 8 slots)"] --> ENF["Compatibility.enforceGearboxCompatibility()"]
  ENF --> KEY["Compute Cache Key cKey (8 slots + fast/full)"]
  KEY --> HIT{"SIM_CACHE hit?"}
  HIT -- "Yes (LRU refresh)" --> RET["Return Frozen Simulation Result"]
  HIT -- "No" --> PHIT{"PNEU_CACHE hit?"}
  PHIT -- "Yes" --> ELEC["RK4 Electromechanical Loop (50us / 80us)"]
  PHIT -- "No" --> PNEU["RK4 1D Polytropic Pneumatic Loop (10us / 15us)"]
  PNEU --> PSTORE["Store in PNEU_CACHE (LRU, max 160)"] --> ELEC
  ELEC --> FAST{"fast mode?"}
  FAST -- "Yes" --> FREEZE["Object.freeze(result) + SIM_CACHE (LRU, max 96)"]
  FAST -- "No" --> CONV["Coarse RK4 Check (100us / 20us) -> rk4ConvergencePct"]
  CONV --> GUM["ISO GUM ±95% CI Perturbation Sweep"]
  GUM --> COMP["13-Check Physics Compiler + Epistemic Ledger"]
  COMP --> HASH["64-bit FNV-1a stateHash & configHash"]
  HASH --> FREEZE --> RET
```

---

## 3. Data Flow Across Subsystems

```mermaid
flowchart LR
  USER["User Controls / Preset / JSON / Bench CSV"] --> STORE["Store (Active Build + A/B Snapshot)"]
  CUSTOM["LabKernel.registerPart()"] --> CAT["Catalog.PARTS_CATALOG"]
  CUSTOM -. "clearCache()" .-> SOL
  STORE --> SOL["Solver.simulateBuild()"]
  CAT --> SOL
  SOL --> TELEM["Telemetry Cards & ±95% CI Bars"]
  SOL --> OSC["Oscilloscope & Sweep Canvases"]
  SOL --> CAD["Gearbox3DStage Kinematics"]
  SOL --> KG["KnowledgeGraph.traceOutput()"]
  SOL --> REP["Repro.captureExperiment() -> Signed JSON"]
  SOL --> OPT["OptEngine.optimize() -> Pareto Frontier"]
```

---

## 4. 3D CAD Rendering Pipeline & Offline Fallback

```mermaid
flowchart TD
  BOOT["new Gearbox3DStage(container, callouts, onSelect)"] --> CHK{"typeof THREE !== 'undefined'?"}
  CHK -- "No (Air-Gapped / Offline)" --> FALLBACK["Set offlineThreeFallback=true<br/>Render Offline Status Card<br/>Solver & Workbench 100% Active"]
  CHK -- "Yes" --> WEBGL{"WebGLRenderer OK?"}
  WEBGL -- "No" --> WFAIL["Render WebGL Unavailable Card"]
  WEBGL -- "Yes" --> SCENE["Build Studio PMREM EnvMap + 8 Procedural Part SubGroups"]
  SCENE --> LOOP["requestAnimationFrame Loop"]
  LOOP --> KIN["Update Sector/Spur/Bevel/Pinion Angles & 168-Seg InstancedMesh Spring"]
  KIN --> CALLOUT["Project CALLOUT_ANCHORS to 2D SVG Leader Pins"]
  CALLOUT --> RENDER["renderer.render(scene, camera)"]
  RENDER --> LOOP
```

---

## 5. Physics Calculation Dependencies

```mermaid
flowchart LR
  BAT["Battery (V_nom, V_chg, R_bat)"] --> VOP["V_op = lerp(V_nom, V_chg, 0.45)"]
  ETU["ETU / Wiring (R_mosfet, R_wire)"] --> RTOT["R_tot = R_bat + R_wire + R_mosfet + R_motor"]
  MOT["Motor (Kv, R_motor, L_arm)"] --> KE["K_e = 60 / (2π · Kv) = K_t"]
  VOP & RTOT & KE --> RK4E["RK4 Electromechanical<br/>dI/dt, dω/dt, dθ/dt"]
  GEARS["Gearset (Exact Rational Ratio G)"] --> RK4E
  SPR["Spring (F_0, F_pk, stroke)"] --> FSPR["F_spring(x) & E_spring"]
  FSPR --> RK4E
  FSPR & PIST["Piston Mass m_p"] & CYL["Cylinder Vol & Port"] --> RK4P["RK4 Pneumatic<br/>P(V) = P_0 (V_0/V)^n"]
  RK4P --> BB["BB Velocity v_actual, FPS, E_muzzle"]
  RK4E & RK4P --> PME["PME Margin = t_sector_free - t_piston_return"]
```

---

## 6. Configuration Lifecycle

```mermaid
flowchart LR
  PRESET["Preset / Default Config"] --> VALID["Compatibility.enforceGearboxCompatibility()"]
  CUSTOM["LabKernel.registerPart()"] --> VALID
  VALID --> SIM["Solver.simulateBuild()"]
  SIM --> HASH["configHash + stateHash"]
  HASH --> EXPORT["Repro.exportBundle() (FNV-1a Signed + customParts)"]
  EXPORT --> MIG{"Older Schema?"}
  MIG -- "v1 -> v2" --> LMIG["LabKernel.migrateArtifact()"] --> IMPORT["Repro.importBundle()"]
  MIG -- "Current" --> IMPORT
  IMPORT --> REPLAY["Repro.replayExperiment() -> 4-Way Root-Cause Attribution"]
```

---

## 7. Testing & Verification Architecture

```mermaid
flowchart TB
  APP["gearboxlab.html (v27)"] --> VM["Node.js vm.runInContext Sandbox"]
  VM --> T1["gearboxlab_selfdoc.js --check<br/>(23/23 Self-Tests + Doc/Schema Drift Gate)"]
  VM --> T2["gearboxlab_math_equiv.js<br/>(8/8 Static + 8/8 IEEE-754 ULP)"]
  VM --> T3["gearboxlab_dim_audit.js<br/>(9/9 SI Checks + 84/84 Proofs)"]
  VM --> T4["gearboxlab_robustness_lab.js<br/>(160-Config Map + 4/4 Regressions)"]
  VM --> T5["gearboxlab_knowledge_graph.js<br/>(130 Nodes + 8/8 Sync Checks)"]
  VM --> T6["gearboxlab_repro.js<br/>(6/6 Cross-Sandbox & Tamper Checks)"]
  VM --> T7["gearboxlab_opt_engine.js<br/>(14/14 Pareto Independent Replay)"]
  VM --> T8["gearboxlab_fuzzer.js<br/>(1.12M Evals + 30/30 Regressions)"]
  VM --> T9["Offline Boot Check (No THREE global)"]
```
