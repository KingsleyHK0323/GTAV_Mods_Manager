// OpenAI-Codex
// OpenAI-Codex_Responsible: Website
// Native dialog calls are redirected to the fixture's fixed sample paths.

import { invoke } from './tauri-core.mjs';

export function open(options = {}) {
  return invoke('plugin:dialog|open', { options });
}

export function save(options = {}) {
  return invoke('plugin:dialog|save', { options });
}
