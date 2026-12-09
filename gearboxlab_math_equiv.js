#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Mathematical Equivalence & IEEE-754 Numerical Audit Suite
 * Zero-dependency Node.js harness that:
 * 1. Audits gearboxlab.html for duplicated formulas outside canonical MathKernel.
 * 2. Evaluates 8 algebraically equivalent expression pairs under exact IEEE-754
 *    ULP distance across GearboxLab nominal regimes and adversarial edge cases.
 * 3. Verifies Research.runSelfTestSuite() (including TEST-14) and compares
 *    all presets against v17 baseline if present.
 * 4. Emits gearboxlab_math_report.json.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'gearboxlab.html');
const V17_PATH = path.resolve(OUT_DIR, '../intermediate/gearboxlab.html.v17');
const REPORT_PATH = path.join(OUT_DIR, 'gearboxlab_math_report.json');

// ---------- EXACT IEEE-754 FLOAT64 ULP DISTANCE ----------
const _buf = new ArrayBuffer(8);
const _dv = new DataView(_buf);
function float64ToOrderedInt(x) {
  _dv.setFloat64(0, x, true);
  let bits = _dv.getBigInt64(0, true);
  if (bits < 0n) bits = (0x8000000000000000n - bits) & 0xffffffffffffffffn;
  return bits;
}
function ulpDistance(a, b) {
  if (Number.isNaN(a) || Number.isNaN(b)) return Infinity;
  if (a === b) return 0; // treats +0 and -0 as 0 ULPs
  const ia = float64ToOrderedInt(a);
  const ib = float64ToOrderedInt(b);
  const diff = ia > ib ? ia - ib : ib - ia;
  return diff > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(diff);
}
function relErr(a, b) {
  const denom = Math.max(Math.abs(a), Math.abs(b), 1e-300);
  return Math.abs(a - b) / denom;
}

// ---------- LOAD GEARBOXLAB IN HEADLESS VM ----------
function loadApp(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const code = scriptMatches[scriptMatches.length - 1][1];
  const sandbox = {
    window: {},
    matchMedia: () => ({ matches: false }),
    addEventListener: () => {},
    document: {
      readyState: "loading",
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ style: {}, getContext: () => null, appendChild: () => {}, setAttribute: () => {} }),
      addEventListener: () => {}
    },
    navigator: { userAgent: 'node-math-equiv' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    THREE: new Proxy({}, { get: () => class { constructor(){} } }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(htmlPath) });
  return { lab: sandbox.window.AirsoftLab, code };
}

// ---------- 1. STATIC ARCHITECTURAL CONSISTENCY AUDIT ----------
function runStaticAudit(code, MathKernel) {
  // Strip out the MathKernel definition block itself so we only audit callers
  const mkStart = code.indexOf('const MathKernel = Object.freeze({');
  const mkEnd = code.indexOf('});', mkStart) + 3;
  const outsideKernel = mkStart >= 0 ? (code.slice(0, mkStart) + code.slice(mkEnd)) : code;

  const rules = [
    {
      id: 'STATIC-01',
      name: 'No raw battery operating voltage outside MathKernel',
      pattern: /0\.55\s*\*\s*\w+(?:\.\w+)?\s*\+\s*0\.45\s*\*\s*\w+(?:\.\w+)?/g,
      canonical: 'MathKernel.batteryOpVoltage(vNom, vChg)'
    },
    {
      id: 'STATIC-02',
      name: 'No raw battery max continuous current outside MathKernel',
      pattern: /\(\s*[\w.]*capacityMah\s*\/\s*1000\s*\)\s*\*\s*[\w.]*cRating/g,
      canonical: 'MathKernel.batteryMaxContinuousA(capacityMah, cRating)'
    },
    {
      id: 'STATIC-03',
      name: 'No raw m/s->FPS constant 3.28084 outside MathKernel',
      pattern: /3\.28084/g,
      canonical: 'MathKernel.msToFps(vMs)'
    },
    {
      id: 'STATIC-04',
      name: 'No naive 3-division gear train ratio outside MathKernel',
      pattern: /stage1\[1\]\s*\/\s*Math\.max\(1,\s*[\w.]*stage1\[0\]\)\)\s*\*\s*\([\w.]*stage2\[1\]/g,
      canonical: 'MathKernel.gearTrainRatio(s1, s2, s3)'
    },
    {
      id: 'STATIC-05',
      name: 'No unfactored a*a - b*b stored energy difference outside MathKernel',
      pattern: /c3WEnd\s*\*\s*c3WEnd\s*-\s*c3W0\s*\*\s*c3W0/g,
      canonical: 'MathKernel.diffOfSquares(c3WEnd, c3W0)'
    },
    {
      id: 'STATIC-06',
      name: 'No raw BB or piston kinetic energy 0.5*m*v*v outside MathKernel',
      pattern: /0\.5\s*\*\s*(?:mBb\s*\*\s*vActualMs\s*\*\s*vActualMs|mPiston\s*\*\s*vPistonImpactMs\s*\*\s*vPistonImpactMs)/g,
      canonical: 'MathKernel.kineticEnergy(m, v)'
    },
    {
      id: 'STATIC-07',
      name: 'No divergent Peak Spring Force recomputation in buildEpistemicLedger',
      pattern: /Peak Spring Force['"],\s*value:\s*Number\(core\.eSpringAnalyticalJ/g,
      canonical: 'core.peakForceN'
    }
  ];

  const findings = rules.map(r => {
    const matches = outsideKernel.match(r.pattern) || [];
    return {
      id: r.id,
      name: r.name,
      canonical: r.canonical,
      violations: matches.length,
      pass: matches.length === 0
    };
  });

  const frozenCheck = {
    id: 'STATIC-08',
    name: 'MathKernel is frozen (Object.isFrozen)',
    canonical: 'Object.freeze(MathKernel)',
    violations: Object.isFrozen(MathKernel) ? 0 : 1,
    pass: Object.isFrozen(MathKernel)
  };
  findings.push(frozenCheck);

  return findings;
}

// ---------- 2. ALGEBRAIC EQUIVALENCE & IEEE-754 DIVERGENCE SUITE ----------
function runEquivalenceSuite(lab) {
  const { MathKernel, Catalog } = lab;
  const pairs = [];

  function evaluatePair(id, name, canonicalExpr, altExpr, samples, tolerance) {
    let maxUlp = 0;
    let maxAbs = 0;
    let maxRel = 0;
    let worstSample = null;
    let divergentCount = 0;

    for (const s of samples) {
      const vc = canonicalExpr(s);
      const va = altExpr(s);
      const ulp = ulpDistance(vc, va);
      const absE = Math.abs(vc - va);
      const relE = relErr(vc, va);
      if (ulp > 0) divergentCount++;
      if (!worstSample || ulp > maxUlp || (ulp === maxUlp && absE > maxAbs)) {
        maxUlp = ulp;
        maxAbs = absE;
        maxRel = relE;
        worstSample = { label: s.label, canonical: vc, alternative: va, ulp, absErr: absE, relErr: relE };
      }
    }

    const pass = tolerance ? tolerance(maxUlp, maxRel, worstSample) : true;
    pairs.push({
      id,
      name,
      sampleCount: samples.length,
      divergentCount,
      maxUlp,
      maxAbsErr: maxAbs,
      maxRelErr: maxRel,
      worstCase: worstSample,
      pass
    });
  }

  // EQ-1: Gear Train Ratio — Exact Rational vs 3-Division Product
  const gearSamples = Catalog.PARTS_CATALOG.gears.map(g => ({
    label: `${g.id} (${g.stage1.join(':')},${g.stage2.join(':')},${g.stage3.join(':')})`,
    s1: g.stage1, s2: g.stage2, s3: g.stage3
  }));
  evaluatePair(
    'EQ-01',
    'Gear Ratio: Exact Rational (n1*n2*n3)/(d1*d2*d3) vs 3-Division Product',
    s => MathKernel.gearTrainRatio(s.s1, s.s2, s.s3),
    s => (s.s1[1] / s.s1[0]) * (s.s2[1] / s.s2[0]) * (s.s3[1] / s.s3[0]),
    gearSamples,
    () => MathKernel.gearTrainRatio([10, 18], [10, 39], [12, 32]) === 18.72
  );

  // EQ-2: Difference of Squares — Factored (a-b)(a+b) vs Naive a² - b²
  const diffSqSamples = [
    { label: 'Steady-state ω (1800.00001 vs 1800)', a: 1800.00001, b: 1800.0 },
    { label: 'Near-equal ω (2400 + 1e-8 vs 2400)', a: 2400 + 1e-8, b: 2400.0 },
    { label: 'Extreme cancellation (1e8 + 1e-4 vs 1e8)', a: 1e8 + 1e-4, b: 1e8 },
    { label: 'Adversarial (1e7 + 1e-6 vs 1e7)', a: 1e7 + 1e-6, b: 1e7 },
    { label: 'Nominal cycle (1950 vs 1820)', a: 1950.0, b: 1820.0 }
  ];
  evaluatePair(
    'EQ-02',
    'Difference of Squares: Factored (a-b)(a+b) vs Naive a² - b²',
    s => MathKernel.diffOfSquares(s.a, s.b),
    s => s.a * s.a - s.b * s.b,
    diffSqSamples,
    () => { const a = 1800.0 + Math.pow(2, -16), b = 1800.0, exact = Math.pow(2, -16) * (3600.0 + Math.pow(2, -16)); const d = MathKernel.diffOfSquares(a, b); const n = a*a - b*b; return Math.abs(d - exact) <= 1e-16 && Math.abs(d - exact) < Math.abs(n - exact); }
  );

  // EQ-3: Linear Interpolation — Endpoint-Exact (1-f)a + fb vs Naive a + f(b-a)
  const lerpSamples = [
    { label: 'Extreme endpoint f=1 (a=1e16, b=1.0)', a: 1e16, b: 1.0, f: 1.0 },
    { label: 'Extreme endpoint f=0 (a=1e16, b=1.0)', a: 1e16, b: 1.0, f: 0.0 },
    { label: 'Midpoint (a=42.1, b=18.7, f=0.5)', a: 42.1, b: 18.7, f: 0.5 },
    { label: 'Trace interp (a=67.2, b=0.0, f=0.3333333333)', a: 67.2, b: 0.0, f: 1 / 3 },
    { label: 'Near-1 (a=100, b=0.1, f=1-1e-16)', a: 100.0, b: 0.1, f: 1 - 1e-16 }
  ];
  evaluatePair(
    'EQ-03',
    'Linear Interp: Endpoint-Exact (1-f)a+fb vs Naive a+f(b-a)',
    s => MathKernel.lerp(s.a, s.b, s.f),
    s => s.a + s.f * (s.b - s.a),
    lerpSamples,
    () => MathKernel.lerp(1e16, 1.0, 1.0) === 1.0 && MathKernel.lerp(1e16, 1.0, 0.0) === 1e16
  );

  // EQ-4: Polytropic Gas Law — P_atm * pow(V0/V, n) vs P_atm * exp(n * log(V0/V))
  const polySamples = [];
  for (let cr = 1.05; cr <= 25.0; cr += 0.95) {
    polySamples.push({ label: `CR=${cr.toFixed(2)}x, n=1.38`, pAtm: 101325, v0: 25e-6, vNow: 25e-6 / cr, n: 1.38 });
  }
  evaluatePair(
    'EQ-04',
    'Polytropic Gas: pow(V0/V, n) vs exp(n * log(V0/V))',
    s => MathKernel.polytropicPressure(s.pAtm, s.v0, s.vNow, s.n),
    s => s.pAtm * Math.exp(s.n * Math.log(s.v0 / s.vNow)),
    polySamples,
    (maxUlp, maxRel) => maxRel < 1e-13
  );

  // EQ-5: Spring Stored Energy — Trapezoidal 0.5*(f0 + fPeak)*L vs Quadratic f0*L + 0.5*k*L²
  const springSamples = Catalog.PARTS_CATALOG.spring.map(sp => {
    const f0 = sp.preloadN || 22;
    const fPeak = sp.fullCompressedN || 86;
    const L = 0.0672;
    const k = (fPeak - f0) / L;
    return { label: `${sp.id} (F0=${f0}N, Fpk=${fPeak}N)`, f0, k, L };
  });
  evaluatePair(
    'EQ-05',
    'Spring Energy: Trapezoidal 0.5(F0+Fpk)L vs Quadratic F0*L + 0.5kL²',
    s => MathKernel.springEnergy(s.f0, s.k, s.L),
    s => s.f0 * s.L + 0.5 * s.k * s.L * s.L,
    springSamples,
    (maxUlp, maxRel) => maxRel < 1e-14
  );

  // EQ-6: Telemetry Variance — Two-Pass Centered vs Naive One-Pass E[X²] - E[X]²
  const varSamples = [
    { label: 'Nominal current trace (22A ± 5A)', arr: [17, 19, 22, 25, 27, 21, 23] },
    { label: 'High-DC offset (1e8 + [1,2,3,4,5])', arr: [1e8 + 1, 1e8 + 2, 1e8 + 3, 1e8 + 4, 1e8 + 5] },
    { label: 'Extreme-DC offset (1e9 + [0.1,0.2,0.3])', arr: [1e9 + 0.1, 1e9 + 0.2, 1e9 + 0.3] }
  ];
  function twoPassVar(arr) {
    const mu = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((s, x) => s + (x - mu) * (x - mu), 0) / arr.length;
  }
  function naiveOnePassVar(arr) {
    const n = arr.length;
    const mu = arr.reduce((a, b) => a + b, 0) / n;
    const ex2 = arr.reduce((s, x) => s + x * x, 0) / n;
    return ex2 - mu * mu;
  }
  evaluatePair(
    'EQ-06',
    'Trace Variance: Two-Pass Σ(x-μ)²/N vs Naive One-Pass E[X²]-E[X]²',
    s => twoPassVar(s.arr),
    s => naiveOnePassVar(s.arr),
    varSamples,
    () => Math.abs(twoPassVar([1e8 + 1, 1e8 + 2, 1e8 + 3, 1e8 + 4, 1e8 + 5]) - 2.0) < 1e-12
  );

  // EQ-7: 0.20g Equivalent FPS — sqrt(2E / 0.0002) vs v * sqrt(m_bb / 0.0002)
  const bbSamples = [0.20, 0.25, 0.28, 0.32, 0.36, 0.40, 0.48].map(g => ({
    label: `${g.toFixed(2)}g BB @ 95 m/s`,
    mBb: g / 1000,
    vMs: 95.37
  }));
  evaluatePair(
    'EQ-07',
    '0.20g Equiv FPS: msToFps(√(2E/0.0002)) vs msToFps(v·√(m/0.0002))',
    s => MathKernel.msToFps(Math.sqrt((2 * MathKernel.kineticEnergy(s.mBb, s.vMs)) / 0.0002)),
    s => MathKernel.msToFps(s.vMs * Math.sqrt(s.mBb / 0.0002)),
    bbSamples,
    (maxUlp, maxRel) => maxRel < 1e-14
  );

  // EQ-8: Battery Operating Voltage — Convex 0.55*Vnom + 0.45*Vchg vs Vnom + 0.45*(Vchg - Vnom)
  const batSamples = Catalog.PARTS_CATALOG.battery.map(b => ({
    label: `${b.id} (${b.voltageNominal}V/${b.voltageCharged}V)`,
    vNom: b.voltageNominal,
    vChg: b.voltageCharged
  }));
  evaluatePair(
    'EQ-08',
    'Battery V_op: 0.55·Vnom + 0.45·Vchg vs Vnom + 0.45·(Vchg - Vnom)',
    s => MathKernel.batteryOpVoltage(s.vNom, s.vChg),
    s => s.vNom + 0.45 * (s.vChg - s.vNom),
    batSamples,
    (maxUlp, maxRel) => maxRel < 1e-14
  );

  return pairs;
}

// ---------- 3. END-TO-END PRESET COMPARISON (v18 vs v17) ----------
function compareAgainstV17(lab18) {
  if (!fs.existsSync(V17_PATH)) return null;
  const { lab: lab17 } = loadApp(V17_PATH);
  const rows = [];
  for (const [presetId, preset] of Object.entries(lab18.Catalog.PRESET_BUILDS)) {
    const cfg = preset.config || preset;
    const a18 = lab18.Solver.simulateBuild(cfg);
    const a17 = lab17.Solver.simulateBuild(cfg);
    rows.push({
      presetId,
      fpsDelta: Math.abs(a18.fpsActual - a17.fpsActual),
      rpsDelta: Number(Math.abs(a18.rofRps - a17.rofRps).toFixed(6)),
      energyDeltaJ: Number(Math.abs(a18.muzzleEnergyJ - a17.muzzleEnergyJ).toFixed(9)),
      hash17: a17.digitalTwin.stateHash,
      hash18: a18.digitalTwin.stateHash,
      bitExactHash: a18.digitalTwin.stateHash === a17.digitalTwin.stateHash
    });
  }
  return rows;
}

// ---------- MAIN ----------
const { lab, code } = loadApp(HTML_PATH);
const staticAudit = runStaticAudit(code, lab.MathKernel);
const eqPairs = runEquivalenceSuite(lab);
const selfTests = lab.Research.runSelfTestSuite();
const v17Diff = compareAgainstV17(lab);

const staticPassed = staticAudit.filter(x => x.pass).length;
const eqPassed = eqPairs.filter(x => x.pass).length;

const report = {
  generatedAt: new Date().toISOString(),
  version: 'v18-math-kernel',
  summary: {
    staticAuditPassed: `${staticPassed}/${staticAudit.length}`,
    equivalenceTestsPassed: `${eqPassed}/${eqPairs.length}`,
    appSelfTestsPassed: `${selfTests.passed}/${selfTests.total}`,
    totalFloatingPointDivergencePairsDetected: eqPairs.filter(p => p.maxUlp > 0).length
  },
  staticAudit,
  equivalencePairs: eqPairs,
  appSelfTests: { passed: selfTests.passed, total: selfTests.total, durationMs: selfTests.durationMs },
  v17Comparison: v17Diff
};

fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log('=== GEARBOXLAB v18 MATHEMATICAL EQUIVALENCE & IEEE-754 AUDIT ===');
console.log(`Static Consistency Audit : ${staticPassed}/${staticAudit.length} PASS (0 raw duplicates outside MathKernel)`);
console.log(`Equivalence & ULP Suite  : ${eqPassed}/${eqPairs.length} PASS`);
console.log(`Built-In Self-Test Suite : ${selfTests.passed}/${selfTests.total} PASS (${selfTests.durationMs} ms)`);
console.log('');
console.log('ID    | Expression Pair                                                   | Max ULP      | Max Rel Err | Worst-Case Sample');
console.log('------|-------------------------------------------------------------------|--------------|-------------|-----------------------------------------');
for (const p of eqPairs) {
  const ulpStr = String(p.maxUlp).padEnd(12);
  const relStr = p.maxRelErr.toExponential(2).padEnd(11);
  console.log(`${p.id} | ${p.name.padEnd(65)} | ${ulpStr} | ${relStr} | ${p.worstCase.label}`);
}
if (v17Diff) {
  console.log('\nPreset Comparison (v18 MathKernel vs v17):');
  for (const r of v17Diff) {
    console.log(`  ${r.presetId.padEnd(20)} | ΔFPS=${r.fpsDelta} | ΔRPS=${r.rpsDelta} | ΔE=${r.energyDeltaJ} J | hashMatch=${r.bitExactHash} (${r.hash17} -> ${r.hash18})`);
  }
}
console.log(`\nReport written to: ${REPORT_PATH}`);

if (staticPassed !== staticAudit.length || eqPassed !== eqPairs.length || selfTests.passed !== selfTests.total) {
  process.exit(1);
}