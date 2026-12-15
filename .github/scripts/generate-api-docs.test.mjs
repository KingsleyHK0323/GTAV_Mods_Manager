// OpenAI-Codex

import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { generateApiIndex, isWithin, normalizeGeneratedMarkdown, renderMarkdown, scanPublicRoot } from './generate-api-docs.mjs';

const FIXTURE_ROOT = fileURLToPath(new URL('./fixtures/api-docs/minimal-core/', import.meta.url));
const MISSING_MODULE_ROOT = fileURLToPath(new URL('./fixtures/api-docs/missing-module/', import.meta.url));

test('renders Git-clean Markdown with one final newline and no trailing whitespace', () => {
  const markdown = renderMarkdown({ crateSummary: 'Summary.  \r\nSecond line.\t\n', modules: [], reexports: [] });
  assert.doesNotMatch(markdown, /[ \t]+$/m);
  assert.doesNotMatch(markdown, /\r/);
  assert.match(markdown, /[^\n]\n$/);
  assert.equal(normalizeGeneratedMarkdown(markdown), markdown);
  assert.equal(normalizeGeneratedMarkdown('text \t\r\n\r\n'), 'text\n');
});

test('escapes existing backslashes before pipes in Markdown table cells', () => {
  const slash = String.fromCharCode(92);
  for (const count of [0, 1, 2, 3]) {
    const summary = 'prefix ' + slash.repeat(count) + '| suffix' + slash;
    const markdown = renderMarkdown({
      crateSummary: 'Core.',
      modules: [{ name: 'example', doc: summary, line: 1, sourcePath: 'example.rs', conditions: [] }],
      reexports: [],
    });
    const row = markdown.split('\n').find(line => line.includes('gtavmm_core::example'));
    const escaped = 'prefix ' + slash.repeat(count * 2 + 1) + '| suffix' + slash.repeat(2);
    assert.ok(row.includes(' | ' + escaped + ' | '));
  }
});

test('indexes only direct crate-root public modules and re-exports', () => {
  const surface = scanPublicRoot(`
//! Core crate summary.
//!
//! Additional crate notes.

/// A visible module.
pub mod visible;

#[cfg(feature = "optional-api")]
pub mod optional;

#[doc(hidden)]
pub mod hidden_docs;

#[cfg(all(test, feature = "fixtures"))]
pub mod test_only;

  #[cfg(all(not(test), windows))]
  pub mod production_windows;

  #[cfg(feature = "test-support")]
  pub mod named_test_support;

mod private;
pub(crate) use private::Internal;
pub use error::CoreError as PublicError;
`);

  assert.equal(surface.crateSummary, 'Core crate summary.');
  assert.deepEqual(surface.modules.map((item) => item.name), [
    'visible',
    'optional',
    'production_windows',
    'named_test_support',
  ]);
  assert.deepEqual(surface.modules[0].doc, 'A visible module.');
  assert.deepEqual(surface.modules[1].conditions, ['cfg(feature = "optional-api")']);
  assert.deepEqual(surface.modules[2].conditions, ['cfg(all(not(test), windows))']);
  assert.deepEqual(surface.modules[3].conditions, ['cfg(feature = "test-support")']);
  assert.deepEqual(surface.reexports.map((item) => item.name), ['PublicError']);
  assert.equal(surface.reexports[0].expression, 'error::CoreError as PublicError');
});

test('does not treat exports inside private or test scopes as crate-root exports', () => {
  const surface = scanPublicRoot(`
//! Crate docs.
mod private_scope {
    pub use private_impl::LeakedUse;
    pub mod leaked_module;
}

#[cfg(test)]
mod tests {
    pub use internal::TestOnly;
    pub mod test_support;
}

const BRACE_TEXT: &str = "{";
fn local_helper() {
    pub use internal::FunctionScope;
}

pub mod visible;
`);

  assert.deepEqual(surface.modules.map((item) => item.name), ['visible']);
  assert.deepEqual(surface.reexports, []);
});

test('ignores braces in comments, strings, raw strings, and character literals', () => {
  const surface = scanPublicRoot(`
//! Crate docs.
/* A comment containing { pub use hidden::Item; } */
const STRING_BRACES: &str = r#"{ not a Rust scope }"#;
const CHAR_BRACE: char = '}';
pub mod visible;
`);

  assert.deepEqual(surface.modules.map((item) => item.name), ['visible']);
});

test('fails closed for public root syntax it cannot prove safe', () => {
  assert.throws(
    () => scanPublicRoot('pub mod inline { pub use hidden::Item; }'),
    /Unsupported public module declaration/,
  );
  assert.throws(
    () => scanPublicRoot('pub use crate::internal::{\n    Visible, Hidden\n};'),
    /Unsupported public re-export declaration/,
  );
  assert.throws(
    () => scanPublicRoot('#[cfg_attr(feature = "dynamic", cfg(test))]\npub mod dynamic;'),
    /Unsupported cfg_attr/,
  );
  assert.throws(
    () => scanPublicRoot('#[cfg(all(test, feature = ))]\npub mod malformed;'),
    /Unsupported cfg predicate/,
  );
});

test('accepts only paths contained by a trusted root', () => {
  const root = resolve('candidate-workspace');
  assert.equal(isWithin(root, resolve(root, 'crates/gtavmm-core/src/lib.rs')), true);
  assert.equal(isWithin(root, resolve('outside-workspace/crates/gtavmm-core/src/lib.rs')), false);
});

test('generates linked module and re-export documentation from the in-repository source fixture', async () => {
  const markdown = await generateApiIndex({ sourceRoot: FIXTURE_ROOT, repository: 'owner/repo', ref: 'deadbeef' });
  assert.match(markdown, /Core overview\./);
  assert.match(markdown, /gtavmm_core::errors/);
  assert.match(markdown, /Error types exposed by the core crate\./);
  assert.match(markdown, /gtavmm_core::CoreError/);
  assert.match(markdown, /blob\/deadbeef\/crates\/gtavmm-core\/src\/lib\.rs#L4/);
  assert.doesNotMatch(markdown, /gtavmm_core::private|Internal/);
});

test('stops when an exported module has no unambiguous source file', async () => {
  await assert.rejects(
    generateApiIndex({ sourceRoot: MISSING_MODULE_ROOT }),
    /Public module missing was not found/,
  );
});

test('resolves public module source paths from the selected crate root', async () => {
  const markdown = await generateApiIndex({ sourceRoot: FIXTURE_ROOT, repository: 'owner/repo', ref: 'deadbeef' });
  assert.match(markdown, /Error types exposed by the core crate\./);
  assert.match(markdown, /blob\/deadbeef\/crates\/gtavmm-core\/src\/errors\.rs#L1/);
});
