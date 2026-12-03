import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { auditProject, inspectSource } from './audit.mjs';

test('repère les parcours répétés, le réseau et les entrées-sorties dans une boucle', () => {
  const source = [
    'function report(products) {',
    '  products.find(predicate);',
    '  products.find(otherPredicate);',
    '  for (const product of products) {',
    '    data.includes(product);',
    '    fetch(product.url);',
    '    cache.readFileSync(product.path);',
    '    fetch(product.url);',
    '  }',
    '}',
  ].join('\n');
  const findings = inspectSource('src/catalog.ts', source);
  assert.ok(findings.some(({ rule, line }) => rule === 'repeated-traversal' && line === 3));
  assert.ok(findings.some(({ rule, line }) => rule === 'lookup-in-loop' && line === 5));
  assert.deepEqual(findings.filter(({ rule }) => rule === 'io-in-loop').map(({ line }) => line), [6, 7, 8]);
  assert.ok(findings.some(({ rule, line }) => rule === 'repeated-io' && line === 8));
});

test('signale les cycles de vie incomplets et les effets React à profiler', () => {
  const source = [
    'useEffect(() => { setSelection(2026); });',
    'const timer = setInterval(tick, 100);',
    'const timeout = setTimeout(tick, 100);',
    'clearTimeout(timeout);',
    'new ResizeObserver(onResize).observe(node);',
    'node.addEventListener("click", onPick);',
    'node.removeEventListener("click", onDeselect);',
  ].join('\n');
  const findings = inspectSource('src/player.tsx', source);
  assert.deepEqual(findings.filter(({ rule }) => rule === 'lifecycle').map(({ line }) => line), [2, 5, 6]);
  assert.ok(findings.some(({ rule, line }) => rule === 'react-effect' && line === 1));
});

test('recense les animations CSS, les images volumineuses et les dépendances sans référence', async (context) => {
  const root = await mkdtemp(join(tmpdir(), 'greenskill-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'src'));
  await mkdir(join(root, 'public'));
  await writeFile(join(root, 'src', 'page.css'), '.hero { animation: spin 3s linear infinite; }');
  await writeFile(join(root, 'src', 'page.jsx'), "import { used } from 'linked/package';\nused();");
  await writeFile(join(root, 'public', 'heavy.webp'), Buffer.alloc(350 * 1024 + 1));
  await writeFile(join(root, 'package.json'), JSON.stringify({ dependencies: { spare: '1', linked: '1' } }));
  const { findings } = await auditProject(root);
  assert.ok(findings.some(({ rule, file }) => rule === 'continuous-animation' && file === 'src/page.css'));
  assert.ok(findings.some(({ rule, file }) => rule === 'image-size' && file === 'public/heavy.webp'));
  assert.deepEqual(findings.filter(({ rule }) => rule === 'dependency-unreferenced').map(({ detail }) => detail), ['spare']);
});
