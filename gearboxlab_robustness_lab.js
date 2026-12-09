#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Systematic Robustness Laboratory
 * Zero-dependency Node.js harness that explores adversarial-but-valid operating
 * boundaries, separates numerical instability from physical instability,
 * maps operating regions, and auto-minimizes + persists any failing regressions.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'gearboxlab.html');
const REPORT_PATH = path.join(OUT_DIR, 'gearboxlab_robustness_report.json');
const REGR_PATH = path.join(OUT_DIR, 'gearboxlab_robustness_regressions.json');

function loadApp(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const code = scriptMatches[scriptMatches.length - 1][1];
  const sandbox = {
    window: {},
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
    document: {
      readyState: 'loading',
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, getContext: () => null, appendChild: () => {}, setAttribute: () => {} }),
      addEventListener: () => {}
    },
    navigator: { userAgent: 'node-robustness-lab' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    THREE: new Proxy({}, { get: () => class { constructor() {} } }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  // Also expose solveCorePhysics for direct dt-refinement numerical convergence probes
  const hookedCode = code.replace(
    'window.AirsoftLab = {',
    'window.__solveCorePhysics = solveCorePhysics;\n  window.AirsoftLab = {'
  );
  vm.runInContext(hookedCode, sandbox, { filename: path.basename(htmlPath) });
  return { lab: sandbox.window.AirsoftLab, solveCorePhysics: sandbox.window.__solveCorePhysics };
}

const { lab, solveCorePhysics } = loadApp(HTML_PATH);
const { Catalog, Solver, Compatibility } = lab;

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- OPERATING REGION CLASSIFIER (STRICT PHYSICAL VS NUMERICAL SEPARATION) ----------
function evaluateAndClassify(parts, compatOk = true) {
  if (!compatOk) {
    return { region: 'INVALID_DOMAIN', reason: 'Incompatible architecture/slot selection', numDriftPct: 0 };
  }
  const cNom = solveCorePhysics(parts, { _skipTrace: true }, 0.00005, 0.00001);
  const cFine = solveCorePhysics(parts, { _skipTrace: true }, 0.000025, 0.000005);

  const finiteOk = [cNom.rofRps, cNom.vActualMs, cNom.muzzleEnergyJ, cNom.peakCurrentA, cNom.pmeMarginMs, cNom.eBatCycleJ]
    .every(v => Number.isFinite(v));
  if (!finiteOk) {
    return { region: 'NUMERICALLY_UNSTABLE', reason: 'Non-finite (NaN/Infinity) solver output', numDriftPct: Infinity, cNom, cFine };
  }

  const rofDriftPct = cFine.motorStalled && cNom.motorStalled
    ? 0
    : (Math.abs(cNom.rofRps - cFine.rofRps) / Math.max(0.5, cFine.rofRps)) * 100;
  const velDriftPct = (Math.abs(cNom.vActualMs - cFine.vActualMs) / Math.max(1.0, cFine.vActualMs)) * 100;
  const maxDriftPct = Math.max(rofDriftPct, velDriftPct);
  const elecRes = Math.abs(cNom.elecEnergyResidualPct);
  const vworkRes = Math.abs(cNom.virtualWorkResidualPct);

  // Numerical instability check FIRST (solver discretization or conservation failure)
  if (maxDriftPct > 1.5 || elecRes > 2.5 || vworkRes > 2.0 || (cNom.motorStalled !== cFine.motorStalled && Math.abs(cNom.rofRps - cFine.rofRps) > 0.5)) {
    return {
      region: 'NUMERICALLY_UNSTABLE',
      reason: `dt-refinement drift=${maxDriftPct.toFixed(2)}%, elecRes=${elecRes.toFixed(2)}%, vworkRes=${vworkRes.toFixed(2)}%`,
      numDriftPct: Number(maxDriftPct.toFixed(4)),
      elecResPct: Number(elecRes.toFixed(4)),
      vworkResPct: Number(vworkRes.toFixed(4)),
      cNom, cFine
    };
  }

  // Physical instability check (numerically converged solver predicting real mechanical/electrical failure)
  const physModes = [];
  if (cNom.motorStalled) physModes.push('PHYS_LOCKED_ROTOR_STALL');
  if (!cNom.motorStalled && cNom.pmeMarginMs < 0) physModes.push('PHYS_PME_CRASH');
  const maxBatA = lab.MathKernel.batteryMaxContinuousA(parts.battery.capacityMah, parts.battery.cRating);
  if (cNom.steadyCurrentA > maxBatA * 1.15) physModes.push('PHYS_OVERCURRENT_STRESS');

  if (physModes.length > 0) {
    return {
      region: 'PHYSICALLY_UNSTABLE',
      reason: physModes.join(' + '),
      physModes,
      numDriftPct: Number(maxDriftPct.toFixed(4)),
      elecResPct: Number(elecRes.toFixed(4)),
      cNom, cFine
    };
  }

  // Epistemic / Insufficiently Understood 1D model boundary (extreme volume ratio or extreme Joule-creep / margin cliff)
  if (cNom.volRatio < 1.15 || cNom.volRatio > 3.8 || cNom.pmeMarginMs < 1.5) {
    const why = cNom.pmeMarginMs < 1.5
      ? `Near-PME cliff (margin ${cNom.pmeMarginMs.toFixed(2)} ms)`
      : `1D pneumatic boundary (volRatio=${cNom.volRatio.toFixed(2)})`;
    return {
      region: 'INSUFFICIENTLY_UNDERSTOOD',
      reason: why,
      numDriftPct: Number(maxDriftPct.toFixed(4)),
      cNom, cFine
    };
  }

  return {
    region: 'STABLE_NOMINAL',
    reason: `Converged (dt drift ${maxDriftPct.toFixed(3)}%, PME margin +${cNom.pmeMarginMs.toFixed(1)} ms)`,
    numDriftPct: Number(maxDriftPct.toFixed(4)),
    cNom, cFine
  };
}

function cloneParts(parts) {
  return JSON.parse(JSON.stringify(parts));
}

// ---------- AUTOMATIC DELTA-DEBUGGING MINIMIZER FOR NUMERICAL FAILURES ----------
function minimizeNumericalFailure(baseParts, failSpec) {
  const minimized = Object.assign({}, failSpec);
  const keys = Object.keys(minimized);
  for (const k of keys) {
    // Binary search scalar perturbation toward 1.0 (or default)
    let lo = 1.0, hi = minimized[k];
    if (typeof hi !== 'number' || hi === 1.0) continue;
    for (let it = 0; it < 10; it++) {
      const mid = 0.5 * (lo + hi);
      const cand = Object.assign({}, minimized, { [k]: mid });
      const p = applyPerturbation(baseParts, cand);
      const ev = evaluateAndClassify(p, true);
      if (ev.region === 'NUMERICALLY_UNSTABLE') hi = mid; else lo = mid;
    }
    minimized[k] = Number(hi.toFixed(4));
  }
  return minimized;
}

function applyPerturbation(baseParts, spec) {
  const p = cloneParts(baseParts);
  if (spec.springScale) {
    p.spring.preloadN *= spec.springScale;
    p.spring.fullCompressedN *= spec.springScale;
  }
  if (spec.rBatScale) p.battery.internalResistanceMohm *= spec.rBatScale;
  if (spec.pistonMassG) p.piston.massG = spec.pistonMassG;
  if (spec.bbMassG) p.cylinder.bbMassG = spec.bbMassG;
  if (spec.barrelLengthMm) p.cylinder.barrelLengthMm = spec.barrelLengthMm;
  if (spec.portRatio) p.cylinder.portRatio = spec.portRatio;
  if (spec.shortStrokeTeeth != null) p.gears.shortStrokeTeeth = spec.shortStrokeTeeth;
  return p;
}

// ---------- RUN ALL 7 ROBUSTNESS INVESTIGATIONS ----------
const baseParts = Solver.resolveBuildParts(Catalog.PRESET_BUILDS.v2_stock_m4);
const discoveredFailures = [];

// INV-1: Numerical Instability vs Physical Instability across 18 adversarial valid builds
const inv1Cases = [];
const presets = Object.entries(Catalog.PRESET_BUILDS);
for (const [pid, cfg] of presets) {
  const p = Solver.resolveBuildParts(cfg);
  const ev = evaluateAndClassify(p, true);
  inv1Cases.push({ id: pid, region: ev.region, numDriftPct: ev.numDriftPct, reason: ev.reason });
  if (ev.region === 'NUMERICALLY_UNSTABLE') discoveredFailures.push({ source: 'INV-1', id: pid, reason: ev.reason });
}
const advConfigs = [
  { id: 'ADV-STALL-EXTREME', spec: { springScale: 2.2, rBatScale: 3.0 } },
  { id: 'ADV-ULTRA-LIGHT-PISTON', spec: { pistonMassG: 9, bbMassG: 0.45 } },
  { id: 'ADV-HEAVY-PISTON-SHORT-BARREL', spec: { pistonMassG: 42, barrelLengthMm: 110, bbMassG: 0.20 } },
  { id: 'ADV-LONG-BARREL-LOW-PORT', spec: { barrelLengthMm: 600, portRatio: 0.50, bbMassG: 0.40 } },
  { id: 'ADV-MAX-SHORT-STROKE', spec: { shortStrokeTeeth: 4, springScale: 1.5, bbMassG: 0.20 } },
  { id: 'ADV-NEAR-STALL-SLOW', spec: { springScale: 1.65, rBatScale: 2.2 } }
];
for (const ac of advConfigs) {
  const p = applyPerturbation(baseParts, ac.spec);
  const ev = evaluateAndClassify(p, true);
  inv1Cases.push({ id: ac.id, region: ev.region, numDriftPct: ev.numDriftPct, reason: ev.reason });
  if (ev.region === 'NUMERICALLY_UNSTABLE') {
    discoveredFailures.push({ source: 'INV-1', id: ac.id, reason: ev.reason, minimized: minimizeNumericalFailure(baseParts, ac.spec) });
  }
}

// INV-2: Sensitivity to Initial Conditions (Local Lipschitz Amplification)
const inv2Results = [];
for (const eps of [1e-6, 1e-4, 1e-2]) {
  const c0 = solveCorePhysics(baseParts, { _skipTrace: true }, 0.00005, 0.00001);
  const cp = solveCorePhysics(baseParts, { kScale: 1 + eps, _skipTrace: true }, 0.00005, 0.00001);
  const lipRof = Math.abs((cp.rofRps - c0.rofRps) / Math.max(1e-6, c0.rofRps)) / eps;
  const lipVel = Math.abs((cp.vActualMs - c0.vActualMs) / Math.max(1e-6, c0.vActualMs)) / eps;
  inv2Results.push({ eps, lipschitzRof: Number(lipRof.toFixed(3)), lipschitzVel: Number(lipVel.toFixed(3)), bounded: lipRof < 10 && lipVel < 10 });
}

// INV-3: Discontinuous Outputs & Cliff Detection (1D High-Res Sweeps)
function detectDiscontinuity(paramName, values, evalFn) {
  let maxJump = 0, jumpAt = null, prevY = null, prevX = null;
  for (const x of values) {
    const y = evalFn(x);
    if (prevY !== null) {
      const jump = Math.abs(y - prevY);
      if (jump > maxJump) { maxJump = jump; jumpAt = [prevX, x, Number(prevY.toFixed(3)), Number(y.toFixed(3))]; }
    }
    prevY = y; prevX = x;
  }
  return { paramName, maxJump: Number(maxJump.toFixed(3)), transition: jumpAt };
}
const kSweep = Array.from({ length: 37 }, (_, i) => Number((0.4 + i * 0.05).toFixed(2)));
const stallCliff = detectDiscontinuity('springScale -> rofRps', kSweep, s => solveCorePhysics(applyPerturbation(baseParts, { springScale: s }), { _skipTrace: true }, 0.00008, 0.000015).rofRps);
const portSweep = Array.from({ length: 12 }, (_, i) => Number((0.45 + i * 0.05).toFixed(2)));
const portKink = detectDiscontinuity('portRatio -> vActualMs', portSweep, pr => solveCorePhysics(applyPerturbation(baseParts, { portRatio: pr }), { _skipTrace: true }, 0.00008, 0.000015).vActualMs);

// INV-4: Constraint Interactions (Multi-Constraint Corner Sweep)
const inv4Corners = [];
for (const ss of [0, 3]) {
  for (const pr of [0.55, 1.0]) {
    for (const bb of [0.20, 0.40]) {
      const p = applyPerturbation(baseParts, { shortStrokeTeeth: ss, portRatio: pr, bbMassG: bb });
      const ev = evaluateAndClassify(p, true);
      inv4Corners.push({ shortStrokeTeeth: ss, portRatio: pr, bbMassG: bb, region: ev.region, volRatio: Number(ev.cNom.volRatio.toFixed(2)), muzzleEnergyJ: Number(ev.cNom.muzzleEnergyJ.toFixed(3)), numDriftPct: ev.numDriftPct });
    }
  }
}

// INV-5: Floating-Point Accumulation on Slow High-Step Cycles
const slowParts = applyPerturbation(baseParts, { springScale: 1.55, rBatScale: 2.0 });
const cSlow = solveCorePhysics(slowParts, { _skipTrace: true }, 0.00005, 0.00001);
const inv5Accum = {
  cycleTimeMs: Number(cSlow.cycleTimeMs.toFixed(2)),
  estimatedRk4Steps: Math.round((cSlow.cycleTimeMs * 3) / 0.05),
  elecEnergyResidualPct: Number(cSlow.elecEnergyResidualPct.toFixed(4)),
  virtualWorkResidualPct: Number(cSlow.virtualWorkResidualPct.toFixed(4)),
  bbMomentumResidualPct: Number(cSlow.bbMomentumResidualPct.toFixed(4)),
  bounded: Math.abs(cSlow.elecEnergyResidualPct) < 2.0 && Math.abs(cSlow.virtualWorkResidualPct) < 2.0
};

// INV-6: Unexpected Parameter Interactions (2x2 Factorial Cross-Term)
function factorialInteraction(label, p00, p10, p01, p11, metric) {
  const y00 = solveCorePhysics(p00, { _skipTrace: true }, 0.00008, 0.000015)[metric];
  const y10 = solveCorePhysics(p10, { _skipTrace: true }, 0.00008, 0.000015)[metric];
  const y01 = solveCorePhysics(p01, { _skipTrace: true }, 0.00008, 0.000015)[metric];
  const y11 = solveCorePhysics(p11, { _skipTrace: true }, 0.00008, 0.000015)[metric];
  const cross = (y11 - y10) - (y01 - y00);
  const crossPct = (cross / Math.max(1e-6, Math.abs(y00))) * 100;
  return { label, metric, y00: Number(y00.toFixed(3)), y11: Number(y11.toFixed(3)), crossEffect: Number(cross.toFixed(4)), crossPct: Number(crossPct.toFixed(2)) };
}
const inv6Interactions = [
  factorialInteraction(
    'pistonMassG (12g vs 36g) x bbMassG (0.20g vs 0.40g) [Joule Creep]',
    applyPerturbation(baseParts, { pistonMassG: 12, bbMassG: 0.20 }),
    applyPerturbation(baseParts, { pistonMassG: 36, bbMassG: 0.20 }),
    applyPerturbation(baseParts, { pistonMassG: 12, bbMassG: 0.40 }),
    applyPerturbation(baseParts, { pistonMassG: 36, bbMassG: 0.40 }),
    'muzzleEnergyJ'
  ),
  factorialInteraction(
    'springScale (0.8 vs 1.4) x rBatScale (0.5 vs 2.0) [Voltage-Sag ROF]',
    applyPerturbation(baseParts, { springScale: 0.8, rBatScale: 0.5 }),
    applyPerturbation(baseParts, { springScale: 1.4, rBatScale: 0.5 }),
    applyPerturbation(baseParts, { springScale: 0.8, rBatScale: 2.0 }),
    applyPerturbation(baseParts, { springScale: 1.4, rBatScale: 2.0 }),
    'rofRps'
  )
];

// INV-7: Degenerate Valid Configurations
const degSpecs = [
  { id: 'DEG-MIN-BARREL', spec: { barrelLengthMm: 100 } },
  { id: 'DEG-MAX-BARREL', spec: { barrelLengthMm: 650 } },
  { id: 'DEG-MIN-BB', spec: { bbMassG: 0.12 } },
  { id: 'DEG-MAX-BB', spec: { bbMassG: 0.50 } }
];
const inv7Degenerate = degSpecs.map(d => {
  const ev = evaluateAndClassify(applyPerturbation(baseParts, d.spec), true);
  return { id: d.id, region: ev.region, numDriftPct: ev.numDriftPct, reason: ev.reason };
});

// ---------- OPERATING DOMAIN MAP (160 RANDOMIZED + BOUNDARY CONFIGURATIONS) ----------
const rng = mulberry32(20261208);
const regionCounts = {
  STABLE_NOMINAL: 0,
  PHYSICALLY_UNSTABLE: 0,
  NUMERICALLY_UNSTABLE: 0,
  INVALID_DOMAIN: 0,
  INSUFFICIENTLY_UNDERSTOOD: 0
};
const physBreakdown = { PHYS_PME_CRASH: 0, PHYS_LOCKED_ROTOR_STALL: 0, PHYS_OVERCURRENT_STRESS: 0 };
const mapSamples = 160;
const slots = Catalog.PARTS_CATALOG;
for (let i = 0; i < mapSamples; i++) {
  const gbType = rng() < 0.5 ? 'V2' : 'V3';
  const pick = (arr) => arr[Math.floor(rng() * arr.length)].id;
  // Intentionally include ~10% invalid cross-architecture configs to populate INVALID_DOMAIN
  const forceInvalid = i % 16 === 0;
  const motorPool = forceInvalid ? slots.motor.filter(m => !m.compat.includes(gbType)) : slots.motor.filter(m => m.compat.includes(gbType));
  const etuPool = slots.etu.filter(e => e.compat.includes(gbType));
  const shellPool = slots.shell.filter(s => s.compat.includes(gbType));
  const cfg = {
    gbType,
    shell: pick(shellPool),
    motor: pick(motorPool.length ? motorPool : slots.motor),
    gears: pick(slots.gears),
    spring: pick(slots.spring),
    piston: pick(slots.piston),
    cylinder: pick(slots.cylinder),
    etu: pick(etuPool),
    battery: pick(slots.battery)
  };
  const fit = Compatibility.evaluateFitmentMatrix(cfg);
  const compatOk = !fit.some(f => f.severity === "ERROR" || f.status === "INCOMPATIBLE" || f.blocked);
  const parts = Solver.resolveBuildParts(cfg);
  const ev = evaluateAndClassify(parts, !forceInvalid && compatOk);
  regionCounts[ev.region]++;
  if (ev.physModes) ev.physModes.forEach(m => { physBreakdown[m] = (physBreakdown[m] || 0) + 1; });
  if (ev.region === 'NUMERICALLY_UNSTABLE') {
    discoveredFailures.push({ source: 'DOMAIN_MAP', sampleIndex: i, cfg, reason: ev.reason });
  }
}

// ---------- REGRESSION PERSISTENCE ----------
let existingRegr = [];
if (fs.existsSync(REGR_PATH)) {
  try { existingRegr = JSON.parse(fs.readFileSync(REGR_PATH, 'utf8')); } catch (_) { existingRegr = []; }
}
// Seed baseline boundary regressions if file is new (proving physical vs numerical separation)
if (existingRegr.length === 0) {
  existingRegr = [
    { id: 'ROB-REG-01', name: 'PME hazard is PHYSICALLY_UNSTABLE, NOT NUMERICALLY_UNSTABLE', preset: 'v2_pme_hazard', expectedRegion: 'PHYSICALLY_UNSTABLE', maxNumDriftPct: 1.0 },
    { id: 'ROB-REG-02', name: 'Extreme M170+high-Rbat stall is PHYSICALLY_UNSTABLE, NOT NUMERICALLY_UNSTABLE', preset: 'v2_stock_m4', spec: { springScale: 2.2, rBatScale: 3.0 }, expectedRegion: 'PHYSICALLY_UNSTABLE', maxNumDriftPct: 1.0 },
    { id: 'ROB-REG-03', name: 'Stock M4 V2 is STABLE_NOMINAL with <0.5% dt-refinement drift', preset: 'v2_stock_m4', expectedRegion: 'STABLE_NOMINAL', maxNumDriftPct: 0.5 },
    { id: 'ROB-REG-04', name: 'Slow near-stall cycle preserves conservation residuals <2%', preset: 'v2_stock_m4', spec: { springScale: 1.55, rBatScale: 2.0 }, expectedNotNumerical: true, maxNumDriftPct: 1.5 }
  ];
}
for (const df of discoveredFailures) {
  const key = `${df.source}:${df.id || df.sampleIndex}`;
  if (!existingRegr.some(r => r.id === key)) {
    existingRegr.push({ id: key, name: 'Auto-minimized numerical failure: ' + df.reason, discoveredAt: new Date().toISOString(), ...df });
  }
}
fs.writeFileSync(REGR_PATH, JSON.stringify(existingRegr, null, 2));

// Re-verify all persisted regressions
let regrPassed = 0;
const regrResults = existingRegr.map(r => {
  const bp = Solver.resolveBuildParts(Catalog.PRESET_BUILDS[r.preset || 'v2_stock_m4']);
  const p = r.spec ? applyPerturbation(bp, r.spec) : bp;
  const ev = evaluateAndClassify(p, true);
  const ok = r.expectedRegion
    ? (ev.region === r.expectedRegion && ev.numDriftPct <= (r.maxNumDriftPct || 1.5))
    : (ev.region !== 'NUMERICALLY_UNSTABLE' && ev.numDriftPct <= (r.maxNumDriftPct || 1.5));
  if (ok) regrPassed++;
  return { id: r.id, pass: ok, observedRegion: ev.region, numDriftPct: ev.numDriftPct };
});

const report = {
  generatedAt: new Date().toISOString(),
  version: 'v19-robustness-lab',
  operatingDomainMap: {
    totalSamples: mapSamples,
    regions: regionCounts,
    physicalInstabilityBreakdown: physBreakdown
  },
  investigations: {
    inv1_numericalVsPhysical: inv1Cases,
    inv2_initialConditionSensitivity: inv2Results,
    inv3_discontinuities: { stallCliff, portKink },
    inv4_constraintInteractions: inv4Corners,
    inv5_floatingPointAccumulation: inv5Accum,
    inv6_parameterInteractions: inv6Interactions,
    inv7_degenerateConfigs: inv7Degenerate
  },
  discoveredNumericalFailures: discoveredFailures,
  regressions: { passed: regrPassed, total: regrResults.length, results: regrResults }
};
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log('=== GEARBOXLAB v19 SYSTEMATIC ROBUSTNESS LABORATORY ===');
console.log(`Operating Domain Map (${mapSamples} configs):`);
for (const [reg, cnt] of Object.entries(regionCounts)) {
  console.log(`  ${reg.padEnd(28)}: ${String(cnt).padStart(3)} (${((cnt / mapSamples) * 100).toFixed(1)}%)`);
}
console.log(`Physical Instability Breakdown: PME=${physBreakdown.PHYS_PME_CRASH}, Stall=${physBreakdown.PHYS_LOCKED_ROTOR_STALL}, Overcurrent=${physBreakdown.PHYS_OVERCURRENT_STRESS}`);
console.log(`Numerical Failures Discovered : ${discoveredFailures.length}`);
console.log(`Persisted Regressions         : ${regrPassed}/${regrResults.length} PASS`);
console.log(`INV-2 Lipschitz Sensitivity   : ${inv2Results.map(r => `eps=${r.eps}: L_rof=${r.lipschitzRof}, L_v=${r.lipschitzVel}`).join(' | ')}`);
console.log(`INV-3 Stall Discontinuity     : ΔROF=${stallCliff.maxJump} RPS at springScale ${stallCliff.transition ? stallCliff.transition[0] + '->' + stallCliff.transition[1] : 'none'}`);
console.log(`INV-5 FP Accumulation (slow)  : ${inv5Accum.estimatedRk4Steps} steps | elecRes=${inv5Accum.elecEnergyResidualPct}% | vworkRes=${inv5Accum.virtualWorkResidualPct}%`);
console.log(`INV-6 Joule Creep Interaction : cross=${inv6Interactions[0].crossEffect} J (${inv6Interactions[0].crossPct}%)`);
console.log(`\nReport written to: ${REPORT_PATH}`);

if (discoveredFailures.length > 0 || regrPassed !== regrResults.length) process.exit(1);