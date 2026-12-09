## Summary

<!-- Briefly describe what this pull request changes and why. -->

## Engineering Category
- [ ] Physics model / equation update
- [ ] Numerical stability / `MathKernel` / `Dim`
- [ ] UI / 3D CAD / accessibility / security
- [ ] Optimizer / reproducibility / `LabKernel` extension
- [ ] Documentation / tests / CI

## Verification Checklist
- [ ] `node gearboxlab_verify.js` passes (unified gate: all 8 suites, offline boot, syntax, links, and doc-vs-code symbol checks)
- [ ] `node gearboxlab_selfdoc.js --check` passes (`IN_SYNC`, `23/23`+ self-tests)
- [ ] `node gearboxlab_math_equiv.js` passes (`0` duplicate formulas outside `MathKernel`)
- [ ] `node gearboxlab_dim_audit.js` passes (`84/84`+ SI proofs)
- [ ] `node gearboxlab_robustness_lab.js` passes (`0` numerical failures)
- [ ] `node gearboxlab_knowledge_graph.js` passes (`HEALTHY`, `0` undocumented/disconnected)
- [ ] `node gearboxlab_repro.js` passes (`6/6`)
- [ ] `node gearboxlab_opt_engine.js` passes (`14/14`+ replay exact)
- [ ] `node gearboxlab_fuzzer.js --seed 20261223` passes (`0` failures)
- [ ] Offline boot verified without `THREE.js`

## Preset `stateHash` Impact
- [ ] All 6 baseline preset `stateHash` values are unchanged
- [ ] Preset `stateHash` values changed intentionally (physical justification & empirical evidence provided below)

## Evidence / Before & After Measurements

<!-- Paste relevant test output, RMSE comparisons, or benchmark deltas. -->
