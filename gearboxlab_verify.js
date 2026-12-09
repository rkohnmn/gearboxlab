#!/usr/bin/env node
'use strict';

/**
 * GearboxLab Unified Verification Runner & Doc-vs-Code Integrity Gate
 * Zero-dependency Node.js CLI:
 *   node gearboxlab_verify.js              # Full local CI gate (all 8 suites + offline boot + docs/symbol audit)
 *   node gearboxlab_verify.js --quick      # Fast gate (skips 1.12M-eval fuzzer; ~12s)
 *   node gearboxlab_verify.js --docs-only  # Syntax, Markdown links, symbol existence & line-count checks (~0.4s)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const ROOT = __dirname;
const HTML_PATH = path.join(ROOT, 'gearboxlab.html');
const args = new Set(process.argv.slice(2));
const DOCS_ONLY = args.has('--docs-only');
const QUICK = args.has('--quick');

function loadAppOffline() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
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
    navigator: { userAgent: 'verify-offline' },
    performance: { now: () => Number(process.hrtime.bigint()) / 1e6 },
    localStorage: { getItem: () => null, setItem: () => {} },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    console, Math, Number, Object, Array, String, Boolean, JSON, Date, Set, Map, Float64Array, Int32Array, BigInt, Error, RegExp, isNaN, isFinite, parseFloat, parseInt, Function
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'gearboxlab.html' });
  return { html, lab: sandbox.window.AirsoftLab };
}

function checkSyntaxAll() {
  const scripts = fs.readdirSync(ROOT).filter(f => /^gearboxlab_.*\.js$/.test(f)).sort();
  for (const s of scripts) {
    const res = spawnSync(process.execPath, ['--check', path.join(ROOT, s)], { encoding: 'utf8' });
    if (res.status !== 0) {
      throw new Error(`Syntax error in ${s}: ${res.stderr || res.stdout}`);
    }
  }
  console.log(`[PASS] Syntax check (${scripts.length} scripts)`);
}

function checkMarkdownLinks() {
  const mdFiles = [
    'README.md', 'CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md',
    'CHANGELOG.md', 'ROADMAP.md', 'SUPPORT.md', 'gearboxlab_selfdoc.md',
    '.github/pull_request_template.md', '.github/DISCUSSION_GUIDELINES.md'
  ];
  for (const f of fs.readdirSync(path.join(ROOT, 'docs'))) {
    if (f.endsWith('.md')) mdFiles.push(path.join('docs', f));
  }
  let broken = 0;
  for (const file of mdFiles) {
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    const txt = fs.readFileSync(full, 'utf8');
    for (const m of txt.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const raw = m[1].split('#')[0].trim();
      if (!raw || /^(https?:|mailto:)/i.test(raw)) continue;
      const resolved = path.resolve(path.dirname(full), raw);
      if (!fs.existsSync(resolved)) {
        console.error(`  [BROKEN LINK] ${file} -> ${raw}`);
        broken++;
      }
    }
    for (const m of txt.matchAll(/<img\s+[^>]*src="([^"]+)"/g)) {
      const raw = m[1].trim();
      if (!raw || /^(https?:|data:)/i.test(raw)) continue;
      const resolved = path.resolve(path.dirname(full), raw);
      if (!fs.existsSync(resolved)) {
        console.error(`  [BROKEN IMG] ${file} -> ${raw}`);
        broken++;
      }
    }
  }
  if (broken > 0) throw new Error(`${broken} broken Markdown link(s) or image(s)`);
  console.log(`[PASS] Markdown link & media integrity (${mdFiles.length} files)`);
}

function checkDocsAgainstLiveCode() {
  const { html, lab } = loadAppOffline();
  const actualLines = html.replace(/\r?\n$/, '').split('\n').length;
  const formattedLines = actualLines.toLocaleString('en-US');

  // 1. Verify cited line count of gearboxlab.html in core contributor docs
  const lineCountDocs = ['docs/subsystems.md', 'docs/architecture.md', 'docs/known-limitations.md', 'ROADMAP.md'];
  const lineMismatches = [];
  for (const rel of lineCountDocs) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const match = txt.match(/([0-9],[0-9]{3})[- ]lines?/i) || txt.match(/`([0-9],[0-9]{3})`\s*lines/i);
    if (match && match[1] !== formattedLines) {
      lineMismatches.push(`${rel} cites ${match[1]} lines (actual ${formattedLines})`);
    }
  }
  if (lineMismatches.length) {
    throw new Error('Stale line counts in docs: ' + lineMismatches.join('; '));
  }

  // 2. Verify backticked Module.symbol references in docs/subsystems.md and docs/engineering-reference.md
  const exportedMods = new Set(Object.keys(lab));
  const symbolDocs = ['docs/subsystems.md', 'docs/engineering-reference.md'];
  const badSymbols = [];
  for (const rel of symbolDocs) {
    const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    for (const m of txt.matchAll(/`([A-Z][A-Za-z0-9_]*)\.([A-Za-z0-9_]+)`/g)) {
      const mod = m[1], sym = m[2];
      if (!exportedMods.has(mod)) continue;
      if (lab[mod][sym] === undefined) {
        badSymbols.push(`${rel}: ${mod}.${sym} is undefined on window.AirsoftLab`);
      }
    }
  }
  // Also verify every backticked exported symbol in docs/subsystems.md table row matches window.AirsoftLab[mod]
  const subTxt = fs.readFileSync(path.join(ROOT, 'docs', 'subsystems.md'), 'utf8');
  for (const line of subTxt.split('\n')) {
    const modMatch = line.match(/^\|\s*(?:\*\*Module \d+:\s*)?`([A-Za-z0-9_]+)`/);
    if (!modMatch) continue;
    const mod = modMatch[1];
    if (!exportedMods.has(mod) || mod === 'Gearbox3DStage') continue;
    const cells = line.split('|');
    const symCell = cells[4] || '';
    for (const sm of symCell.matchAll(/`([A-Za-z0-9_]+)`/g)) {
      const sym = sm[1];
      if (lab[mod][sym] === undefined) {
        badSymbols.push(`docs/subsystems.md: ${mod}.${sym} does not exist on window.AirsoftLab.${mod}`);
      }
    }
  }
  if (badSymbols.length) {
    throw new Error('Stale/non-existent symbols in docs:\n  - ' + [...new Set(badSymbols)].join('\n  - '));
  }
  console.log(`[PASS] Doc-vs-code symbol & line-count audit (${formattedLines} lines, ${exportedMods.size} exported modules)`);
  return lab;
}

function runSuiteScript(scriptArgs) {
  const label = 'node ' + scriptArgs.join(' ');
  const t0 = Date.now();
  const res = spawnSync(process.execPath, scriptArgs, { cwd: ROOT, stdio: 'inherit' });
  if (res.status !== 0) {
    throw new Error(`Suite failed (exit ${res.status}): ${label}`);
  }
  console.log(`[PASS] ${label} (${((Date.now() - t0) / 1000).toFixed(1)}s)\n`);
}

function main() {
  const tAll = Date.now();
  checkSyntaxAll();
  checkMarkdownLinks();
  const lab = checkDocsAgainstLiveCode();

  if (DOCS_ONLY) {
    console.log(`\n[OK] Docs & static checks passed in ${((Date.now() - tAll) / 1000).toFixed(2)}s`);
    return;
  }

  // Offline / air-gapped boot check (THREE undefined)
  const st = lab.Research.runSelfTestSuite();
  if (st.passed !== st.total) {
    throw new Error(`Offline boot self-test failed: ${st.passed}/${st.total}`);
  }
  console.log(`[PASS] Offline / air-gapped boot without THREE (${st.passed}/${st.total})\n`);

  const suites = [
    ['gearboxlab_selfdoc.js', '--check'],
    ['gearboxlab_math_equiv.js'],
    ['gearboxlab_dim_audit.js'],
    ['gearboxlab_robustness_lab.js'],
    ['gearboxlab_knowledge_graph.js'],
    ['gearboxlab_repro.js'],
    ['gearboxlab_opt_engine.js'],
  ];
  if (!QUICK) suites.push(['gearboxlab_fuzzer.js', '--seed', '20261223']);

  for (const s of suites) runSuiteScript(s);
  console.log(`=== ALL VERIFICATION GATES PASSED (${((Date.now() - tAll) / 1000).toFixed(1)}s) ===`);
}

try {
  main();
} catch (err) {
  console.error('\n[FAIL]', err.message);
  process.exit(1);
}
