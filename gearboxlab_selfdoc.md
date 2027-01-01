# GearboxLab Live Self-Generated Engineering Reference
> Auto-generated directly from live runtime `3.0.0-RK4-TWIN` (Config Hash: `D7E8672078748689`, State Hash: `6A99A64455740A16`). Do not edit manually; drift is a test failure.

## 1. Public Subsystems & API Surface
| Subsystem | Exported Functions & Constants |
| :--- | :--- |
| **Catalog** | `ASSEMBLY_HIERARCHY`, `PARTS_CATALOG`, `PRESET_BUILDS`, `SAMPLE_BENCH_CSV`, `SCHEMA_VERSION`, `SLOT_ICONS`, `VALIDATION_REGISTER` |
| **Charts** | `drawCurveChart(canvas, sweep, hoverX)`, `drawOscilloscope(canvas, simA, simB, bench, hoverX)` |
| **Compatibility** | `enforceGearboxCompatibility(raw)`, `evaluateFitmentMatrix(r)`, `getCompatibleParts(slotKey, gbType)` |
| **Dim** | `DimensionalError(msg)`, `UNITS`, `add(a, b)`, `assertDim(qty, expectedUnit, label)`, `cmp(a, b)`, `convert(val, fromUnit, toUnit)`, `div(a, b)`, `formatDim(d)`, `fromSI(siVal, unit)`, `mul(a, b)`, `pow(a, exp)`, `q(val, unit)`, `sameDim(d1, d2)`, `sqrt(a)`, `sub(a, b)`, `toSI(val, unit)`, `verifyPhysicsEquations(parts, core)` |
| **Discovery** | `clearCache()`, `generateDiscoveryDossierMd(rep)`, `runCampaign(buildInput, opts)` |
| **Gearbox3DStage** |  |
| **KnowledgeGraph** | `NODE_TYPES`, `auditGraph(graph)`, `buildLive(config, opts)`, `traceOutput(graph, outputId)` |
| **LabKernel** | `clearErrors()`, `compareModels(modelIds, cfg, benchCsv)`, `emit(topic, payload)`, `getCustomPart(slot, partId)`, `getLastErrors()`, `listModels()`, `migrateArtifact(doc, targetSchema)`, `on(topic, fn)`, `registerMigration(fromSchema, toSchema, fn)`, `registerModel(id, spec)`, `registerPart(slot, partDef)`, `runModel(id, cfg, opts)`, `unregisterPart(slot, partId)` |
| **Maintenance** | `runPerfAudit()` |
| **MathKernel** | `MPS_TO_FPS`, `batteryMaxContinuousA(capacityMah, cRating)`, `batteryOpVoltage(vNom, vChg)`, `crossingFraction(prev, next, target)`, `diffOfSquares(a, b)`, `gearTrainRatio(s1, s2, s3)`, `kineticEnergy(massKg, velMs)`, `lerp(a, b, f)`, `msToFps(vMs)`, `polytropicPressure(pAtm, v0, vNow, n)`, `rpmToRadS(rpm)`, `springEnergy(f0, kSpring, strokeM)`, `wrapAngle(th, period)` |
| **OptEngine** | `dominates(a, b, objectives)`, `evaluateConstraints(sim, cons)`, `evaluateRobustness(sim, cons)`, `optimize(spec)` |
| **Repro** | `captureExperiment(opts)`, `compareExperiments(expA, expB)`, `exportBundle(bundle)`, `importBundle(jsonText)`, `replayExperiment(bundle)` |
| **Research** | `DEPENDENCY_GRAPH`, `exportExperimentManifest(stateObj, sim, bench)`, `generateValidationReportMd(sim, bench)`, `runSelfTestSuite()`, `traceGraph(nodeId)` |
| **SelfDoc** | `computeDocHash(text)`, `generateConfigSchema()`, `generateMarkdown(opts)`, `verifySync(existingMd, opts)` |
| **Solver** | `SOLVER_VERSION`, `clearCache()`, `computeDifferentialComparison(buildA, buildB)`, `computeResponseSweep(buildA, buildB, mode)`, `parseAndCompareBenchCsv(csvText, simA)`, `resolveBuildParts(inp)`, `simulateBuild(inp, opts)` |
| **Store** | `createStore()` |

## 2. Configuration Parameters & Catalog Bounds
| Slot | Parameter | Min | Max |
| :--- | :--- | ---: | ---: |
| shell | `massG` | 164 | 312 |
| shell | `yieldStrengthMPa` | 330 | 572 |
| shell | `ratedWindowForceN` | 215 | 510 |
| shell | `frictionFactor` | 0.93 | 1 |
| spring | `ratingMetric` | 100 | 150 |
| spring | `preloadN` | 42 | 86 |
| spring | `fullCompressedN` | 86 | 188 |
| spring | `coils` | 14 | 16 |
| piston | `massG` | 13.4 | 23.4 |
| piston | `teethEngaged` | 8 | 15 |
| cylinder | `portRatio` | 0.56 | 1 |
| cylinder | `barrelLengthMm` | 220 | 400 |
| cylinder | `bbMassG` | 0.25 | 0.28 |
| cylinder | `sealEfficiency` | 0.98 | 0.99 |
| motor | `freeRpm11v` | 18000 | 36000 |
| motor | `noLoadCurrentA` | 1.5 | 2.6 |
| motor | `armatureResistanceOhm` | 0.042 | 0.088 |
| gears | `sectorTeeth` | 8 | 16 |
| gears | `cyclesPerRev` | 1 | 2 |
| gears | `efficiency` | 0.89 | 0.92 |
| gears | `effectiveCycleRatio` | 9.36 | 9.36 |
| etu | `precockingPct` | 0 | 0.82 |
| etu | `switchResistanceOhm` | 0.002 | 0.03 |
| etu | `triggerDelayMs` | 0.5 | 7 |
| battery | `voltageNominal` | 7.4 | 11.1 |
| battery | `voltageCharged` | 8.2 | 12.45 |
| battery | `capacityMah` | 1400 | 2200 |
| battery | `cRating` | 25 | 65 |
| battery | `internalResistanceMohm` | 6.5 | 22 |
| battery | `wiringResistanceMohm` | 5.5 | 11 |

## 3. Physical Equations & Canonical MathKernel
| ID | Governing Equation | SI Dimensional Proof |
| :--- | :--- | :--- |
| `DIM-EQ-01` | Ohm: I = V / R | `[V]/[Ohm] = [A]` (PASS) |
| `DIM-EQ-02` | Back-EMF: V_emf = K_e * ω | `[Nm/A]*[rad/s] = [V]` (PASS) |
| `DIM-EQ-03` | Torque: τ = K_t * I | `[Nm/A]*[A] = [N·m]` (PASS) |
| `DIM-EQ-04` | Rotational KE: 0.5 * J * ω² | `[kg·m²]*[s⁻²] = [J]` (PASS) |
| `DIM-EQ-05` | Inductive Energy: 0.5 * L * I² | `[H]*[A²] = [J]` (PASS) |
| `DIM-EQ-06` | Spring Work: F*L + 0.5*k*L² | `[N·m] + [N/m·m²] = [J]` (PASS) |
| `DIM-EQ-07` | Polytropic Gas: P0 * (V0/V)^n | `[Pa]*[1]^1.38 = [Pa]` (PASS) |
| `DIM-EQ-08` | Pneumatic Force: F = P * A | `[Pa]*[m²] = [N]` (PASS) |
| `DIM-EQ-09` | Impulse-Momentum: ∫F dt == m * v | `[N·s] - [kg·m/s] = [N·s]` (PASS) |
| `DIM-EQ-10` | Muzzle KE: E = 0.5 * m * v² | `[kg]*[m/s]² = [J]` (PASS) |
| `DIM-EQ-11` | 0.20g Equiv Velocity: v = √(2E/m) | `√([J]/[kg]) = [m/s]` (PASS) |
| `DIM-EQ-12` | Battery Pack Energy: E = Q * V | `[mAh->C]*[V] = [J]` (PASS) |
| `DIM-EQ-13` | Thermal Rise: ΔT = E / (m * c_p) | `[J]/([kg]*[J/(kg·K)]) = [K]` (PASS) |
| `DIM-EQ-14` | Cyclic Rate: f = 1 / T_cycle | `[1]/[ms->s] = [Hz]` (PASS) |

**Canonical `MathKernel` Operations**: `MPS_TO_FPS`, `batteryMaxContinuousA`, `batteryOpVoltage`, `crossingFraction`, `diffOfSquares`, `gearTrainRatio`, `kineticEnergy`, `lerp`, `msToFps`, `polytropicPressure`, `rpmToRadS`, `springEnergy`, `wrapAngle`

## 4. Registered SI Units & Exact Conversion Factors
| Unit | SI Scale Factor | Dimension Vector `[L, M, T, I, Θ]` |
| :--- | ---: | :--- |
| `1` | `1` | `[1]` |
| `rad` | `1` | `[1]` |
| `m` | `1` | `[L]` |
| `mm` | `0.001` | `[L]` |
| `cm` | `0.01` | `[L]` |
| `m2` | `1` | `[L^2]` |
| `m3` | `1` | `[L^3]` |
| `cm3` | `0.000001` | `[L^3]` |
| `kg` | `1` | `[M]` |
| `g` | `0.001` | `[M]` |
| `s` | `1` | `[T]` |
| `ms` | `0.001` | `[T]` |
| `A` | `1` | `[I]` |
| `mA` | `0.001` | `[I]` |
| `K` | `1` | `[Θ]` |
| `degC` | `1` | `[Θ]` |
| `Hz` | `1` | `[T^-1]` |
| `rad_s` | `1` | `[T^-1]` |
| `rpm` | `0.10471975511965977` | `[T^-1]` |
| `m_s` | `1` | `[L T^-1]` |
| `fps` | `0.3047999902464003` | `[L T^-1]` |
| `N` | `1` | `[L M T^-2]` |
| `N_m` | `1` | `[L^2 M T^-2]` |
| `Nm` | `1` | `[L^2 M T^-2]` |
| `J` | `1` | `[L^2 M T^-2]` |
| `W` | `1` | `[L^2 M T^-3]` |
| `Pa` | `1` | `[L^-1 M T^-2]` |
| `bar` | `100000` | `[L^-1 M T^-2]` |
| `Ns` | `1` | `[L M T^-1]` |
| `mNs` | `0.001` | `[L M T^-1]` |
| `kg_m2` | `1` | `[L^2 M]` |
| `V` | `1` | `[L^2 M T^-3 I^-1]` |
| `Ohm` | `1` | `[L^2 M T^-3 I^-2]` |
| `mOhm` | `0.001` | `[L^2 M T^-3 I^-2]` |
| `H` | `1` | `[L^2 M T^-2 I^-2]` |
| `Nm_A` | `1` | `[L^2 M T^-2 I^-1]` |
| `mNm_A` | `0.001` | `[L^2 M T^-2 I^-1]` |
| `C` | `1` | `[T I]` |
| `mAh` | `3.6` | `[T I]` |
| `J_kgK` | `1` | `[L^2 T^-2 Θ^-1]` |

## 5. Physics Compiler & Fitment Constraints
- **`DIM-KVL`** (DIM-KVL): All terms = kg·m^2·s^-3·A^-1 (V)
- **`DIM-TORQUE`** (DIM-TORQUE): All terms = kg·m^2·s^-2 (N·m)
- **`DIM-PNEU`** (DIM-PNEU): All terms = kg·m·s^-2 (N)
- **`DIM-IMPULSE`** (DIM-IMPULSE): Both sides = kg·m·s^-1 (N·s)
- **`LAW-KTKE`** (LAW-KTKE): K_t = K_e = 4.3536 mN·m/A (Δ 0.000%)
- **`LAW-VWORK`** (LAW-VWORK): ∫τ dθ = 3.023 J vs ½(F₀+F₁)L = 3.024 J (0.043%)
- **`LAW-ELEC-E`** (LAW-ELEC-E): E_in = 5.686 J | Residual 0.019%
- **`LAW-BB-MOM`** (LAW-BB-MOM): ∫F dt = 22.39 vs m·v = 22.40 mN·s (0.027%)
- **`LAW-PNEU-E`** (LAW-PNEU-E): W_sp = 3.024 J | W_gas = 1.308 J | η_bal = 33.2% | Δ 0.000%
- **`SANITY-STALL`** (SANITY-STALL): Cycles cleanly at 12.5 RPS
- **`SANITY-BOUNDS`** (SANITY-BOUNDS): E_bb 1.00 J < E_sp 3.02 J | R_tot 149.0 mΩ
- **`SANITY-CRATE`** (SANITY-CRATE): Avg 9.2 A vs Pack 35 A (25C)
- **`NUM-RK4`** (NUM-RK4): Δt vs Δt/2 max drift = 0.0153% (< 0.5%)

## 6. Displayed Simulation Outputs & Epistemic Provenance
| Output Key | Label | Unit | Epistemic Status |
| :--- | :--- | :--- | :--- |
| `fpsActual` | fpsActual | `fps` | DERIVED |
| `fps020` | fps020 | `fps` | DERIVED |
| `muzzleEnergyJ` | muzzleEnergyJ | `fps` | DERIVED |
| `rofRps` | rofRps | `fps` | DERIVED |
| `lockTimeMs` | lockTimeMs | `fps` | DERIVED |
| `pmeMarginMs` | pmeMarginMs | `fps` | DERIVED |
| `peakCurrentA` | peakCurrentA | `fps` | DERIVED |
| `steadyCurrentA` | steadyCurrentA | `fps` | DERIVED |
| `armatureTempRise100ShotsC` | armatureTempRise100ShotsC | `fps` | DERIVED |
| `shotsPerPack` | shotsPerPack | `fps` | DERIVED |
| `volRatio` | volRatio | `1` | DERIVED |
| `ePistonImpactJ` | ePistonImpactJ | `J` | DERIVED |

## 7. Automated Invariants & Built-In Validation Tests
- **`TEST-01`**: All 6 Presets Conservation < 0.5%
- **`TEST-02`**: Faraday K_t ≡ K_e & Virtual Work
- **`TEST-03`**: PME Crash Epistemic Invalidation
- **`TEST-04`**: Heuristic Shell CI Refusal
- **`TEST-05`**: Uncached Deterministic Hash Repeatability
- **`TEST-06`**: Metamorphic Pre-Cock & Gear Ratio
- **`TEST-07`**: Corrupted CSV & JSON Resilience
- **`TEST-08`**: DAG Reachability & Elasticity Closure
- **`TEST-09`**: Locked-Rotor Motor Stall Detection
- **`TEST-10`**: Non-Tautological Piston Work-Energy & Trace Continuity
- **`TEST-11`**: Discovery Epistemic Separation & Causality
- **`TEST-12`**: Proven Mathematical Redundancy & Auto-Bisection
- **`TEST-13`**: Bit-Exact Stage-Decoupled Optimization Proof
- **`TEST-14`**: MathKernel Canonical Equivalence & IEEE-754 Stability
- **`TEST-15`**: Dimensional Algebra, 14-Equation SI Proof & CSV Unit Boundary
- **`TEST-16`**: Robustness Boundary: Physical vs Numerical Instability Separation
- **`TEST-17`**: Connected Engineering Knowledge Graph: Live Provenance & Zero-Gap Coverage
- **`TEST-18`**: Self-Documentation Sync & Zero-Fabrication Gate
- **`TEST-19`**: Experiment Provenance, Replay & 4-Way Divergence Attribution
- **`TEST-20`**: Multi-Objective Robust Optimizer: Pareto Dominance & Reproducible Replay
- **`TEST-21`**: 10-Year LabKernel: Plugin Models, Custom Parts, Migrations & Event Bus
- **`TEST-22`**: Review Board Remediations: Cache Integrity, Custom-Part Repro, Strict Opt & Event Diagnostics
- **`TEST-23`**: UI Callout Camera Sync & Complete 8-Slot BOM Spec Coverage

## 8. Known 1D Model Limitations
- **`lim:3D_NOZZLE_LOSS`**: 3D Nozzle Vena-Contracta & Seal Alignment (±3–6% FPS)
- **`lim:HOPUP_MAGNUS`**: Hop-Up Magnus Spin Rotational KE Extraction (3–8%)
- **`lim:LIPO_PEUKERT`**: LiPo Cold-Temperature Peukert Voltage Sag (8–15% ROF)
- **`lim:GEAR_SHIMMING`**: Manual Gear-Shimming & Pinion-Bevel Mesh Variance (10–25% draw)
- **`lim:STP_AIR_DENSITY`**: Ambient Temperature & Altitude Air Density Variance (2–4%)

## 9. Live Subsystem Dependency Diagram
```mermaid
graph LR
  C_shell["shell"] --> SOLVER["RK4 Coupled Solver"]
  C_spring["spring"] --> SOLVER["RK4 Coupled Solver"]
  C_piston["piston"] --> SOLVER["RK4 Coupled Solver"]
  C_cylinder["cylinder"] --> SOLVER["RK4 Coupled Solver"]
  C_motor["motor"] --> SOLVER["RK4 Coupled Solver"]
  C_gears["gears"] --> SOLVER["RK4 Coupled Solver"]
  C_etu["etu"] --> SOLVER["RK4 Coupled Solver"]
  C_battery["battery"] --> SOLVER["RK4 Coupled Solver"]
  SOLVER --> OUT_ROF["Cyclic ROF / Lock Time"]
  SOLVER --> OUT_VEL["Muzzle Velocity / Energy"]
  SOLVER --> OUT_PME["PME Clearance"]
  SOLVER --> OUT_CUR["Peak / Avg Current"]
  OUT_ROF --> KG["KnowledgeGraph (125 nodes)"]
  OUT_VEL --> KG
  OUT_PME --> KG
  OUT_CUR --> KG
```

## 10. Reproducible Benchmark Examples (Live Executed)
| Preset | ROF (RPS) | Velocity (FPS) | Energy (J) | PME Clearance (ms) | State Hash |
| :--- | ---: | ---: | ---: | ---: | :--- |
| `v2_stock_m4` | 12.5 | 294 | 1.00 | +28.8 | `6A99A64455740A16` |
| `v2_dsg_brushless` | 61.6 | 317 | 1.17 | +1.7 | `2DE04EEBF1A954A2` |
| `v2_pme_hazard` | 43.3 | 308 | 1.23 | -1.8 | `6FDA5896E3C694A8` |
