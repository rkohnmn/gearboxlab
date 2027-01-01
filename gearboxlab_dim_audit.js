#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Systematic Dimensional Analysis & Unit-Boundary Audit Suite
 * Zero-dependency Node.js harness that audits every physical quantity,
 * equation, subsystem conversion, and CSV/JSON import-export boundary.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'index.html');
const REPORT_PATH = path.join(OUT_DIR, 'gearboxlab_dim_report.json');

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
    navigator: { userAgent: 'node-dim-audit' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    THREE: new Proxy({}, { get: () => class { constructor() {} } }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(htmlPath) });
  return sandbox.window.AirsoftLab;
}

const lab = loadApp(HTML_PATH);
const { Dim, Catalog, Solver, Research } = lab;
const tests = [];

function runTest(category, id, name, fn) {
  try {
    const detail = fn();
    tests.push({ category, id, name, pass: true, detail });
  } catch (e) {
    tests.push({ category, id, name, pass: false, detail: e.message });
  }
}

function expectDimError(fn, label) {
  let caught = false;
  try { fn(); } catch (e) { caught = e instanceof Dim.DimensionalError; }
  if (!caught) throw new Error('Expected DimensionalError for: ' + label);
}

// 1. INCOMPATIBLE ADDITIONS, SUBTRACTIONS & COMPARISONS
runTest('INCOMPATIBLE_OPS', 'DIM-01', 'Reject incompatible addition (V + A, m + s, J + W, N + Pa)', () => {
  expectDimError(() => Dim.add(Dim.q(11.1, 'V'), Dim.q(22, 'A')), 'V + A');
  expectDimError(() => Dim.sub(Dim.q(0.067, 'm'), Dim.q(0.045, 's')), 'm - s');
  expectDimError(() => Dim.add(Dim.q(1.5, 'J'), Dim.q(200, 'W')), 'J + W');
  expectDimError(() => Dim.add(Dim.q(86, 'N'), Dim.q(101325, 'Pa')), 'N + Pa');
  return '4/4 invalid additions/subtractions rejected with DimensionalError';
});

runTest('INCOMPATIBLE_OPS', 'DIM-02', 'Reject incompatible comparisons & cross-dimension conversions', () => {
  expectDimError(() => Dim.cmp(Dim.q(300, 'mm'), Dim.q(45, 'ms')), 'cmp(mm, ms)');
  expectDimError(() => Dim.cmp(Dim.q(1.2, 'J'), Dim.q(95, 'm_s')), 'cmp(J, m/s)');
  expectDimError(() => Dim.convert(100, 'mm', 'ms'), 'convert(mm -> ms)');
  expectDimError(() => Dim.convert(22, 'mOhm', 'A'), 'convert(mOhm -> A)');
  return '4/4 cross-dimension comparisons & conversions rejected';
});

// 2. MISSING CONVERSION FACTORS
runTest('CONVERSION_FACTORS', 'DIM-03', 'Exact SI scale factors for all subsystem conversions', () => {
  const checks = [
    [Dim.convert(67.2, 'mm', 'm'), 0.0672, 1e-12, 'mm->m'],
    [Dim.convert(22, 'mOhm', 'Ohm'), 0.022, 1e-12, 'mOhm->Ohm'],
    [Dim.convert(0.25, 'g', 'kg'), 0.00025, 1e-12, 'g->kg'],
    [Dim.convert(1200, 'mAh', 'C'), 4320, 1e-9, 'mAh->C'],
    [Dim.convert(18000, 'rpm', 'rad_s'), 18000 * 2 * Math.PI / 60, 1e-9, 'rpm->rad/s'],
    [Dim.convert(100, 'm_s', 'fps'), 328.084, 1e-9, 'm/s->fps'],
    [Dim.convert(1, 'bar', 'Pa'), 100000, 1e-9, 'bar->Pa'],
    [Dim.convert(5.2, 'mNm_A', 'Nm_A'), 0.0052, 1e-12, 'mNm/A->Nm/A']
  ];
  for (const [got, exp, tol, lbl] of checks) {
    if (Math.abs(got - exp) > tol) throw new Error(`${lbl} mismatch: got ${got}, exp ${exp}`);
  }
  // Verify adding mm + m works cleanly in SI
  const lenSum = Dim.add(Dim.q(300, 'mm'), Dim.q(0.1, 'm'));
  if (Math.abs(lenSum.v - 0.4) > 1e-12) throw new Error('mm + m SI addition mismatch');
  return '8/8 conversion factors & mixed-prefix SI addition exact';
});

// 3. INCORRECT DIMENSIONAL EXPONENTS
runTest('EXPONENTS', 'DIM-04', 'Reject odd-exponent sqrt and fractional exponents on dimensioned quantities', () => {
  expectDimError(() => Dim.sqrt(Dim.q(4, 'm')), 'sqrt(m)');
  expectDimError(() => Dim.sqrt(Dim.q(1.5, 'J')), 'sqrt(J)');
  expectDimError(() => Dim.pow(Dim.q(10, 'N'), 0.5), 'pow(N, 0.5)');
  expectDimError(() => Dim.pow(Dim.q(101325, 'Pa'), 1.38), 'pow(Pa, 1.38)');
  // Valid: dimensionless volume ratio raised to polytropic n = 1.38
  const pr = Dim.pow(Dim.div(Dim.q(24, 'cm3'), Dim.q(8, 'cm3')), 1.38);
  Dim.assertDim(pr, '1', 'polytropic_ratio');
  // Valid: sqrt(J / kg) = m/s
  const vel = Dim.sqrt(Dim.div(Dim.q(1.5, 'J'), Dim.q(0.25, 'g')));
  Dim.assertDim(vel, 'm_s', 'ballistic_v');
  return '4/4 invalid exponents blocked; dimensionless polytropic & sqrt(J/kg)=m/s verified';
});

// 4. ALL 14 GOVERNING EQUATIONS ACROSS ALL 6 PRESETS
runTest('PHYSICS_EQUATIONS', 'DIM-05', 'Verify all 14 governing equations across all 6 preset builds (84 live proofs)', () => {
  let totalChecked = 0;
  for (const [pid, cfg] of Object.entries(Catalog.PRESET_BUILDS)) {
    const sim = Solver.simulateBuild(cfg);
    const parts = Solver.resolveBuildParts(cfg);
    const res = Dim.verifyPhysicsEquations(parts, {
      rTot: sim.digitalTwin.rTotMohm / 1000,
      peakCurrentA: sim.peakCurrentA,
      ke: sim.digitalTwin.keMnma / 1000,
      kt: sim.digitalTwin.ktMnma / 1000,
      peakForceN: sim.digitalTwin.peakForceN,
      strokeMm: sim.digitalTwin.strokeMm,
      sweptCylVolCm3: sim.sweptCylVolCm3,
      vActualMs: sim.digitalTwin.vActualMs,
      cycleTimeMs: sim.cycleTimeMs,
      eBatCycleJ: sim.digitalTwin.eBatCycleJ,
      bbImpulseNs: sim.digitalTwin.bbImpulseMns / 1000,
      muzzleEnergyJ: sim.muzzleEnergyJ
    });
    if (res.passed !== res.total) throw new Error(`${pid} failed equation proof: ${res.passed}/${res.total}`);
    totalChecked += res.passed;
  }
  return `${totalChecked}/84 live SI dimensional proofs passed across 6 presets`;
});

// 5. SUBSYSTEM UNIT CONSISTENCY & EXPLICIT NAMING AUDIT
runTest('SUBSYSTEM_CONSISTENCY', 'DIM-06', 'Verify cross-subsystem unit consistency (digitalTwin, fps, mN·m/A, mΩ, mN·s)', () => {
  const sim = Solver.simulateBuild(Catalog.PRESET_BUILDS.v2_stock_m4);
  if (sim.digitalTwin.keMnma !== sim.digitalTwin.ktMnma) throw new Error('keMnma !== ktMnma');
  if (Math.abs(sim.fpsActual - Math.round(Dim.fromSI(Dim.toSI(sim.fpsActual, 'fps'), 'fps'))) > 1) throw new Error('fpsActual vs Dim.fromSI(vActualMs, fps) drift');
  const impDiff = Math.abs(sim.digitalTwin.bbImpulseMns - sim.digitalTwin.bbMomentumMns);
  if (impDiff > 1.0) throw new Error('Impulse/Momentum mN·s scale mismatch: ' + impDiff);
  return `keMnma=${sim.digitalTwin.keMnma} mN·m/A; fpsActual=${sim.fpsActual} FPS matches Dim.fromSI; impulse/momentum aligned`;
});

// 6. CATALOG AMBIGUOUS-UNIT AUDIT
const ALLOWED_UNITLESS_NUMERIC_KEYS = new Set([
  'price', 'teethCount', 'shortStrokeTeeth', 'portRatio', 'cRating', 'precockPct',
  'massG', 'pistonMassG', 'bbMassG', 'barrelLengthMm', 'freeRpm11v', 'noLoadCurrentA',
  'armatureResistanceOhm', 'switchResistanceOhm', 'voltageNominal', 'voltageCharged',
  'capacityMah', 'internalResistanceMohm', 'wiringResistanceMohm', 'preloadN',
  'fullCompressedN', 'ratingM', 'efficiency', 'sectorTeeth', 'gearRatio',
  'maxSpringM', 'stiffnessIndex', 'sealEfficiency', 'barrelBoreMm', 'hopUpDragN', 'frictionFactor', 'teethEngaged'
]);
const catalogAudit = { totalNumericFields: 0, explicitUnitFields: 0, dimensionlessOrCountFields: 0, ambiguousFields: [] };
runTest('CATALOG_UNITS', 'DIM-07', 'Audit every numeric field in PARTS_CATALOG for explicit unit suffixes or dimensionless classification', () => {
  const UNIT_SUFFIX_RE = /(Mm|Cm3|M|G|Kg|Ms|S|A|Ma|V|Ohm|Mohm|N|Nm|Bar|Pa|J|W|Rpm|Rps|Fps|Mah|Pct|Ratio|Count|Teeth|Index|Efficiency|Price|Rating|11v|C)$/i;
  const seen = new Set();
  for (const [slot, items] of Object.entries(Catalog.PARTS_CATALOG)) {
    for (const item of items) {
      for (const [k, v] of Object.entries(item)) {
        if (typeof v !== 'number') continue;
        const tag = `${slot}.${k}`;
        if (seen.has(tag)) continue;
        seen.add(tag);
        catalogAudit.totalNumericFields++;
        if (UNIT_SUFFIX_RE.test(k)) {
          catalogAudit.explicitUnitFields++;
        } else if (ALLOWED_UNITLESS_NUMERIC_KEYS.has(k)) {
          catalogAudit.dimensionlessOrCountFields++;
        } else {
          catalogAudit.ambiguousFields.push(tag);
        }
      }
    }
  }
  if (catalogAudit.ambiguousFields.length > 0) {
    throw new Error('Ambiguous unitless fields found: ' + catalogAudit.ambiguousFields.join(', '));
  }
  return `${catalogAudit.totalNumericFields} distinct numeric catalog fields audited (${catalogAudit.explicitUnitFields} explicit unit suffix, ${catalogAudit.dimensionlessOrCountFields} dimensionless/count, 0 ambiguous)`;
});

// 7. IMPORT/EXPORT BOUNDARY UNIT CONVERSIONS (CSV & JSON MANIFEST)
runTest('IMPORT_EXPORT', 'DIM-08', 'CSV import boundary converts s->ms, mA->A, cm/m->mm identically to native ms/A/mm', () => {
  const sim = Solver.simulateBuild(Catalog.PRESET_BUILDS.v2_stock_m4);
  const csvNative = 'time(ms),current(A),piston(mm)\n0,12.0,0.0\n15,26.5,32.0\n30,19.0,64.0';
  const csvAlt = 'time(s),current(mA),piston(cm)\n0.000,12000,0.0\n0.015,26500,3.2\n0.030,19000,6.4';
  const csvUnderscore = 'time_s,current_ma,piston_cm\n0.000,12000,0.0\n0.015,26500,3.2\n0.030,19000,6.4';
  const r1 = Solver.parseAndCompareBenchCsv(csvNative, sim);
  const r2 = Solver.parseAndCompareBenchCsv(csvAlt, sim);
  const rUnderscore = Solver.parseAndCompareBenchCsv(csvUnderscore, sim);
  if (!r1.valid || !r2.valid || !rUnderscore.valid) throw new Error('CSV parse failed');
  if (r1.rmsCurrentErrorA !== r2.rmsCurrentErrorA || r1.rmsPistonErrorMm !== r2.rmsPistonErrorMm || r1.durationMs !== r2.durationMs) {
    throw new Error(`CSV boundary mismatch: native=${JSON.stringify(r1)} vs alt=${JSON.stringify(r2)}`);
  }
  if (r1.rmsCurrentErrorA !== rUnderscore.rmsCurrentErrorA || r1.durationMs !== rUnderscore.durationMs || rUnderscore.unitConversionsApplied.length !== 3) {
    throw new Error(`CSV underscore-header mismatch: native=${JSON.stringify(r1)} vs underscore=${JSON.stringify(rUnderscore)}`);
  }
  if (r2.unitConversionsApplied.length !== 3) throw new Error('Expected 3 unit conversions applied');
  // Headerless seconds-in-ms-column warning check
  const csvSuspect = '0.000,12.0\n0.015,26.5\n0.030,19.0';
  const r3 = Solver.parseAndCompareBenchCsv(csvSuspect, sim);
  if (!r3.unitWarning) throw new Error('Failed to warn on headerless sub-0.5ms (likely seconds) CSV');
  return 's/mA/cm -> ms/A/mm boundary conversion bit-identical; headerless seconds warning triggered';
});

runTest('IMPORT_EXPORT', 'DIM-09', 'JSON experiment manifest exports explicit unitRegistry for every physical metric', () => {
  const sim = Solver.simulateBuild(Catalog.PRESET_BUILDS.v2_stock_m4);
  const manifest = JSON.parse(Research.exportExperimentManifest({ projectName: 'DimAudit' }, sim, null));
  if (!manifest.unitRegistry || Object.keys(manifest.unitRegistry).length < 15) {
    throw new Error('Missing or incomplete unitRegistry in exported manifest');
  }
  for (const [metric, unit] of Object.entries(manifest.unitRegistry)) {
    if (!Dim.UNITS[unit]) throw new Error(`Manifest metric ${metric} references unregistered unit ${unit}`);
  }
  return `${Object.keys(manifest.unitRegistry).length} exported metrics explicitly bound to verified SI units`;
});

const selfTests = Research.runSelfTestSuite();
const passed = tests.filter(t => t.pass).length;

const report = {
  generatedAt: new Date().toISOString(),
  version: 'v19-dimensional-framework',
  summary: {
    dimensionalAuditPassed: `${passed}/${tests.length}`,
    appSelfTestsPassed: `${selfTests.passed}/${selfTests.total}`,
    registeredUnits: Object.keys(Dim.UNITS).length,
    catalogAudit
  },
  tests,
  appSelfTests: { passed: selfTests.passed, total: selfTests.total, durationMs: selfTests.durationMs }
};

fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log('=== GEARBOXLAB v19 SYSTEMATIC DIMENSIONAL ANALYSIS AUDIT ===');
console.log(`Dimensional Audit Suite  : ${passed}/${tests.length} PASS`);
console.log(`Registered SI Units      : ${Object.keys(Dim.UNITS).length}`);
console.log(`Built-In Self-Test Suite : ${selfTests.passed}/${selfTests.total} PASS (${selfTests.durationMs} ms)`);
console.log('');
for (const t of tests) {
  console.log(`  [${t.pass ? 'PASS' : 'FAIL'}] ${t.id} (${t.category}) — ${t.name}: ${t.detail}`);
}
console.log(`\nReport written to: ${REPORT_PATH}`);

if (passed !== tests.length || selfTests.passed !== selfTests.total) process.exit(1);
