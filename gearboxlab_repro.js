#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Independent Experiment Replay & Root-Cause Attribution CLI
 * Zero-dependency Node.js harness that:
 * 1. Captures and exports a complete provenance bundle (gearboxlab_experiment_bundle.json).
 * 2. Loads a fresh, completely isolated VM sandbox and independently imports + replays the bundle.
 * 3. Verifies bit-exact replay, tamper rejection, and all 4 divergence attribution classes:
 *    CHANGED_INPUTS, CHANGED_MODEL, NUMERICAL_BEHAVIOR, EXECUTION_ENVIRONMENT.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'gearboxlab.html');
const BUNDLE_PATH = path.join(OUT_DIR, 'gearboxlab_experiment_bundle.json');

function loadIsolatedLab(htmlPath, uaLabel) {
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
    navigator: { userAgent: uaLabel || 'node-repro-isolated' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    THREE: new Proxy({}, { get: () => class { constructor() {} } }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, Uint8Array, ArrayBuffer, DataView, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt, Function
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(htmlPath) });
  return sandbox.window.AirsoftLab;
}

// Step 1: Capture & Export in Sandbox A
const labA = loadIsolatedLab(HTML_PATH, 'node-repro-origin-A');
const bundle = labA.Repro.captureExperiment({
  name: 'V2 Stock M4 Reference Bench Experiment',
  config: labA.Catalog.PRESET_BUILDS.v2_stock_m4,
  fastMode: false,
  benchCsv: labA.Catalog.SAMPLE_BENCH_CSV,
  prngSeed: 20261209
});
const exportedJson = labA.Repro.exportBundle(bundle);
fs.writeFileSync(BUNDLE_PATH, exportedJson, 'utf8');

// Step 2: Independent Import & Replay in Fresh Isolated Sandbox B
const labB = loadIsolatedLab(HTML_PATH, 'node-repro-replay-B');
const imported = labB.Repro.importBundle(fs.readFileSync(BUNDLE_PATH, 'utf8'));
if (!imported.valid) {
  console.error('Import failed:', imported.error);
  process.exit(1);
}
const replay = labB.Repro.replayExperiment(imported.bundle);

// Step 3: Verify Tamper Detection + All 4 Divergence Root-Cause Classes
const checks = [];
function verify(id, name, fn) {
  try { const detail = fn(); checks.push({ id, name, pass: true, detail }); }
  catch (e) { checks.push({ id, name, pass: false, detail: e.message }); }
}

verify('REPRO-01', 'Independent cross-sandbox replay is bit-exact', () => {
  if (!replay.comparison.identical) throw new Error('Replay diverged: ' + replay.comparison.explanation);
  return `BIT_EXACT_MATCH (stateHash=${replay.replayedBundle.generatedOutputs.stateHash}, bundleHash=${bundle.bundleHash})`;
});

verify('REPRO-02', 'Tampered JSON bundle rejected by FNV-1a integrity check', () => {
  const tampered = exportedJson.replace('"fpsActual": ' + bundle.generatedOutputs.fpsActual, '"fpsActual": 450');
  const res = labB.Repro.importBundle(tampered);
  if (res.valid) throw new Error('Tampered bundle erroneously accepted');
  return 'Tampered bundle rejected (' + res.error.slice(0, 56) + '...)';
});

verify('REPRO-03', 'Attributes CHANGED_INPUTS when part config or dataset changes', () => {
  const bMod = labB.Repro.captureExperiment({
    name: bundle.experimentName,
    config: labB.Catalog.PRESET_BUILDS.v2_g2_ssg_crisp,
    fastMode: false,
    benchCsv: labB.Catalog.SAMPLE_BENCH_CSV,
    prngSeed: 20261209
  });
  const cmp = labB.Repro.compareExperiments(bundle, bMod);
  if (!cmp.causes.includes('CHANGED_INPUTS')) throw new Error('Missed CHANGED_INPUTS: ' + JSON.stringify(cmp));
  return `Detected [${cmp.causes.join(', ')}] (ΔFPS=${cmp.deltas.fpsActual}, ΔRPS=${cmp.deltas.rofRps})`;
});

verify('REPRO-04', 'Attributes CHANGED_MODEL when solverVersion or MathKernel hash changes', () => {
  const fakeOldModel = JSON.parse(JSON.stringify(bundle));
  fakeOldModel.modelVersion.solverVersion = 'v17-legacy';
  fakeOldModel.generatedOutputs.stateHash = 'DEADBEEF00000001';
  fakeOldModel.generatedOutputs.rofRps = Number((bundle.generatedOutputs.rofRps + 0.4).toFixed(4));
  const cmp = labB.Repro.compareExperiments(fakeOldModel, bundle);
  if (!cmp.causes.includes('CHANGED_MODEL')) throw new Error('Missed CHANGED_MODEL: ' + JSON.stringify(cmp));
  return `Detected [${cmp.causes.join(', ')}] (${cmp.explanation})`;
});

verify('REPRO-05', 'Attributes NUMERICAL_BEHAVIOR when time-step / fastMode changes', () => {
  const bFast = labB.Repro.captureExperiment({
    name: bundle.experimentName,
    config: bundle.initialConfiguration.config,
    fastMode: true,
    benchCsv: bundle.inputDatasets.benchCsv,
    prngSeed: bundle.randomSeeds.prngSeed
  });
  const cmp = labB.Repro.compareExperiments(bundle, bFast);
  if (!cmp.causes.includes('NUMERICAL_BEHAVIOR')) throw new Error('Missed NUMERICAL_BEHAVIOR: ' + JSON.stringify(cmp));
  return `Detected [${cmp.causes.join(', ')}] (dtElec 50μs vs 80μs)`;
});

verify('REPRO-06', 'Attributes EXECUTION_ENVIRONMENT when inputs/model/dt match but libm probe diverges', () => {
  const fakeOtherEnv = JSON.parse(JSON.stringify(bundle));
  fakeOtherEnv.numericalSettings.probeTranscendental += 1e-10;
  fakeOtherEnv.environmentalDependencies.userAgent = 'SpiderMonkey-Linux-x86_64';
  fakeOtherEnv.generatedOutputs.stateHash = 'ENVDRIFT00000002';
  const cmp = labB.Repro.compareExperiments(fakeOtherEnv, bundle);
  if (!cmp.causes.includes('EXECUTION_ENVIRONMENT')) throw new Error('Missed EXECUTION_ENVIRONMENT: ' + JSON.stringify(cmp));
  return `Detected [${cmp.causes.join(', ')}] (transcendental probe drift isolated)`;
});

const selfTests = labB.Research.runSelfTestSuite();
const passed = checks.filter(c => c.pass).length;

console.log('=== GEARBOXLAB v24 INDEPENDENT EXPERIMENT REPRODUCIBILITY ===');
console.log(`Bundle Exported          : ${path.basename(BUNDLE_PATH)} (${exportedJson.length} bytes, hash=${bundle.bundleHash})`);
console.log(`Reproducibility Checks   : ${passed}/${checks.length} PASS`);
console.log(`Built-In Self-Test Suite : ${selfTests.passed}/${selfTests.total} PASS (${selfTests.durationMs} ms)`);
console.log('');
for (const c of checks) {
  console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.id} — ${c.name}: ${c.detail}`);
}

if (passed !== checks.length || selfTests.passed !== selfTests.total) process.exit(1);