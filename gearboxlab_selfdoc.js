#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Self-Documentation Generator & CI Drift Gate
 * Zero-dependency Node.js tool:
 *   node gearboxlab_selfdoc.js --generate   # Generates gearboxlab_selfdoc.md & gearboxlab_config_schema.json
 *   node gearboxlab_selfdoc.js --check      # Fails (exit 1) if docs/schema drift from live gearboxlab.html
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const OUT_DIR = __dirname;
const HTML_PATH = path.join(OUT_DIR, 'gearboxlab.html');
const DOC_PATH = path.join(OUT_DIR, 'gearboxlab_selfdoc.md');
const SCHEMA_PATH = path.join(OUT_DIR, 'gearboxlab_config_schema.json');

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
    navigator: { userAgent: 'node-selfdoc' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    THREE: new Proxy({}, { get: () => class { constructor() {} } }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt, Function
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: path.basename(htmlPath) });
  return sandbox.window.AirsoftLab;
}

const args = new Set(process.argv.slice(2));
const modeCheck = args.has('--check');
const lab = loadApp(HTML_PATH);
const { SelfDoc, Research } = lab;

const selfTests = Research.runSelfTestSuite();
const liveMd = SelfDoc.generateMarkdown({ tests: selfTests.tests });
const liveSchema = JSON.stringify(SelfDoc.generateConfigSchema(), null, 2) + '\n';

if (!modeCheck) {
  fs.writeFileSync(DOC_PATH, liveMd, 'utf8');
  fs.writeFileSync(SCHEMA_PATH, liveSchema, 'utf8');
  console.log(`Generated ${path.basename(DOC_PATH)} (${liveMd.length} bytes, hash=${SelfDoc.computeDocHash(liveMd)})`);
  console.log(`Generated ${path.basename(SCHEMA_PATH)} (${liveSchema.length} bytes)`);
}

// Always verify sync + negative drift-injection detection
const diskMd = fs.readFileSync(DOC_PATH, 'utf8');
const diskSchema = fs.readFileSync(SCHEMA_PATH, 'utf8');
const syncRes = SelfDoc.verifySync(diskMd, { tests: selfTests.tests });
const schemaMatch = diskSchema === liveSchema;
const driftTest = SelfDoc.verifySync(diskMd.replace('`v2_stock_m4`', '`v2_fabricated_build`'), { tests: selfTests.tests });

console.log('=== GEARBOXLAB v23 SELF-DOCUMENTATION & DRIFT GATE ===');
console.log(`Documentation Sync       : ${syncRes.inSync ? 'IN_SYNC' : 'DRIFT_DETECTED'} (hash=${syncRes.expectedHash})`);
console.log(`Config Schema Sync       : ${schemaMatch ? 'IN_SYNC' : 'DRIFT_DETECTED'}`);
console.log(`Negative Drift Injection : ${!driftTest.inSync ? 'CAUGHT (' + driftTest.driftedSections.join(', ') + ')' : 'FAILED TO CATCH'}`);
console.log(`Built-In Self-Test Suite : ${selfTests.passed}/${selfTests.total} PASS (${selfTests.durationMs} ms)`);

if (!syncRes.inSync || !schemaMatch || driftTest.inSync || selfTests.passed !== selfTests.total) {
  if (!syncRes.inSync) console.error('Drifted sections:', syncRes.driftedSections);
  process.exit(1);
}
