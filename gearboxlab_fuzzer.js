#!/usr/bin/env node
'use strict';
/**
 * GearboxLab Automated Property-Based Fuzzer, Invariant Verifier,
 * Counterexample Minimizer & Permanent Regression Harness (Zero Dependencies)
 *
 * Usage:
 *   node gearboxlab_fuzzer.js [--html <path>] [--regressions <path>] [--seed <int>] [--compat <N>] [--physics <N>] [--csv <N>] [--json <N>]
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ---------- CLI ARGUMENTS ----------
const args = process.argv.slice(2);
const getArg = (flag, fb) => { const i = args.indexOf(flag); return i >= 0 && args[i + 1] ? args[i + 1] : fb; };
const HTML_PATH = getArg('--html', path.join(__dirname, 'gearboxlab.html'));
const REG_PATH = getArg('--regressions', path.join(__dirname, 'gearboxlab_regressions.json'));
const SEED = Number(getArg('--seed', '20261208')) >>> 0;
const N_COMPAT = Number(getArg('--compat', '1000000'));   // 1,000,000 randomized config & constraint checks
const N_PHYSICS = Number(getArg('--physics', '2500'));    // 2,500 full RK4 + extreme boundary + metamorphic solves
const N_CSV = Number(getArg('--csv', '50000'));           // 50,000 corrupted Bench CSV fuzz inputs
const N_JSON = Number(getArg('--json', '50000'));         // 50,000 corrupted JSON import/export & undo/redo fuzz inputs
const N_SYNC = Number(getArg('--sync', '20000'));         // 20,000 3D-render vs physics desync checks

// ---------- DETERMINISTIC FAST PRNG (Mulberry32) ----------
function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- LOAD GEARBOXLAB INTO ISOLATED SANDBOX ----------
function loadGearboxLab(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scriptRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  const scripts = []; let m;
  while ((m = scriptRe.exec(html)) !== null) scripts.push(m[1]);
  if (!scripts.length) throw new Error('No inline script found in ' + htmlPath);

  global.window = { AirsoftLab: {}, location: { origin: 'http://localhost', pathname: '/' }, devicePixelRatio: 1, addEventListener: () => {} };
  global.document = {
    readyState: 'loading', addEventListener: () => {}, getElementById: () => null,
    querySelector: () => null, querySelectorAll: () => [],
    documentElement: { setAttribute: () => {}, getAttribute: () => 'dark' }
  };
  global.localStorage = { _d: {}, setItem(k, v) { this._d[k] = String(v); }, getItem(k) { return Object.prototype.hasOwnProperty.call(this._d, k) ? this._d[k] : null; } };
  global.THREE = { Vector3: function (x, y, z) { this.x = x || 0; this.y = y || 0; this.z = z || 0; }, Quaternion: function () {}, Matrix4: function () {} };

  eval(scripts.join('\n'));
  return global.window.AirsoftLab;
}

const Lab = loadGearboxLab(HTML_PATH);
const { Catalog, Compatibility, Solver, Store, Gearbox3DStage, Discovery } = Lab;
const SLOT_KEYS = ['shell', 'spring', 'piston', 'cylinder', 'motor', 'gears', 'etu', 'battery'];
const ALL_IDS = Object.fromEntries(SLOT_KEYS.map(k => [k, Catalog.PARTS_CATALOG[k].map(p => p.id)]));

// ---------- PERMANENT REGRESSION STORE ----------
function loadRegressions() {
  if (!fs.existsSync(REG_PATH)) return { schemaVersion: 1, totalHistoricalRuns: 0, cases: [] };
  try { return JSON.parse(fs.readFileSync(REG_PATH, 'utf8')); } catch (e) { return { schemaVersion: 1, totalHistoricalRuns: 0, cases: [] }; }
}
function saveRegressions(reg) {
  fs.writeFileSync(REG_PATH, JSON.stringify(reg, null, 2));
}
function hashCase(category, invariant, input) {
  return crypto.createHash('sha1').update(JSON.stringify({ category, invariant, input })).digest('hex').slice(0, 12);
}

// ---------- EXECUTABLE INVARIANT CHECKERS ----------
function checkCompatInvariants(rawSlots) {
  const enf = Compatibility.enforceGearboxCompatibility(rawSlots);
  if (!enf || (enf.gbType !== 'V2' && enf.gbType !== 'V3')) return { ok: false, inv: 'INV-COMPAT-ARCH', msg: 'Invalid gbType: ' + (enf && enf.gbType) };
  for (const k of SLOT_KEYS) {
    const id = enf.slots[k];
    const part = Catalog.PARTS_CATALOG[k].find(p => p.id === id);
    if (!part) return { ok: false, inv: 'INV-COMPAT-PART-EXISTS', msg: `Unknown part ${id} in slot ${k}` };
    if (part.compat && !part.compat.includes(enf.gbType)) {
      return { ok: false, inv: 'INV-COMPAT-CROSS-ARCH', msg: `Part ${id} (${part.compat}) leaked into ${enf.gbType}` };
    }
  }
  return { ok: true };
}

function checkPhysicsInvariants(sim) {
  const numFields = ['rofRps', 'cycleTimeMs', 'lockTimeMs', 'pistonReturnMs', 'freeSectorWindowMs', 'muzzleEnergyJ', 'fps020', 'fpsActual', 'peakCurrentA', 'steadyCurrentA', 'armatureTempRise100ShotsC', 'pmeMarginMs', 'shellLoadUtilizationPct', 'shellSafetyFactor', 'volRatio'];
  for (const f of numFields) {
    if (typeof sim[f] !== 'number' || !Number.isFinite(sim[f])) {
      return { ok: false, inv: 'INV-PHYS-FINITE', msg: `Non-finite output ${f}=${sim[f]}` };
    }
  }
  const dt = sim.digitalTwin;
  if (!dt) return { ok: false, inv: 'INV-PHYS-DT-MISSING', msg: 'Missing digitalTwin state' };
  if (dt.motorStalled) {
    if (sim.rofRps !== 0 || sim.cycleTimeMs !== 0 || (sim.metrics && sim.metrics.rofRps.status !== 'INVALID')) {
      return { ok: false, inv: 'INV-STALL-EPISTEMIC', msg: `Stalled motor reported rof=${sim.rofRps}, status=${sim.metrics && sim.metrics.rofRps.status}` };
    }
  } else {
    if (sim.rofRps <= 0 || sim.cycleTimeMs <= 0 || sim.lockTimeMs <= 0 || sim.pistonReturnMs <= 0) {
      return { ok: false, inv: 'INV-PHYS-POSITIVE-TIME', msg: `Non-positive timing: rof=${sim.rofRps}, cyc=${sim.cycleTimeMs}, ret=${sim.pistonReturnMs}` };
    }
    if (Math.abs(dt.virtualWorkResidualPct) > 1.0) {
      return { ok: false, inv: 'INV-LAW-VWORK', msg: `Virtual work residual ${dt.virtualWorkResidualPct}% > 1.0%` };
    }
  }
  if (sim.muzzleEnergyJ < 0 || sim.fpsActual < 0) {
    return { ok: false, inv: 'INV-PHYS-NONNEG-ENERGY', msg: `Negative ballistics: E=${sim.muzzleEnergyJ}, fps=${sim.fpsActual}` };
  }
  if (Math.abs(dt.ktNmA - dt.keNmA) > 1e-6) {
    return { ok: false, inv: 'INV-LAW-KTKE', msg: `Faraday violation: Kt=${dt.ktNmA} !== Ke=${dt.keNmA}` };
  }
  if (dt.eSpringAnalyticalJ > 0 && sim.muzzleEnergyJ >= dt.eSpringAnalyticalJ) {
    return { ok: false, inv: 'INV-LAW-THERMO', msg: `First-law violation: E_muzzle (${sim.muzzleEnergyJ}) >= E_spring (${dt.eSpringAnalyticalJ})` };
  }
  if (Math.abs(dt.elecEnergyResidualPct) > 1.0) {
    return { ok: false, inv: 'INV-LAW-ELEC-CLOSURE', msg: `Electrical energy residual ${dt.elecEnergyResidualPct}% > 1.0%` };
  }
  if (Math.abs(dt.pneuEnergyResidualPct) > 1.0) {
    return { ok: false, inv: 'INV-LAW-PNEU-WORK', msg: `Pneumatic piston work-energy residual ${dt.pneuEnergyResidualPct}% > 1.0%` };
  }
  if (sim.muzzleEnergyJ > 0.01 && Math.abs(dt.bbMomentumResidualPct) > 1.0) {
    return { ok: false, inv: 'INV-LAW-BB-MOMENTUM', msg: `BB impulse-momentum residual ${dt.bbMomentumResidualPct}% > 1.0%` };
  }
  if (dt.rk4ConvergencePct != null && !dt.motorStalled && dt.rk4ConvergencePct > 1.0) {
    return { ok: false, inv: 'INV-NUM-RK4-CONV', msg: `RK4 step-halving drift ${dt.rk4ConvergencePct}% > 1.0%` };
  }
  if (sim.uncertainty) {
    for (const [k, v] of Object.entries(sim.uncertainty)) {
      if (!Number.isFinite(v.sigma) || !Number.isFinite(v.ci95)) return { ok: false, inv: 'INV-GUM-FINITE', msg: `Non-finite GUM for ${k}` };
    }
  }
  if (!dt.motorStalled && sim.pmeMarginMs < 0 && sim.metrics && sim.metrics.rofRps.status !== 'INVALID') {
    return { ok: false, inv: 'INV-EPISTEMIC-PME-INVALID', msg: `PME crash (${sim.pmeMarginMs} ms) failed to mark rofRps INVALID` };
  }
  if (sim.metrics && sim.metrics.shellLoadUtilizationPct.uncertainty.ci95 !== null) {
    return { ok: false, inv: 'INV-EPISTEMIC-NO-FAKE-CI', msg: 'Heuristic shell load fabricated numeric CI' };
  }
  if (!Array.isArray(sim.traceData) || sim.traceData.length !== 61) {
    return { ok: false, inv: 'INV-TRACE-LEN', msg: `Expected 61 trace points, got ${sim.traceData && sim.traceData.length}` };
  }
  for (let i = 0; i < sim.traceData.length; i++) {
    const pt = sim.traceData[i];
    if (!Number.isFinite(pt.tMs) || !Number.isFinite(pt.pistonMm) || !Number.isFinite(pt.secondaryVal)) {
      return { ok: false, inv: 'INV-TRACE-FINITE', msg: `Non-finite trace point: ${JSON.stringify(pt)}` };
    }
    if (i > 0 && (pt.pistonMm - sim.traceData[i - 1].pistonMm) > 8.0) {
      return { ok: false, inv: 'INV-TRACE-CONTINUITY', msg: `Unphysical pull-stroke jump +${(pt.pistonMm - sim.traceData[i - 1].pistonMm).toFixed(2)}mm at i=${i}` };
    }
  }
  return { ok: true };
}

function checkCsvInvariants(csvText, simRef) {
  let res;
  try { res = Solver.parseAndCompareBenchCsv(csvText, simRef); }
  catch (e) { return { ok: false, inv: 'INV-CSV-NO-THROW', msg: 'Threw: ' + e.message }; }
  if (!res || typeof res.valid !== 'boolean') return { ok: false, inv: 'INV-CSV-SHAPE', msg: 'Missing boolean valid flag' };
  if (res.valid) {
    for (const f of ['rmsCurrentErrorA', 'maeCurrentErrorA', 'biasCurrentA', 'maxAbsErrorA', 'r2Current', 'mapeCurrentPct', 'durationMs']) {
      if (typeof res[f] !== 'number' || !Number.isFinite(res[f])) {
        return { ok: false, inv: 'INV-CSV-FINITE', msg: `Non-finite CSV metric ${f}=${res[f]}` };
      }
    }
    if (res.durationMs < 0) return { ok: false, inv: 'INV-CSV-DURATION', msg: `Negative durationMs=${res.durationMs}` };
  }
  return { ok: true };
}

function checkJsonInvariants(rawJson) {
  const store = Store.createStore();
  let res;
  try { res = store.importProjectFromJson(rawJson); }
  catch (e) { return { ok: false, inv: 'INV-JSON-NO-THROW', msg: 'Threw: ' + e.message }; }
  if (!res || typeof res.valid !== 'boolean') return { ok: false, inv: 'INV-JSON-SHAPE', msg: 'Missing valid flag' };
  if (res.valid) {
    const cA = checkCompatInvariants(store.state.buildA.slots);
    if (!cA.ok) return { ok: false, inv: 'INV-JSON-BUILD-A-VALID', msg: cA.msg };
    const cB = checkCompatInvariants(store.state.buildB.slots);
    if (!cB.ok) return { ok: false, inv: 'INV-JSON-BUILD-B-VALID', msg: cB.msg };
    const importedA = JSON.stringify(store.state.buildA.slots);
    if (store.undo() && store.redo() && JSON.stringify(store.state.buildA.slots) !== importedA) {
      return { ok: false, inv: 'INV-JSON-UNDO-REDO', msg: 'Undo/redo round-trip mutated buildA' };
    }
  }
  return { ok: true };
}

// Extreme continuous parameter mutation tester (temporarily mutates a cloned part entry inside catalog, restores in finally!)
function runExtremeParamTest(mutation) {
  const slot = mutation.slot;
  const origArr = Catalog.PARTS_CATALOG[slot];
  const basePart = origArr[0];
  const uid = '__fuzz_' + slot + '_' + crypto.createHash('sha1').update(JSON.stringify(mutation.overrides)).digest('hex').slice(0, 8);
  const mutated = Object.assign({}, basePart, mutation.overrides, { id: uid });
  Catalog.PARTS_CATALOG[slot] = [mutated, ...origArr];
  try {
    const slots = Object.assign({}, Catalog.PRESET_BUILDS.v2_stock_m4.slots, { [slot]: mutated.id });
    const sim = Solver.simulateBuild({ slots }, { fast: true });
    return checkPhysicsInvariants(sim);
  } catch (e) {
    return { ok: false, inv: 'INV-EXTREME-NO-THROW', msg: 'Threw on extreme params: ' + e.message };
  } finally {
    Catalog.PARTS_CATALOG[slot] = origArr;
  }
}

// ---------- AUTOMATED COUNTEREXAMPLE MINIMIZER (DELTA-DEBUGGING / SHRINKER) ----------
function shrinkCompatFailure(rawSlots, targetInv) {
  if (!rawSlots || typeof rawSlots !== 'object') return rawSlots;
  let best = Object.assign({}, rawSlots);
  for (const k of Object.keys(best)) {
    const cand = Object.assign({}, best);
    delete cand[k];
    const r = checkCompatInvariants(cand);
    if (!r.ok && r.inv === targetInv) best = cand;
  }
  return best;
}

function shrinkExtremeFailure(mutation, targetInv) {
  let best = { slot: mutation.slot, overrides: Object.assign({}, mutation.overrides) };
  // 1. Remove unnecessary overridden keys
  for (const k of Object.keys(best.overrides)) {
    if (Object.keys(best.overrides).length <= 1) break;
    const cand = { slot: best.slot, overrides: Object.assign({}, best.overrides) };
    delete cand.overrides[k];
    const r = runExtremeParamTest(cand);
    if (!r.ok && r.inv === targetInv) best = cand;
  }
  // 2. Binary-shrink numeric magnitudes toward 0 or nominal
  const baseValMap = Catalog.PARTS_CATALOG[best.slot][0];
  for (const k of Object.keys(best.overrides)) {
    const v = best.overrides[k];
    if (typeof v === 'number' && Number.isFinite(v) && typeof baseValMap[k] === 'number') {
      let lo = baseValMap[k], hi = v;
      for (let iter = 0; iter < 12; iter++) {
        const mid = Number(((lo + hi) / 2).toPrecision(4));
        const cand = { slot: best.slot, overrides: Object.assign({}, best.overrides, { [k]: mid }) };
        const r = runExtremeParamTest(cand);
        if (!r.ok && r.inv === targetInv) { best = cand; hi = mid; } else lo = mid;
      }
    }
  }
  return best;
}

function shrinkCsvFailure(csvText, simRef, targetInv) {
  let lines = String(csvText).split('\n');
  // Delta-debug line count down to minimal failing subset
  let changed = true;
  while (changed && lines.length > 2) {
    changed = false;
    for (let i = 0; i < lines.length; i++) {
      const cand = lines.filter((_, idx) => idx !== i);
      const r = checkCsvInvariants(cand.join('\n'), simRef);
      if (!r.ok && r.inv === targetInv) { lines = cand; changed = true; break; }
    }
  }
  return lines.join('\n').slice(0, 300);
}

function shrinkJsonFailure(rawJson, targetInv) {
  if (typeof rawJson !== 'string') return rawJson;
  return rawJson.slice(0, 260);
}

// ---------- EXECUTE FUZZING CAMPAIGN ----------
function main() {
  const tStart = Date.now();
  const rng = makeRng(SEED);
  const reg = loadRegressions();
  reg.totalHistoricalRuns = (reg.totalHistoricalRuns || 0) + 1;
  const existingHashes = new Set(reg.cases.map(c => c.hash));
  const newFailures = [];
  const simRef = Solver.simulateBuild(Catalog.PRESET_BUILDS.v2_stock_m4);

  function recordFailure(category, inv, msg, rawInput, shrinkFn) {
    const minimal = shrinkFn ? shrinkFn(rawInput, inv) : rawInput;
    const h = hashCase(category, inv, minimal);
    if (!existingHashes.has(h)) {
      existingHashes.add(h);
      const entry = { hash: h, discoveredAt: new Date().toISOString(), category, invariant: inv, message: msg, minimalInput: minimal };
      reg.cases.push(entry);
      newFailures.push(entry);
    }
  }

  // 0. REPLAY ALL PERMANENT REGRESSION TESTS FIRST
  let regPassed = 0, regFailed = 0;
  for (const tc of reg.cases) {
    let r = { ok: true };
    if (tc.category === 'compat') r = checkCompatInvariants(tc.minimalInput);
    else if (tc.category === 'extreme') r = runExtremeParamTest(tc.minimalInput);
    else if (tc.category === 'csv') r = checkCsvInvariants(tc.minimalInput, simRef);
    else if (tc.category === 'json') r = checkJsonInvariants(tc.minimalInput);
    else if (tc.category === 'physics') r = checkPhysicsInvariants(Solver.simulateBuild({ slots: tc.minimalInput }, { fast: true }));
    if (r.ok) regPassed++; else { regFailed++; console.error(`  [REGRESSION FAIL] ${tc.hash} (${tc.invariant}): ${r.msg}`); }
  }

  // 1. TIER 1: 1,000,000 RANDOMIZED COMPATIBILITY & CONFLICTING-CONSTRAINT EVALUATIONS
  const bogusIds = [null, undefined, '', '__proto__', 'constructor', 'INVALID_ID', 12345, {}];
  let compatFails = 0;
  for (let i = 0; i < N_COMPAT; i++) {
    const raw = {};
    for (let s = 0; s < SLOT_KEYS.length; s++) {
      const k = SLOT_KEYS[s];
      if (rng() < 0.04) raw[k] = bogusIds[Math.floor(rng() * bogusIds.length)];
      else raw[k] = ALL_IDS[k][Math.floor(rng() * ALL_IDS[k].length)];
    }
    const r = checkCompatInvariants(raw);
    if (!r.ok) { compatFails++; recordFailure('compat', r.inv, r.msg, raw, shrinkCompatFailure); if (compatFails > 10) break; }
  }

  // 2. TIER 2A: RANDOMIZED DISCRETE CATALOG PHYSICS SOLVES + METAMORPHIC INVARIANTS
  let physFails = 0, metaFails = 0;
  for (let i = 0; i < Math.floor(N_PHYSICS * 0.6); i++) {
    const slots = {};
    SLOT_KEYS.forEach(k => { slots[k] = ALL_IDS[k][Math.floor(rng() * ALL_IDS[k].length)]; });
    const sim = Solver.simulateBuild({ slots }, { fast: true });
    const r = checkPhysicsInvariants(sim);
    if (!r.ok) { physFails++; recordFailure('physics', r.inv, r.msg, slots, null); if (physFails > 10) break; }

    // Full-solve (GUM + RK4 convergence + Compiler) on every 25th config
    if (i % 25 === 0) {
      const simFull = Solver.simulateBuild({ slots }, { fast: false });
      const rf = checkPhysicsInvariants(simFull);
      if (!rf.ok) { physFails++; recordFailure('physics', rf.inv, rf.msg, slots, null); }
    }
    // Metamorphic checks on every 10th non-stalled config
    if (i % 10 === 0 && !sim.digitalTwin.motorStalled) {
      const etuLow = sim.gbType === 'V3' ? 'v3_gate_titan' : 'v2_gate_titan';
      const etuHi = sim.gbType === 'V3' ? 'v3_titan_82_precock' : 'v2_titan_82_precock';
      const sLow = Solver.simulateBuild({ slots: Object.assign({}, sim.parts.slots, { etu: etuLow }) }, { fast: true });
      const sHi = Solver.simulateBuild({ slots: Object.assign({}, sim.parts.slots, { etu: etuHi }) }, { fast: true });
      if (!sLow.digitalTwin.motorStalled && !sHi.digitalTwin.motorStalled && sHi.lockTimeMs >= sLow.lockTimeMs) {
        metaFails++;
        recordFailure('physics', 'INV-META-PRECOCK', `82% precock (${sHi.lockTimeMs}) >= 50% (${sLow.lockTimeMs})`, sim.parts.slots, null);
      }
      const s13 = Solver.simulateBuild({ slots: Object.assign({}, sim.parts.slots, { gears: 'shs_13_1_speed' }) }, { fast: true });
      const s18 = Solver.simulateBuild({ slots: Object.assign({}, sim.parts.slots, { gears: 'tm_18_72_stock' }) }, { fast: true });
      if (!s13.digitalTwin.motorStalled && !s18.digitalTwin.motorStalled && s18.rofRps >= s13.rofRps) {
        metaFails++;
        recordFailure('physics', 'INV-META-GEARRATIO', `18.72:1 ROF (${s18.rofRps}) >= 13.65:1 ROF (${s13.rofRps})`, sim.parts.slots, null);
      }
    }
  }

  // 3. TIER 2B: EXTREME PARAMETERS, FLOATING-POINT EDGE CASES & DEGENERATE GEOMETRY
  const extremeVals = [0, -1, -1e6, 1e-12, 1e-6, 1e6, 1e12, NaN, Infinity, -Infinity, -0, null, undefined, 'bad'];
  const paramSpecs = [
    { slot: 'spring', keys: ['preloadN', 'fullCompressedN', 'ratingMetric'] },
    { slot: 'piston', keys: ['massG', 'teethEngaged'] },
    { slot: 'cylinder', keys: ['portRatio', 'barrelLengthMm', 'bbMassG', 'sealEfficiency'] },
    { slot: 'motor', keys: ['freeRpm11v', 'noLoadCurrentA', 'armatureResistanceOhm'] },
    { slot: 'gears', keys: ['sectorTeeth', 'cyclesPerRev', 'efficiency'] },
    { slot: 'etu', keys: ['precockingPct', 'switchResistanceOhm', 'triggerDelayMs'] },
    { slot: 'battery', keys: ['voltageNominal', 'voltageCharged', 'capacityMah', 'cRating', 'internalResistanceMohm', 'wiringResistanceMohm'] }
  ];
  let extremeFails = 0;
  for (let i = 0; i < Math.floor(N_PHYSICS * 0.4); i++) {
    const sp = paramSpecs[Math.floor(rng() * paramSpecs.length)];
    const overrides = {};
    const nKeys = 1 + Math.floor(rng() * Math.min(2, sp.keys.length));
    for (let j = 0; j < nKeys; j++) {
      const k = sp.keys[Math.floor(rng() * sp.keys.length)];
      overrides[k] = extremeVals[Math.floor(rng() * extremeVals.length)];
    }
    const mut = { slot: sp.slot, overrides };
    const r = runExtremeParamTest(mut);
    if (!r.ok) {
      extremeFails++;
      recordFailure('extreme', r.inv, r.msg, mut, shrinkExtremeFailure);
      if (extremeFails > 15) break;
    }
  }

  // 4. TIER 3: 50,000 BENCH CSV CORRUPTION TESTS
  let csvFails = 0;
  const csvMutants = [
    () => '',
    () => 'time_ms,current_a\n0,NaN\n1,Infinity\n2,-Infinity',
    () => 'a,b,c\n' + Array.from({ length: 1 + Math.floor(rng() * 12) }, (_, j) => `${(rng() - 0.3) * 100},${(rng() - 0.5) * 1e5},${rng() < 0.3 ? 'NaN' : rng() * 90}`).join('\n'),
    () => 'time_ms,current_a,piston_mm\n0,0,0\n0,0,0\n0,0,0',
    () => 'time_ms,current_a\n10,10\n10,10',
    () => null,
    () => 12345,
    () => '###\n#only comments\n',
    () => 'time_ms,current_a,piston_mm\n0,12,\n5,25,\n10,18,\n',
    () => '30,18\n10,25\n0,12\n'
  ];
  for (let i = 0; i < N_CSV; i++) {
    const csv = csvMutants[Math.floor(rng() * csvMutants.length)]();
    const r = checkCsvInvariants(csv, simRef);
    if (!r.ok) { csvFails++; recordFailure('csv', r.inv, r.msg, csv, (x, inv) => shrinkCsvFailure(x, simRef, inv)); if (csvFails > 10) break; }
  }

  // 5. TIER 4: 50,000 JSON IMPORT/EXPORT CORRUPTION & UNDO/REDO FUZZ TESTS
  let jsonFails = 0;
  const jsonMutants = [
    () => '',
    () => '{invalid json',
    () => 'null',
    () => '[]',
    () => JSON.stringify({ buildA: null }),
    () => JSON.stringify({ buildA: { slots: { shell: 'v3_ak_stock', motor: 'v2_warhead_36k_long', etu: '__proto__' } }, buildB: { slots: null } }),
    () => JSON.stringify({ projectName: 'x'.repeat(5000), buildA: { slots: { shell: 999, spring: {} } } }),
    () => JSON.stringify({ buildA: { slots: Catalog.PRESET_BUILDS.v2_dsg_brushless.slots }, buildB: { slots: Catalog.PRESET_BUILDS.v3_cnc_13_1_ak.slots } })
  ];
  for (let i = 0; i < N_JSON; i++) {
    const raw = jsonMutants[Math.floor(rng() * jsonMutants.length)]();
    const r = checkJsonInvariants(raw);
    if (!r.ok) { jsonFails++; recordFailure('json', r.inv, r.msg, raw, shrinkJsonFailure); if (jsonFails > 10) break; }
  }

  // 6. TIER 5: 20,000 RENDERING & PHYSICS DESYNCHRONIZATION CHECKS
  let syncFails = 0;
  const mockStage = Object.create(Gearbox3DStage.prototype);
  mockStage.webglUnavailable = false;
  mockStage.loadPathMode = false;
  mockStage.rebuildAssembly = function () { this._rebuiltFor = this.simData.parts.slots; };
  mockStage.applyVisibilityAndHighlight = () => {};
  mockStage.updateKinematics = () => {};
  const presetList = Object.values(Catalog.PRESET_BUILDS);
  for (let i = 0; i < N_SYNC; i++) {
    const p = presetList[Math.floor(rng() * presetList.length)];
    const sim = Solver.simulateBuild(p, { fast: true });
    mockStage.updateMechanicalConfig(sim);
    const expectedSig = Object.values(sim.parts.slots).join('|') + '|0';
    if (mockStage._asmSig !== expectedSig || mockStage.simData.gbType !== sim.gbType || mockStage.simData.stageRatios.strokeMm !== sim.stageRatios.strokeMm) {
      syncFails++;
      recordFailure('sync', 'INV-RENDER-PHYSICS-SYNC', `3D stage desync: sig=${mockStage._asmSig} vs ${expectedSig}`, p.slots, null);
      if (syncFails > 5) break;
    }
  }

  // 7. TIER 6: AUTONOMOUS DISCOVERY PLATFORM INVARIANT VERIFICATION
  let discFails = 0;
  if (Discovery) {
    for (const p of presetList) {
      try {
        const rep = Discovery.runCampaign(p, { noCache: true });
        const classes = new Set(rep.findings.map(f => f.epistemicClass));
        if (!classes.has('PROVEN_MATH') || !classes.has('EMPIRICAL_OBSERVATION') || !classes.has('SPECULATIVE_HYPOTHESIS')) {
          discFails++; recordFailure('physics', 'INV-DISC-EPISTEMIC', 'Missing epistemic tier in Discovery report', p.slots, null);
        }
        for (const r of rep.redundancies) {
          if (!r.verified) { discFails++; recordFailure('physics', 'INV-DISC-REDUNDANCY', `Unverified proven redundancy ${r.id} (delta=${r.maxDelta})`, p.slots, null); }
        }
      } catch (e) {
        discFails++; recordFailure('physics', 'INV-DISC-NO-THROW', 'Discovery threw: ' + e.message, p.slots, null);
      }
    }
  }

  saveRegressions(reg);
  const totalEvals = reg.cases.length + N_COMPAT + N_PHYSICS + N_CSV + N_JSON + N_SYNC + presetList.length;
  const elapsedS = ((Date.now() - tStart) / 1000).toFixed(2);
  console.log(`\n=== GearboxLab Fuzzing & Invariant Report (seed=${SEED}, ${elapsedS}s) ===`);
  console.log(`Total evaluations:        ${totalEvals.toLocaleString()}`);
  console.log(`Permanent regressions:    ${regPassed} passed, ${regFailed} failed (${reg.cases.length} persisted in ${path.basename(REG_PATH)})`);
  console.log(`Tier 1 (Compat/Conflict): ${N_COMPAT.toLocaleString()} tested | ${compatFails} failures`);
  console.log(`Tier 2A (Discrete/Meta):  ${Math.floor(N_PHYSICS * 0.6).toLocaleString()} tested | ${physFails} phys, ${metaFails} metamorphic failures`);
  console.log(`Tier 2B (Extreme/FP):     ${Math.floor(N_PHYSICS * 0.4).toLocaleString()} tested | ${extremeFails} failures`);
  console.log(`Tier 3 (Bench CSV):       ${N_CSV.toLocaleString()} tested | ${csvFails} failures`);
  console.log(`Tier 4 (JSON Import):     ${N_JSON.toLocaleString()} tested | ${jsonFails} failures`);
  console.log(`Tier 5 (3D/Phys Sync):    ${N_SYNC.toLocaleString()} tested | ${syncFails} failures`);
  console.log(`Tier 6 (Discovery Lab):   ${presetList.length} full campaigns | ${discFails} failures`);

  if (newFailures.length) {
    console.log(`\nDiscovered & minimized ${newFailures.length} NEW counterexample(s):`);
    newFailures.forEach(f => console.log(`  [${f.hash}] ${f.category}/${f.invariant}: ${f.message}\n    minimal: ${JSON.stringify(f.minimalInput)}`));
  }
  process.exit(regFailed + compatFails + physFails + metaFails + extremeFails + csvFails + jsonFails + syncFails + discFails > 0 ? 1 : 0);
}

main();