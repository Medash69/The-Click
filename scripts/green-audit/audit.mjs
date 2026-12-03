import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const sourceFile = /\.[cm]?[jt]sx?$/u;
const imageFile = /\.(?:avif|gif|jpe?g|png|svg|webp)$/iu;
const scanDirectories = new Set(['app', 'backend', 'data', 'lib', 'pages', 'public', 'server', 'src']);
const dependencyDirectories = new Set(['scripts', 'tests']);
const ignoredDirectories = new Set(['build', 'coverage', 'dist', 'node_modules', 'proofs', 'reports']);
const traversalMethods = new Set(['find', 'findIndex', 'filter', 'includes', 'indexOf', 'sort']);
const iteratorMethods = new Set(['every', 'filter', 'find', 'findIndex', 'flatMap', 'forEach', 'map', 'reduce', 'some']);
const ioMethods = new Set(['fetch', 'getItem', 'readFile', 'readFileSync', 'readdir', 'readdirSync', 'setItem', 'writeFile', 'writeFileSync']);
const setupMethods = new Map([
  ['addEventListener', 'removeEventListener'],
  ['IntersectionObserver', 'disconnect'],
  ['MutationObserver', 'disconnect'],
  ['requestAnimationFrame', 'cancelAnimationFrame'],
  ['ResizeObserver', 'disconnect'],
  ['setInterval', 'clearInterval'],
  ['setTimeout', 'clearTimeout'],
]);
const cleanupMethods = new Set(setupMethods.values());
const imageWarningBytes = 350 * 1024;

function methodName(expression) {
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  if (ts.isIdentifier(expression)) return expression.text;
  return undefined;
}

function owningFunction(node) {
  let owner = node.parent;
  while (owner && !ts.isFunctionLike(owner) && !ts.isSourceFile(owner)) owner = owner.parent;
  return owner;
}

function isLoop(node) {
  return ts.isForStatement(node) || ts.isForOfStatement(node) || ts.isForInStatement(node)
    || ts.isWhileStatement(node) || ts.isDoStatement(node);
}

function isEffectCallback(node) {
  return ts.isFunctionLike(node) && ts.isCallExpression(node.parent)
    && ['useEffect', 'useLayoutEffect'].includes(methodName(node.parent.expression));
}

export function inspectSource(file, content) {
  const findings = [];
  if (extname(file) === '.css') {
    const commentMasked = content.replace(/\/\*[\s\S]*?\*\//gu, (comment) => comment.replace(/[^\r\n]/gu, ' '));
    for (const match of commentMasked.matchAll(/\banimation(?:-iteration-count)?\s*:[^;}]*\binfinite\b/gu)) {
      const line = content.slice(0, match.index).split('\n').length;
      findings.push({ rule: 'continuous-animation', file, line, detail: 'Vérifier la visibilité et la préférence de mouvement réduit.' });
    }
    return findings;
  }

  const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  const traversalsByOwner = new Map();
  const ioByOwner = new Map();
  const cleanupCalls = [];
  const resourceSetups = [];
  function record(rule, node, detail) {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
    findings.push({ rule, file, line: line + 1, detail });
  }

  function walk(node, insideLoop = false) {
    const loopsHere = isLoop(node);
    let iterationCallback = false;
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const method = methodName(node.expression);
      const propertyCall = ts.isPropertyAccessExpression(node.expression);
      const receiver = propertyCall ? node.expression.expression.getText(source) : undefined;
      iterationCallback = propertyCall && iteratorMethods.has(method);

      if (propertyCall && traversalMethods.has(method)) {
        if (insideLoop) record('lookup-in-loop', node, `${receiver}.${method}`);
        const owner = owningFunction(node);
        const searches = traversalsByOwner.get(owner) ?? new Set();
        const traversal = `${receiver}.${method}`;
        if (searches.has(traversal)) record('repeated-traversal', node, traversal);
        searches.add(traversal);
        traversalsByOwner.set(owner, searches);
      }
      if (ioMethods.has(method)) {
        if (insideLoop) record('io-in-loop', node, method);
        if (method.endsWith('Sync')) record('sync-io', node, method);
        const owner = owningFunction(node);
        const invocations = ioByOwner.get(owner) ?? new Set();
        const signature = node.getText(source);
        if (invocations.has(signature)) record('repeated-io', node, method);
        invocations.add(signature);
        ioByOwner.set(owner, invocations);
      }
      if (insideLoop && ((receiver === 'JSON' && ['parse', 'stringify'].includes(method)) || receiver === 'Intl')) {
        record('calculation-in-loop', node, `${receiver}.${method}`);
      }
      if (setupMethods.has(method)) {
        const parent = node.parent;
        const binding = ts.isVariableDeclaration(parent) ? parent.name.getText(source) : undefined;
        resourceSetups.push({ node, method, binding, receiver });
      }
      if (cleanupMethods.has(method)) {
        cleanupCalls.push({ method, receiver, node, argument: node.arguments?.[0]?.getText(source) });
      }
      if (['useEffect', 'useLayoutEffect'].includes(method) && node.arguments?.length === 1) {
        record('react-effect', node, 'Effet sans tableau de dépendances. Vérifier sa fréquence dans le Profiler.');
      }
      if (/^set[A-Z]/u.test(method ?? '') && !setupMethods.has(method)) {
        const owner = owningFunction(node);
        if (owner && isEffectCallback(owner)) record('react-effect', node, 'Mise à jour possible depuis un effet. Mesurer les rendus.');
      }
    }

    if (ts.isPropertyAssignment(node) && node.name.getText(source) === 'repeat'
      && node.initializer.getText(source) === 'Infinity') {
      record('continuous-animation', node, 'Répétition infinie. Vérifier les conditions d’arrêt.');
    }

    ts.forEachChild(node, (child) => walk(child, insideLoop || loopsHere || (iterationCallback && ts.isFunctionLike(child))));
  }

  walk(source);
  for (const setup of resourceSetups) {
    const cleanupName = setupMethods.get(setup.method);
    const isListener = setup.method === 'addEventListener';
    const event = setup.node.arguments?.[0]?.getText(source);
    const cleanup = cleanupCalls.some((call) => {
      if (call.method !== cleanupName) return false;
      if (isListener) {
        const listener = setup.node.arguments?.[1]?.getText(source);
        const removedListener = call.node.arguments?.[1]?.getText(source);
        return call.receiver === setup.receiver && call.argument === event && listener === removedListener;
      }
      return setup.binding && (setup.binding === call.receiver || setup.binding === call.argument);
    });
    if (!cleanup) record('lifecycle', setup.node, `${setup.method} sans nettoyage associé visible dans ce fichier.`);
  }

  return findings.sort((left, right) => left.line - right.line);
}

async function* projectFiles(root, directory = root) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name, 'en'))) {
    if (entry.name.startsWith('.') || ignoredDirectories.has(entry.name)) continue;
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (directory !== root || scanDirectories.has(entry.name) || dependencyDirectories.has(entry.name)) {
        yield* projectFiles(root, fullPath);
      }
    } else if (entry.isFile()) {
      yield { fullPath, file: relative(root, fullPath).split(sep).join('/') };
    }
  }
}

export async function auditProject(directory) {
  const root = resolve(directory);
  const findings = [];
  const dependencyEvidence = [];
  let manifest = {};
  let filesAnalyzed = 0;
  let imagesInspected = 0;

  for await (const { fullPath, file } of projectFiles(root)) {
    if (file === 'package.json') manifest = JSON.parse(await readFile(fullPath, 'utf8'));
    if (imageFile.test(file)) {
      imagesInspected += 1;
      const { size } = await stat(fullPath);
      if (size > imageWarningBytes) findings.push({ rule: 'image-size', file, bytes: size });
    }
    if (sourceFile.test(file) || file.endsWith('.css') || file.endsWith('.html')) {
      const content = await readFile(fullPath, 'utf8');
      dependencyEvidence.push(content);
      if (!dependencyDirectories.has(file.split('/')[0]) && !file.endsWith('.html')) {
        filesAnalyzed += 1;
        findings.push(...inspectSource(file, content));
      }
    }
  }

  const scripts = Object.values(manifest.scripts ?? {}).join('\n');
  for (const name of Object.keys(manifest.dependencies ?? {}).sort()) {
    const dependency = name.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
    const sourceReference = new RegExp(`['"]${dependency}(?:['"/])`, 'u');
    const scriptReference = new RegExp(`(?:^|\\s)${dependency}(?:\\s|$)`, 'u');
    if (!dependencyEvidence.some((content) => sourceReference.test(content)) && !scriptReference.test(scripts)) {
      findings.push({ rule: 'dependency-unreferenced', file: 'package.json', detail: name });
    }
  }

  return { typescriptVersion: ts.version, filesAnalyzed, imagesInspected, imageWarningBytes, findings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await auditProject(process.argv[2] ?? '.');
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
