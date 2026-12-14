#!/usr/bin/env node
// OpenAI-Codex_Release & DevOps Manager
import { executeCli } from '../lib/release-assets.mjs';

try {
  console.log(await executeCli(process.argv.slice(2)));
} catch (error) {
  console.error('gtavmm-release-assets: ' + error.message);
  process.exitCode = 1;
}
