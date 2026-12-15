// OpenAI-Codex
// Generate a conservative crate-root API index from Rust source without dependencies.

import { readFile, writeFile, mkdir, lstat, stat } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_REPOSITORY = 'KingsleyHK0323/GTAV_Mods_Manager';
const DEFAULT_REF = 'Source_Code';
const API_ROOT = 'crates/gtavmm-core/src';
const ITEM_SUMMARY_FALLBACK = 'No rustdoc summary is documented for this export.';
const MODULE_SUMMARY_FALLBACK = 'No module-level rustdoc summary is documented.';

function bracketDelta(text) {
  let depth = 0;
  let quoted = false;
  let escaped = false;
  for (const character of text) {
    if (quoted) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') quoted = false;
      continue;
    }
    if (character === '"') quoted = true;
    else if (character === '[') depth += 1;
    else if (character === ']') depth -= 1;
  }
  return depth;
}

function stripRustComments(line, state) {
  let result = '';
  let index = 0;
  while (index < line.length) {
    if (state.blockDepth > 0) {
      if (line.startsWith('/*', index)) {
        state.blockDepth += 1;
        index += 2;
      } else if (line.startsWith('*/', index)) {
        state.blockDepth -= 1;
        index += 2;
      } else {
        index += 1;
      }
      continue;
    }
    if (line.startsWith('//', index)) break;
    if (line.startsWith('/*', index)) {
      state.blockDepth = 1;
      index += 2;
      continue;
    }
    result += line[index];
    index += 1;
  }
  return result;
}

function isCharLiteralStart(line, index) {
  if (line[index] !== "'") return false;
  let cursor = index + 1;
  if (line[cursor] === '\\') cursor += 2;
  else cursor += 1;
  return line[cursor] === "'";
}

function rustBraceDelta(line, state) {
  let delta = 0;
  let index = 0;
  while (index < line.length) {
    if (state.rawEnd) {
      const end = line.indexOf(state.rawEnd, index);
      if (end < 0) return delta;
      index = end + state.rawEnd.length;
      state.rawEnd = null;
      continue;
    }
    if (state.blockDepth > 0) {
      if (line.startsWith('/*', index)) {
        state.blockDepth += 1;
        index += 2;
      } else if (line.startsWith('*/', index)) {
        state.blockDepth -= 1;
        index += 2;
      } else index += 1;
      continue;
    }
    if (state.inString) {
      const character = line[index];
      if (state.escaped) state.escaped = false;
      else if (character === '\\') state.escaped = true;
      else if (character === '"') state.inString = false;
      index += 1;
      continue;
    }
    if (state.inChar) {
      const character = line[index];
      if (state.escaped) state.escaped = false;
      else if (character === '\\') state.escaped = true;
      else if (character === "'") state.inChar = false;
      index += 1;
      continue;
    }
    if (line.startsWith('//', index)) break;
    if (line.startsWith('/*', index)) {
      state.blockDepth = 1;
      index += 2;
      continue;
    }
    const rawString = line.slice(index).match(/^(?:b|c)?r(#{0,})"/);
    if (rawString) {
      state.rawEnd = `"${rawString[1]}`;
      index += rawString[0].length;
      continue;
    }
    if (line[index] === '"') {
      state.inString = true;
      index += 1;
      continue;
    }
    if (isCharLiteralStart(line, index)) {
      state.inChar = true;
      index += 1;
      continue;
    }
    if (line[index] === '{') delta += 1;
    else if (line[index] === '}') delta -= 1;
    index += 1;
  }
  return delta;
}

function firstParagraph(lines) {
  const paragraph = [];
  for (const line of lines) {
    const text = line.trim();
    if (!text) {
      if (paragraph.length > 0) break;
      continue;
    }
    paragraph.push(text);
  }
  return paragraph.join(' ');
}

function parseCfgExpression(source) {
  let index = 0;
  const skipWhitespace = () => {
    while (/\s/.test(source[index] ?? '')) index += 1;
  };
  const parseExpression = () => {
    skipWhitespace();
    const identifier = source.slice(index).match(/^[A-Za-z_]\w*/)?.[0];
    if (!identifier) return null;
    index += identifier.length;
    skipWhitespace();
    if (source[index] === '=') {
      index += 1;
      skipWhitespace();
      if (source[index] !== '"') return null;
      index += 1;
      let escaped = false;
      while (index < source.length) {
        const character = source[index++];
        if (escaped) escaped = false;
        else if (character === '\\') escaped = true;
        else if (character === '"') return { kind: 'keyvalue', name: identifier };
      }
      return null;
    }
    if (source[index] !== '(') return { kind: 'predicate', name: identifier };
    index += 1;
    const argumentsList = [];
    skipWhitespace();
    if (source[index] === ')') {
      index += 1;
      return { kind: 'call', name: identifier, arguments: argumentsList };
    }
    while (index < source.length) {
      const argument = parseExpression();
      if (!argument) return null;
      argumentsList.push(argument);
      skipWhitespace();
      if (source[index] === ')') {
        index += 1;
        return { kind: 'call', name: identifier, arguments: argumentsList };
      }
      if (source[index] !== ',') return null;
      index += 1;
      skipWhitespace();
      if (source[index] === ')') {
        index += 1;
        return { kind: 'call', name: identifier, arguments: argumentsList };
      }
    }
    return null;
  };

  const result = parseExpression();
  skipWhitespace();
  return index === source.length ? result : null;
}

function requiresTestPredicate(expression) {
  if (!expression) return false;
  if (expression.kind === 'predicate') return expression.name === 'test';
  if (expression.kind !== 'call') return false;
  if (expression.name === 'all') return expression.arguments.some(requiresTestPredicate);
  if (expression.name === 'any') {
    return expression.arguments.length > 0 && expression.arguments.every(requiresTestPredicate);
  }
  return false;
}

function isTestOnly(attributes, lineNumber) {
  if (attributes.some((attribute) => /^#\[\s*cfg_attr\b/.test(attribute))) {
    throw new Error(`Unsupported cfg_attr on a crate-root public export near lib.rs:${lineNumber}; refusing to infer its availability.`);
  }
  return attributes.some((attribute) => {
    const cfg = attribute.match(/^#\[\s*cfg\s*\((.*)\)\s*\]$/s)?.[1];
    if (!cfg) return false;
    const expression = parseCfgExpression(cfg);
    if (!expression) throw new Error(`Unsupported cfg predicate on a crate-root public export near lib.rs:${lineNumber}.`);
    return requiresTestPredicate(expression);
  });
}

function isDocHidden(attributes) {
  return attributes.some((attribute) => /\bdoc\s*\(\s*hidden\s*\)/.test(attribute));
}

function visibleAttributes(attributes) {
  return attributes
    .filter((attribute) => /^#\[\s*cfg\s*\(/.test(attribute))
    .map((attribute) => attribute.replace(/^#\[\s*|\s*\]$/g, ''));
}

function takeDocs(docs) {
  return firstParagraph(docs);
}

/** Scan only public modules and public use declarations directly exported by lib.rs. */
export function scanPublicRoot(source) {
  const modules = [];
  const reexports = [];
  const crateDocLines = [];
  const pendingDocLines = [];
  const attributes = [];
  const commentState = { blockDepth: 0 };
  const braceState = { blockDepth: 0, inString: false, inChar: false, escaped: false, rawEnd: null };
  const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
  let pendingAttribute = '';
  let scopeDepth = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const original = lines[index];
    const trimmed = original.trim();

    if (scopeDepth > 0) {
      scopeDepth += rustBraceDelta(original, braceState);
      if (scopeDepth < 0) throw new Error(`Unbalanced Rust scope near lib.rs:${lineNumber}.`);
      continue;
    }

    if (commentState.blockDepth > 0) {
      stripRustComments(original, commentState);
      continue;
    }

    if (/^\/\/!/.test(trimmed)) {
      crateDocLines.push(trimmed.replace(/^\/\/!\s?/, ''));
      continue;
    }
    if (/^\/\/\//.test(trimmed)) {
      pendingDocLines.push(trimmed.replace(/^\/\/\/\s?/, ''));
      continue;
    }
    if (trimmed === '' || trimmed.startsWith('//')) continue;

    if (pendingAttribute) {
      pendingAttribute += ` ${trimmed}`;
      if (bracketDelta(pendingAttribute) === 0) {
        attributes.push(pendingAttribute);
        pendingAttribute = '';
      }
      continue;
    }
    if (trimmed.startsWith('#[') || trimmed.startsWith('#![')) {
      pendingAttribute = trimmed;
      if (bracketDelta(pendingAttribute) === 0) {
        attributes.push(pendingAttribute);
        pendingAttribute = '';
      }
      continue;
    }

    const code = stripRustComments(original, commentState).trim();
    if (!code) continue;

    const publicModule = code.match(/^pub\s+mod\s+([A-Za-z_]\w*)\s*;$/);
    if (publicModule) {
      if (!isDocHidden(attributes) && !isTestOnly(attributes, lineNumber)) {
        if (attributes.some((attribute) => /^#\[\s*path\s*=/.test(attribute))) {
          throw new Error(`Unsupported #[path] attribute on public module at lib.rs:${lineNumber}.`);
        }
        modules.push({
          name: publicModule[1],
          line: lineNumber,
          doc: takeDocs(pendingDocLines),
          conditions: visibleAttributes(attributes),
        });
      }
      pendingDocLines.length = 0;
      attributes.length = 0;
      continue;
    }

    if (/^pub\s+mod\b/.test(code)) {
      throw new Error(`Unsupported public module declaration at lib.rs:${lineNumber}; use a plain ‘pub mod name;’ declaration.`);
    }

    const publicUse = code.match(/^pub\s+use\s+(.+);$/);
    if (publicUse) {
      const expression = publicUse[1].trim();
      if (!isDocHidden(attributes) && !isTestOnly(attributes, lineNumber)) {
        const alias = expression.match(/\s+as\s+([A-Za-z_]\w*)\s*$/)?.[1];
        const lastName = expression.match(/([A-Za-z_]\w*)\s*$/)?.[1];
        reexports.push({
          name: alias ?? lastName ?? expression,
          expression,
          line: lineNumber,
          doc: takeDocs(pendingDocLines),
          conditions: visibleAttributes(attributes),
        });
      }
      pendingDocLines.length = 0;
      attributes.length = 0;
      continue;
    }

    if (/^pub\s+use\b/.test(code)) {
      throw new Error(`Unsupported public re-export declaration at lib.rs:${lineNumber}; keep the declaration on one line.`);
    }

    if (/^pub\s*\(/.test(code)) {
      pendingDocLines.length = 0;
      attributes.length = 0;
      scopeDepth += rustBraceDelta(original, braceState);
      continue;
    }

    if (/^pub\b/.test(code)) {
      throw new Error(`Unsupported crate-root public item at lib.rs:${lineNumber}; add rustdoc JSON support before publishing this item.`);
    }

    pendingDocLines.length = 0;
    attributes.length = 0;
    scopeDepth += rustBraceDelta(original, braceState);
    if (scopeDepth < 0) throw new Error(`Unbalanced Rust scope near lib.rs:${lineNumber}.`);
  }

  if (pendingAttribute) throw new Error('Unterminated Rust attribute in lib.rs.');
  if (commentState.blockDepth > 0) throw new Error('Unterminated Rust block comment in lib.rs.');
  if (scopeDepth !== 0 || braceState.blockDepth > 0 || braceState.inString || braceState.inChar || braceState.rawEnd) {
    throw new Error('Unterminated Rust scope or literal in lib.rs.');
  }

  return {
    crateSummary: takeDocs(crateDocLines),
    modules,
    reexports,
  };
}

async function existingFiles(candidates) {
  const found = [];
  for (const candidate of candidates) {
    try {
      const info = await stat(candidate);
      if (info.isFile()) found.push(candidate);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return found;
}

export function isWithin(parent, child) {
  const rel = relative(parent, child);
  return rel === '' || (!isAbsolute(rel) && !rel.startsWith(`..${sep}`) && rel !== '..');
}

async function assertNoSymlinkPath(root, target, label) {
  const rootPath = resolve(root);
  const targetPath = resolve(target);
  if (!isWithin(rootPath, targetPath)) throw new Error(`${label} resolves outside the selected source root.`);
  const relativePath = relative(rootPath, targetPath);
  let cursor = rootPath;
  for (const segment of relativePath.split(sep).filter(Boolean)) {
    cursor = join(cursor, segment);
    if ((await lstat(cursor)).isSymbolicLink()) throw new Error(`${label} uses a symbolic link; refusing to follow it.`);
  }
  return targetPath;
}

async function resolveModuleFile(sourceRoot, moduleName) {
  const candidates = await existingFiles([
    join(sourceRoot, `${moduleName}.rs`),
    join(sourceRoot, moduleName, 'mod.rs'),
  ]);
  if (candidates.length !== 1) {
    const reason = candidates.length === 0 ? 'was not found' : 'has multiple possible source files';
    throw new Error(`Public module ${moduleName} ${reason}; refusing to create an incomplete API index.`);
  }
  return assertNoSymlinkPath(sourceRoot, candidates[0], `Public module ${moduleName}`);
}

async function readModuleSummary(filePath) {
  const source = await readFile(filePath, 'utf8');
  const docs = [];
  const commentState = { blockDepth: 0 };
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (commentState.blockDepth > 0) {
      stripRustComments(line, commentState);
      continue;
    }
    if (/^\/\/!/.test(trimmed)) {
      docs.push(trimmed.replace(/^\/\/!\s?/, ''));
      continue;
    }
    if (trimmed === '' || trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      stripRustComments(line, commentState);
      continue;
    }
    if (trimmed.startsWith('#![')) continue;
    break;
  }
  if (commentState.blockDepth > 0) throw new Error(`Unterminated Rust block comment in ${filePath}.`);
  return takeDocs(docs);
}

function encodeReferencePart(value) {
  return value.split('/').map((segment) => encodeURIComponent(segment)).join('/');
}

function sourceLink(repository, ref, filePath, line) {
  const encodedPath = filePath.split('/').map((segment) => encodeURIComponent(segment)).join('/');
  return `https://github.com/${repository}/blob/${encodeReferencePart(ref)}/${encodedPath}#L${line}`;
}

function escapeTableCell(value) {
  // Escape backslashes first so they cannot cancel the pipe escape in a GFM table.
  return String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ').trim();
}

// Git's whitespace check rejects trailing spaces and extra blank lines at EOF.
export function normalizeGeneratedMarkdown(markdown) {
  return markdown.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n+$/, '') + '\n';
}

function validateRepository(repository) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) {
    throw new Error(`Invalid repository name: ${repository}`);
  }
}

function validateRef(ref) {
  if (!/^[A-Za-z0-9._/-]+$/.test(ref) || ref.split('/').some((segment) => segment === '..' || segment === '')) {
    throw new Error(`Invalid source reference: ${ref}`);
  }
}

export function renderMarkdown(surface, options = {}) {
  const repository = options.repository ?? DEFAULT_REPOSITORY;
  const ref = options.ref ?? DEFAULT_REF;
  validateRepository(repository);
  validateRef(ref);

  const lines = [
    '<!-- Generated by generate-api-docs.mjs. Review before publishing. -->',
    '<!-- OpenAI-Codex -->',
    '',
    '# GTAV Mods Manager Core API Index',
    '',
    surface.crateSummary || 'Core crate API surface for GTAV Mods Manager.',
    '',
    `Source reference: \`${ref}\` in [${repository}](https://github.com/${repository}).`,
    '',
    'This offline index uses Rust source because the approved snapshot contains no generated rustdoc output. It lists only direct crate-root public modules and re-exports; it does not infer nested members, inherent methods, or the result of arbitrary feature combinations. Items marked `#[doc(hidden)]` and test-only exports are omitted. Use the linked Rust source for complete declarations.',
    '',
    '## Public modules',
    '',
    '| Module | Summary | Source | Conditions |',
    '| --- | --- | --- | --- |',
  ];

  for (const module of surface.modules) {
    const declaration = sourceLink(repository, ref, `${API_ROOT}/lib.rs`, module.line);
    const source = sourceLink(repository, ref, module.sourcePath, module.sourceLine ?? 1);
    const conditions = module.conditions.length ? module.conditions.map(escapeTableCell).join(', ') : 'Always';
    lines.push(`| \`gtavmm_core::${module.name}\` | ${escapeTableCell(module.doc || MODULE_SUMMARY_FALLBACK)} | [declaration](${declaration}) · [module source](${source}) | ${conditions} |`);
  }

  lines.push('', '## Crate-root re-exports', '', '| Export | Declaration | Summary | Conditions |', '| --- | --- | --- | --- |');
  if (surface.reexports.length === 0) {
    lines.push('| None | — | No direct crate-root re-exports were found. | — |');
  } else {
    for (const item of surface.reexports) {
      const declaration = sourceLink(repository, ref, `${API_ROOT}/lib.rs`, item.line);
      const conditions = item.conditions.length ? item.conditions.map(escapeTableCell).join(', ') : 'Always';
      const summary = item.doc || `Public re-export: \`${item.expression}\`.`;
      lines.push(`| \`gtavmm_core::${escapeTableCell(item.name)}\` | [\`pub use ${escapeTableCell(item.expression)}\`](${declaration}) | ${escapeTableCell(summary)} | ${conditions} |`);
    }
  }

  lines.push(
    '',
    '## Maintenance notes',
    '',
    '- Regenerate this page from the same source snapshot that will be published, and pass its commit SHA with `--ref` so source links match the generated content.',
    '- If `lib.rs` adds a crate-root public item other than a plain `pub mod name;` or one-line `pub use ...;`, generation fails closed. Add reviewed rustdoc JSON support or explicitly extend the source scanner before publishing.',
    '- This page is a navigation index, not a substitute for rustdoc or source review.',
    '',
  );
  return normalizeGeneratedMarkdown(lines.join('\n'));
}

export async function generateApiIndex(options) {
  const workspaceRoot = resolve(options.sourceRoot);
  const sourceRoot = await assertNoSymlinkPath(workspaceRoot, join(workspaceRoot, API_ROOT), 'The gtavmm-core source directory');
  const libPath = await assertNoSymlinkPath(sourceRoot, join(sourceRoot, 'lib.rs'), 'lib.rs');
  const libSource = await readFile(libPath, 'utf8');
  const surface = scanPublicRoot(libSource);
  const modules = [];

  for (const module of surface.modules) {
    const moduleFile = await resolveModuleFile(sourceRoot, module.name);
    const sourcePath = relative(workspaceRoot, moduleFile).split(sep).join('/');
    modules.push({
      ...module,
      sourcePath,
      sourceLine: 1,
      doc: await readModuleSummary(moduleFile) || module.doc,
    });
  }

  return renderMarkdown({ ...surface, modules }, {
    repository: options.repository,
    ref: options.ref,
  });
}

export function parseArguments(args) {
  const options = { repository: DEFAULT_REPOSITORY, ref: DEFAULT_REF, check: false };
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--check') {
      options.check = true;
      continue;
    }
    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }
    const key = argument.slice(2);
    if (!['source-root', 'out', 'repo', 'ref'].includes(key) || !argument.startsWith('--')) {
      throw new Error(`Unknown argument: ${argument}`);
    }
    const value = args[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${argument}.`);
    options[{ 'source-root': 'sourceRoot', out: 'outputPath', repo: 'repository', ref: 'ref' }[key]] = value;
    index += 1;
  }
  if (!options.help && (!options.sourceRoot || !options.outputPath)) {
    throw new Error('Both --source-root and --out are required.');
  }
  return options;
}

export async function runCli(args = process.argv.slice(2)) {
  try {
    const options = parseArguments(args);
    if (options.help) {
      process.stdout.write('Usage: node generate-api-docs.mjs --source-root <workspace> --out <markdown-file> [--repo owner/name] [--ref commit-or-branch] [--check]\n');
      return 0;
    }
    const content = await generateApiIndex(options);
    const outputPath = resolve(options.outputPath);
    if (options.check) {
      const current = await readFile(outputPath, 'utf8');
      if (current !== content) throw new Error(`${outputPath} is stale; regenerate it from the selected source snapshot.`);
      process.stdout.write(`API documentation is current: ${outputPath}\n`);
      return 0;
    }
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, content, 'utf8');
    process.stdout.write(`Wrote ${outputPath}\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`API documentation generation failed: ${error.message}\n`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await runCli();
}
