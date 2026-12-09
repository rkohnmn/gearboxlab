#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Connected Engineering Knowledge Graph Builder & Sync Auditor
 * Zero-dependency Node.js harness that:
 * 1. Builds the live machine-readable knowledge graph directly from gearboxlab.html.
 * 2. Audits undocumented relationships, disconnected validation coverage, and incomplete provenance.
 * 3. Verifies 6 code-to-graph synchronization invariants (preventing stale documentation drift).
 * 4. Runs negative-injection tests proving auditGraph() catches dropped validation/provenance edges.
 * 5. Exports gearboxlab_knowledge_graph.json.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'gearboxlab.html');
const GRAPH_PATH = path.join(OUT_DIR, 'gearboxlab_knowledge_graph.json');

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
    navigator: { userAgent: 'node-kg-auditor' },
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
const { Catalog, Solver, Research, MathKernel, KnowledgeGraph } = lab;

const selfTests = Research.runSelfTestSuite();
const sim = Solver.simulateBuild(Catalog.PRESET_BUILDS.v2_stock_m4);
const graph = KnowledgeGraph.buildLive(Catalog.PRESET_BUILDS.v2_stock_m4, { tests: selfTests.tests });
const audit = KnowledgeGraph.auditGraph(graph);

// ---------- CODE-TO-GRAPH SYNCHRONIZATION CHECKS ----------
const nodeIds = new Set(graph.nodes.map(n => n.id));
const syncChecks = [];
function syncCheck(id, name, fn) {
  try { const detail = fn(); syncChecks.push({ id, name, pass: true, detail }); }
  catch (e) { syncChecks.push({ id, name, pass: false, detail: e.message }); }
}

syncCheck('SYNC-01', 'All Catalog.ASSEMBLY_HIERARCHY slots synced as COMPONENT nodes', () => {
  const missing = Catalog.ASSEMBLY_HIERARCHY.filter(c => !nodeIds.has('component:' + c.slotKey)).map(c => c.slotKey);
  if (missing.length) throw new Error('Missing components: ' + missing.join(', '));
  return `${Catalog.ASSEMBLY_HIERARCHY.length}/${Catalog.ASSEMBLY_HIERARCHY.length} physical components synced`;
});

syncCheck('SYNC-02', 'All MathKernel primitives synced as EQUATION nodes', () => {
  const keys = Object.keys(MathKernel);
  const missing = keys.filter(k => !nodeIds.has('eq:MK:' + k));
  if (missing.length) throw new Error('Missing MathKernel nodes: ' + missing.join(', '));
  return `${keys.length}/${keys.length} MathKernel equations synced`;
});

syncCheck('SYNC-03', 'All 14 SI Dim.verifyPhysicsEquations synced as EQUATION nodes', () => {
  for (let i = 1; i <= 14; i++) {
    const id = 'eq:DIM-EQ-' + String(i).padStart(2, '0');
    if (!nodeIds.has(id)) throw new Error('Missing ' + id);
  }
  return '14/14 SI governing equations synced';
});

syncCheck('SYNC-04', 'All live Research.runSelfTestSuite() tests synced as TEST nodes', () => {
  const missing = selfTests.tests.filter(t => !nodeIds.has('test:' + t.id)).map(t => t.id);
  if (missing.length) throw new Error('Missing tests: ' + missing.join(', '));
  return `${selfTests.tests.length}/${selfTests.tests.length} validation tests synced`;
});

syncCheck('SYNC-05', 'All live physicsCompiler checks synced as CONSTRAINT nodes', () => {
  const checks = sim.physicsCompiler.checks || [];
  const missing = checks.filter(c => !nodeIds.has('constraint:' + c.id)).map(c => c.id);
  if (missing.length) throw new Error('Missing constraints: ' + missing.join(', '));
  return `${checks.length}/${checks.length} live compiler constraints synced`;
});

syncCheck('SYNC-06', 'All displayed epistemicAudit outputs have 100% complete backward provenance', () => {
  const outputs = graph.nodes.filter(n => n.type === 'OUTPUT');
  const traces = outputs.map(o => KnowledgeGraph.traceOutput(graph, o.id));
  const incomplete = traces.filter(t => !t || !t.provenanceComplete);
  if (incomplete.length) throw new Error('Incomplete provenance: ' + incomplete.map(i => i.output.id).join(', '));
  return `${outputs.length}/${outputs.length} outputs trace cleanly to components, parameters, equations, states, assumptions, limitations, and tests`;
});

syncCheck('SYNC-07', 'Negative-injection test: auditGraph() detects dropped validation & limitation edges', () => {
  const mutated = {
    ...graph,
    edges: graph.edges.filter(e => !(e.rel === 'LIMITED_BY' && e.from === 'output:fpsActual') && !(e.rel === 'VALIDATED_BY' && e.to === 'constraint:COMPAT_ARCH'))
  };
  const mutAudit = KnowledgeGraph.auditGraph(mutated);
  if (mutAudit.healthy) throw new Error('auditGraph failed to flag injected gaps');
  const caughtLim = mutAudit.incompleteProvenanceOutputs.some(o => o.id === 'output:fpsActual' && o.missing.includes('LIMITATION'));
  const caughtVal = mutAudit.disconnectedConstraints.includes('constraint:COMPAT_ARCH');
  if (!caughtLim || !caughtVal) throw new Error('auditGraph missed injected gap details');
  return 'Injected limitation gap & disconnected constraint both caught immediately';
});

syncCheck('SYNC-08', 'Zero ghost PARAMETER nodes with undefined catalog values', () => {
  const ghosts = graph.nodes.filter(n => n.type === 'PARAMETER' && n.value === undefined).map(n => n.id);
  if (ghosts.length) throw new Error('Ghost parameter keys: ' + ghosts.join(', '));
  const total = graph.nodes.filter(n => n.type === 'PARAMETER').length;
  return total + '/' + total + ' PARAMETER nodes resolved to live catalog values';
});

// Build sample provenance traces for key displayed outputs
const sampleTraces = {};
for (const key of ['fpsActual', 'rofRps', 'pmeMarginMs', 'peakCurrentA', 'shotsPerPack']) {
  const tr = KnowledgeGraph.traceOutput(graph, 'output:' + key);
  sampleTraces[key] = {
    provenanceComplete: tr.provenanceComplete,
    components: tr.COMPONENT,
    parameterCount: tr.PARAMETER.length,
    equationCount: tr.EQUATION.length,
    states: tr.STATE,
    assumptions: tr.ASSUMPTION,
    limitations: tr.LIMITATION,
    tests: tr.TEST
  };
}

const payload = {
  ...graph,
  audit,
  syncChecks,
  sampleProvenanceTraces: sampleTraces
};
fs.writeFileSync(GRAPH_PATH, JSON.stringify(payload, null, 2));

const syncPassed = syncChecks.filter(c => c.pass).length;
console.log('=== GEARBOXLAB v20 CONNECTED ENGINEERING KNOWLEDGE GRAPH ===');
console.log(`Graph Size               : ${audit.nodeCount} nodes, ${audit.edgeCount} directed edges across 9 entity classes`);
console.log(`Node Breakdown           : ${Object.entries(audit.typeCounts).map(([k, v]) => `${k}=${v}`).join(' | ')}`);
console.log(`Graph Health Audit       : ${audit.healthy ? 'HEALTHY (0 undocumented, 0 disconnected, 0 incomplete provenance)' : 'GAPS DETECTED'}`);
console.log(`Code-to-Graph Sync       : ${syncPassed}/${syncChecks.length} PASS`);
console.log(`Built-In Self-Test Suite : ${selfTests.passed}/${selfTests.total} PASS (${selfTests.durationMs} ms)`);
console.log('');
for (const c of syncChecks) {
  console.log(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.id} — ${c.name}: ${c.detail}`);
}
console.log(`\nMachine-readable graph written to: ${GRAPH_PATH}`);

if (!audit.healthy || syncPassed !== syncChecks.length || selfTests.passed !== selfTests.total) {
  process.exit(1);
}