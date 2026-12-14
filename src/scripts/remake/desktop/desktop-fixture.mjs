// OpenAI-Codex_QA & Test Engineer
// Synthetic desktop IPC for UI reviews. No native bridge, files, provider or persistence.
// Only the sample picker tokens below are understood. No local paths are resolved.
const SP = 'legacy-sp', LP = 'legacy-lspdfr', FM = 'fivem-client';
const root = 'C:\\Sample\\Legacy';
const sample = name => 'C:\\Sample\\' + name;
const archive = sample('Skyline.zip');
const config = sample('Sample.ini');
const xml = sample('dlclist.xml');
const dll = sample('Studio.dll');
const clientRoot = sample('FiveM.app');
const vehiclePack = sample('dlc.rpf');
const conversionRoot = sample('Converted');
const profileFile = sample('Profile.json');
const sheetFile = sample('gtavmm-mods.xlsx');
const xmlCopy = sample('dlclist.edited.xml');
const sourceHash = '0'.repeat(64);
const dllLabels = ['Daylight','Close'];
const modeRoot = mode => mode === FM ? clientRoot : root;
const item = name => '<Item>dlcpacks:/' + name + '/</Item>';
const documentText = '<SMandatoryPacksData>\n<Paths>\n' + item('sunset') + '\n</Paths>\n</SMandatoryPacksData>';
const link = name => 'https://example.invalid/' + name;
const copy = value => JSON.parse(JSON.stringify(value));
function check(ok) {
  if (!ok) throw new Error('Unavailable in the offline sample.');
}
function text(value) {
  check(typeof value === 'string' && value.trim() && value.length <= 4096);
  return value.trim();
}
function url(value) {
  check(typeof value === 'string' && /^https:\/\/example\.invalid\/[a-z0-9_/-]+$/i.test(value));
  return value;
}
const optional = value => value == null ? null : text(value);
function row(rows, id) {
  const result = rows.find(r => r.id === id);
  check(result);
  return result;
}
function pick(options) {
  // The desktop wrapper identifies an open-folder request by its localized title.
  if (options?.directory) {
    const title = options.title;
    if (['Select your FiveM client folder', '選擇你的 FiveM 用戶端資料夾'].includes(title)) return clientRoot;
    if (['Select output folder', '選擇輸出資料夾'].includes(title)) return conversionRoot;
    if (!title || ['Choose your GTA V folder', '選擇您的 GTA V 資料夾'].includes(title)) return root;
    return null;
  }
  const exts = options?.filters?.[0]?.extensions ?? [];
  if (!exts.length) return sample('abc.txt');
  if (['Select a full backup .zip to restore', '選擇要還原的完整備份 .zip'].includes(options?.title)) return null;
  if (exts.includes('zip')) return archive;
  if (exts.includes('ini')) return config;
  if (exts.length === 1 && exts[0] === 'xml') return xml;
  if (exts.length === 1 && exts[0] === 'dll') return dll;
  if (exts.length === 1 && exts[0] === 'rpf') return vehiclePack;
  if (exts.length === 1 && exts[0] === 'json') return profileFile;
  return null;
}
function translatedCopy(language) {
  check(typeof language === 'string' && language.length <= 35 &&
    /^[a-z]{2,8}(-[a-z0-9]{1,8})*$/i.test(language));
  return sample('Studio.' + language + '.dll');
}
// Only synthetic destinations exist. Neither dialog resolves or opens a real file.
function saveToken(options) {
  const exts = options?.filters?.[0]?.extensions;
  check(Array.isArray(exts) && exts.length === 1 && typeof options.defaultPath === 'string');
  const name = options.defaultPath;
  if (exts[0] === 'json' && /^[^\\/:]+\.json$/i.test(name)) return profileFile;
  if (exts[0] === 'xlsx' && name === 'gtavmm-mods.xlsx') return sheetFile;
  if (exts[0] === 'xml' && name === xmlCopy) return xmlCopy;
  if (exts[0] === 'dll' && name.startsWith(sample('Studio.')) && name.endsWith('.dll')) {
    return translatedCopy(name.slice(sample('Studio.').length, -4));
  }
  return null;
}
function components(framework) {
  const labels = framework
    ? [['RagePluginHook', 'RAGE Plugin Hook'], ['LspdFirstResponse', 'LSPD First Response'], ['RageNativeUi', 'RAGENativeUI']]
    : [['ScriptHookV', 'Script Hook V'], ['ScriptHookVDotNet', 'Script Hook V .NET'], ['OpenIvOrOpenRpf', 'OpenIV / OpenRPF']];
  return labels.map(([component, display_name], index) => ({
    component, display_name, is_installed: index !== 2, official_download_url: link(component),
  }));
}
function analyze(original, draft) {
  // Limited to the sample Item syntax; this is not an XML parser.
  const parse = value => [...text(value).matchAll(/<Item>([^<>]+)<\/Item>/g)].map(m => m[1]);
  const before = parse(original), entries = parse(draft);
  const added = entries.filter(v => !before.includes(v));
  const removed = before.filter(v => !entries.includes(v));
  const duplicate_entries = [...new Set(entries.filter((v,i) => entries.indexOf(v) !== i))];
  const warnings = entries.length ? [] : ['No sample entries found.'];
  return { validation: { entries, duplicate_entries, warnings },
    diff: { added, removed, reordered: !added.length && !removed.length && before.join() !== entries.join() } };
}

export function createDesktopFixture({ language = 'en', theme = 'light', firstRun = true } = {}) {
  let tick = 0, nextId = 100;
  const now = () => new Date(Date.UTC(2026, 11, 14, 9, tick++)).toISOString();
  const settings = {
    language: text(language), theme: text(theme), default_auto_backup: true,
    game_install_path_override: firstRun ? null : root, fivem_client_path: null,
    terms_accepted_version: firstRun ? null : '2', onboarding_completed: !firstRun, backup_root_override: null,
  };
  const mods = [], history = [], bin = [], logs = [];
  const memberships = new Map();
  const samples = new Map([[config, '[Display]\nTheme=Day\n']]);
  let profileSample = {name:'Sample collection',mod_names:['Sunset Park','Missing sample']};
  let preview = null;
  function event(mod, event_type) {
    preview = null;
    const timestamp = now();
    history.unshift({ id: nextId++, installed_mod_id: mod.id, event_type, timestamp, success: true, error_message: null });
    logs.push(timestamp + ' INFO [sample] ' + event_type + ' #' + mod.id);
  }
  function addMod(id, name, mode, source_type, notes, category = null) {
    const mod = { id, name, source_type, install_path: modeRoot(mode), installed_at: now(), status: 'Active',
      notes, link: link('mod/' + id), mode, mode_inferred: false, category };
    mods.push(mod);
    event(mod, 'Install');
    return mod;
  }
  function recycle(mod) {
    check(mod.status !== 'Uninstalled');
    mod.status = 'Uninstalled';
    const deleted_at = now();
    bin.unshift({ id: nextId++, original_installed_mod_id: mod.id, deleted_at,
      expires_at: new Date(Date.parse(deleted_at) + 30 * 86400000).toISOString() });
    event(mod, 'Uninstall');
  }
  addMod(1, 'Sunset Park', SP, 'zip', 'Sample landscape pack.');
  addMod(2, 'Cloud Palette', SP, 'asi', 'Soft evening colors.');
  const disabled = addMod(3, 'Studio Camera', SP, 'dll', 'Archived camera preset.');
  disabled.status = 'Disabled';
  event(disabled, 'Disable');
  addMod(4, 'City Dispatch', LP, 'dll', 'Training scenario.', 'callout');
  addMod(5, 'Street Labels', LP, 'zip', 'Sample navigation overlay.', 'other');
  recycle(addMod(6, 'Old Sky', SP, 'zip', 'Previous theme.'));
  recycle(addMod(7, 'Radio Text', LP, 'dll', 'Previous captions.', 'other'));
  const profiles = [
    { id: 1, name: 'City tour', created_at: now(), is_active: true },
    { id: 2, name: 'Photo studio', created_at: now(), is_active: false },
  ];
  memberships.set(1, new Set([1, 2, 4, 5]));
  memberships.set(2, new Set([1, 2, 3, 4, 5]));
  const links = [{ id: 1, name: 'City guide', url: link('guide'), notes: 'Sample reference.', category: null, created_at: now() }];
  const prompts = [{ id: 1, name: 'UI labels', content: 'Keep labels short.', created_at: now(), updated_at: now() }];
  const members = id => {
    row(profiles, id);
    return memberships.get(id);
  };
  function requireTarget(a) {
    check(a.mode === SP || a.mode === LP || a.mode === FM);
    if (a.mode === FM) check(a.gamePath === clientRoot);
    else check((a.gamePath ?? settings.game_install_path_override) === root);
  }
  function inspect(a) {
    requireTarget(a);
    check(a.path === archive || a.path === dll);
    const role_required = a.path === dll && a.mode === LP;
    const role = a.role ?? null;
    check(role === null || (role_required && ['generalRph', 'callout'].includes(role)));
    const target = a.path === archive ? 'scripts\\Skyline.dll' :
      (a.mode !== LP ? 'scripts\\' : role === 'callout' ? 'Plugins\\LSPDFR\\' : 'Plugins\\') + 'Studio.dll';
    const source = a.path === archive ? 'Skyline.dll' : dll;
    const name = a.path === archive ? 'Skyline' : 'Studio';
    const owner = mods.find(m => m.name === name && m.mode === a.mode && m.status !== 'Uninstalled');
    return { mode: a.mode, game_root: modeRoot(a.mode), role_required, role,
      plan: { format: a.path === archive ? 'Zip' : 'ManagedDll', files: [{ source, target }] },
      conflicts: { protected_hits: [], foreign_conflicts: owner ? [
        { owner_mod_id: owner.id, owner_name: owner.name, path: target },
      ] : [], self_update: null } };
  }
  function dispatch(command, a) {
    if (a.mode != null) check(a.mode === SP || a.mode === LP || a.mode === FM);
    if (a.gamePath != null) check(a.gamePath === modeRoot(a.mode));
    const scoped = m => a.mode == null || m.mode === a.mode;
    const modFor = () => {
      const mod = row(mods, a.modId);
      check(scoped(mod));
      return mod;
    };
    switch (command) {
      case 'load_startup_state': return { theme: settings.theme, language: settings.language,
        terms_accepted: settings.terms_accepted_version === '2', onboarding_completed: settings.onboarding_completed };
      case 'load_user_settings': return settings;
      case 'load_fivem_client_path': return settings.fivem_client_path;
      case 'save_fivem_client_path':
        check(text(a.path) === clientRoot);
        settings.fivem_client_path = clientRoot;
        return clientRoot;
      case 'convert_vehicle_pack':
        check(a.dlcRpf === vehiclePack && a.outputDir === conversionRoot);
        return {data_files:['vehicles.meta','handling.meta'],stream_files:['sample.yft','sample.ytd'],
          skipped_files:['sample-notes.txt']};
      case 'accept_terms': settings.terms_accepted_version = '2'; return null;
      case 'detect_game':
      case 'validate_game_path':
        return command === 'validate_game_path' && a.path !== root ? { status: 'not_found' }
          : { status: 'found', install_path: root, edition: 'legacy' };
      case 'complete_onboarding':
        check(settings.terms_accepted_version && (a.gameInstallPathOverride == null || a.gameInstallPathOverride === root));
        if (a.gameInstallPathOverride) settings.game_install_path_override = root;
        settings.onboarding_completed = true;
        return null;
      case 'set_theme': check(['light','dark','system'].includes(a.theme)); settings.theme = a.theme; return null;
      case 'set_language': settings.language = text(a.language); return null;
      case 'update_user_settings': {
        check(Object.keys(a).every(k => ['defaultAutoBackup','gameInstallPathOverride'].includes(k)));
        check(a.defaultAutoBackup === undefined || a.defaultAutoBackup === false);
        const p = a.gameInstallPathOverride;
        if (p) {
          check(p.action === 'clear' || (p.action === 'set' && p.path === root));
          settings.game_install_path_override = p.action === 'clear' ? null : root;
          preview = null;
        }
        if (a.defaultAutoBackup === false) settings.default_auto_backup = false;
        return settings;
      }
      case 'ai_load_settings': return { enabled:false, provider:null, ollama_model:null, cloud_endpoint:null, cloud_model:null };
      case 'ai_has_provider_api_key': return false;
      case 'ai_disable': return null;
      case 'plugin:dialog|open': return pick(a.options);
      case 'plugin:dialog|save': return saveToken(a.options);
      case 'list_mods': return mods.filter(scoped);
      case 'export_mods_to_xlsx':
        check((a.mode === SP || a.mode === LP) && a.outputPath === sheetFile);
        samples.set(sheetFile, copy(mods.filter(scoped)));
        return null;
      case 'list_history': return history.filter(e => (a.modId == null || a.modId === e.installed_mod_id)
        && scoped(row(mods, e.installed_mod_id)));
      case 'search_mods': {
        const q = String(a.query ?? '').trim().toLowerCase();
        const rank = m => [m.name, m.notes, m.link].findIndex(v => v?.toLowerCase().includes(q));
        return q ? mods.filter(m => rank(m) >= 0).sort((x,y) => rank(x) - rank(y) || x.id - y.id)
          .map(({id,name,status,notes,link}) => ({id,name,status:status.toLowerCase(),notes,link})) : [];
      }
      case 'check_framework': check(a.mode === LP); requireTarget(a); return components(true);
      case 'check_components': check(a.mode === SP); requireTarget(a); return components(false);
      case 'list_manual_dlc_tasks':
        check(a.mode === SP || a.mode === LP);
        requireTarget(a);
        return [{ id:1, root_path:root, pack_name:'sunset', item_xml:item('sunset'), unresolved:false,
          ...(mods[0].status === 'Active'
            ? {operation:'install', recommendation:'check_present', owner_mod_ids:[1]}
            : {operation:'uninstall', recommendation:'check_removal', owner_mod_ids:[]}) }];
      case 'update_mod_details': {
        const notes = optional(a.notes), target = a.link == null ? null : url(a.link);
        Object.assign(modFor(), {notes, link:target});
        return null;
      }
      case 'check_mod_source_release': return {status:'unsupported_source'};
      case 'enable_mod': {
        const m = modFor();
        check(m.status === 'Disabled');
        m.status = 'Active';
        event(m,'Enable');
        return null;
      }
      case 'inspect_install_preview':
        preview = null;
        preview = inspect(a);
        return preview;
      case 'scan_mod_path': return {Unavailable:{reason:'Offline sample. No scan performed.'}};
      case 'install_mod': {
        const next = inspect(a);
        check(preview && JSON.stringify(next) === JSON.stringify(preview) && a.expectedGameRoot === next.game_root);
        check(!next.role_required || next.role);
        if (next.conflicts.foreign_conflicts.length && a.overrideForeignConflicts !== true)
          return {RequiresOverride:next.conflicts};
        const m = addMod(nextId++, a.path === archive ? 'Skyline' : 'Studio', a.mode,
          a.path === archive ? 'zip' : 'dll', 'In-memory sample.', next.role === 'callout' ? 'callout' : null);
        preview = null;
        return {Success:{installed_mod_id:m.id, files_written:1}};
      }
      case 'reinstall_mod': {
        const m = modFor();
        check(a.mode && m.status === 'Active' && a.newSourcePath === archive);
        requireTarget(a);
        m.installed_at = now();
        m.source_type = 'zip';
        event(m,'Install');
        return {Success:{installed_mod_id:m.id, files_written:1}};
      }
      case 'uninstall_mod': {
        const m = modFor();
        requireTarget(a);
        recycle(m);
        return null;
      }
      case 'list_recycle_bin': return bin.filter(b => scoped(row(mods,b.original_installed_mod_id)));
      case 'sweep_expired_recycle_bin': return 0;
      case 'restore_recycle_bin_entry': {
        const entry = row(bin,a.entryId);
        const m = row(mods,entry.original_installed_mod_id);
        check(scoped(m) && m.status === 'Uninstalled');
        m.status = 'Active';
        bin.splice(bin.indexOf(entry),1);
        event(m,'Restore');
        return null;
      }
      case 'profile_list': return profiles;
      case 'profile_mod_ids': return [...members(a.profileId)].sort((x,y) => x-y);
      case 'profile_export': {
        check(a.outputPath === profileFile);
        const profile = row(profiles,a.profileId);
        profileSample = {name:profile.name,mod_names:[...members(profile.id)].map(id => row(mods,id).name)};
        return null;
      }
      case 'profile_import': {
        check(a.inputPath === profileFile);
        const profile_id = dispatch('profile_create',{name:profileSample.name});
        const matched = [], not_found_locally = [];
        for (const name of profileSample.mod_names) {
          const m = mods.find(mod => mod.name === name && mod.status !== 'Uninstalled');
          if (m) { members(profile_id).add(m.id); matched.push(name); }
          else not_found_locally.push(name);
        }
        return {profile_id,matched,not_found_locally};
      }
      case 'profile_create': {
        const name = text(a.name);
        check(!profiles.some(p => p.name === name));
        const id = nextId++;
        profiles.push({id,name,created_at:now(),is_active:false});
        memberships.set(id,new Set());
        return id;
      }
      case 'profile_delete': {
        const p = row(profiles,a.profileId);
        profiles.splice(profiles.indexOf(p),1);
        memberships.delete(p.id);
        return null;
      }
      case 'profile_add_mod': {
        const m = modFor();
        check(m.status !== 'Uninstalled');
        members(a.profileId).add(m.id);
        return null;
      }
      case 'profile_remove_mod': members(a.profileId).delete(modFor().id); return null;
      case 'profile_switch': {
        const ids = members(a.profileId);
        // The UI compares this Tauri error as a string, not an Error instance.
        const other = [...memberships.values()].filter(group => group !== ids);
        if (mods.some(m => m.status === 'Active' && !ids.has(m.id) && other.some(group => group.has(m.id))))
          throw 'GTAVMM_PROFILE_MOD_DISABLING_UNAVAILABLE';
        const enabled = [];
        for (const m of mods) if (ids.has(m.id) && m.status === 'Disabled') {
          enabled.push(m.id);
          m.status = 'Active';
          event(m,'Enable');
        }
        for (const p of profiles) p.is_active = p.id === a.profileId;
        return {enabled,disabled:[]};
      }
      case 'list_saved_links': return links;
      case 'list_prompt_templates': return prompts;
      case 'delete_saved_link':
      case 'delete_prompt_template': {
        const rows = command === 'delete_saved_link' ? links : prompts;
        rows.splice(rows.indexOf(row(rows,a.id)),1);
        return null;
      }
      case 'add_saved_link':
      case 'update_saved_link':
      case 'add_prompt_template':
      case 'update_prompt_template': {
        const saved = command.endsWith('saved_link');
        const rows = saved ? links : prompts;
        const fields = saved ? {name:text(a.name),url:url(a.url),notes:optional(a.notes),category:null}
          : {name:text(a.name),content:text(a.content),updated_at:now()};
        if (command.startsWith('update')) {
          Object.assign(row(rows,a.id),fields);
          return null;
        }
        const id = nextId++;
        rows.unshift({id,created_at:now(),...fields});
        return id;
      }
      case 'app_log_path': return sample('logs\\app.log');
      case 'app_log_last_cleanup': return null;
      case 'read_app_log': return logs.slice(-Math.max(1,a.maxLines ?? 500));
      case 'clear_app_log': logs.length = 0; return null;
      case 'read_text_file':
        check((a.path === config || a.path === xmlCopy) && samples.has(a.path));
        return samples.get(a.path);
      case 'write_text_file':
        check(a.path === config && typeof a.content === 'string' && a.content.length <= 4096);
        samples.set(config,a.content);
        return null;
      case 'compute_file_hashes':
        check(a.path === sample('abc.txt'));
        // Published test vectors for the literal three bytes "abc".
        return {md5:'900150983cd24fb0d6963f7d28e17f72',sha1:'a9993e364706816aba3e25717850c26c9cd0d89d',
          sha256:'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'};
      case 'read_dlclist_document':
        check(a.path === xml);
        return {source_path:xml,source_hash:sourceHash,content:documentText,validation:analyze(documentText,documentText).validation};
      case 'validate_dlclist_draft': check(a.original === documentText); return analyze(a.original,a.draft);
      case 'save_dlclist_copy':
        check(a.sourcePath === xml && a.expectedSourceHash === sourceHash && a.outputPath === xmlCopy && !samples.has(xmlCopy));
        check(analyze(documentText,a.content).validation.entries.length > 0);
        samples.set(xmlCopy,a.content);
        return xmlCopy;
      case 'inspect_dll':
        check(a.dllPath === dll);
        return {source_sha256:sourceHash,total_strings:3,excluded_technical:1,
          translatable:dllLabels.map((text,index) => ({index,text}))};
      case 'patch_dll_translations': {
        check(a.dllPath === dll && a.expectedSha256 === sourceHash);
        const output_path = translatedCopy(a.targetLanguage);
        check((a.outputPath == null || a.outputPath === output_path) && !samples.has(output_path));
        check(Array.isArray(a.translations) && a.translations.length === dllLabels.length &&
          dllLabels.every((_,i) => typeof a.translations[i] === 'string' && a.translations[i].length <= 4096));
        const changed = dllLabels.filter((label,i) => a.translations[i] !== label).length;
        // Store only display strings. The sample never loads or modifies binary data.
        samples.set(output_path,[...a.translations]);
        return {output_path,strings_translated:changed,call_sites_patched:changed,skipped:[]};
      }
      default: throw new Error('Command unavailable in the offline sample.');
    }
  }
  // Never expose mutable backing rows to callers.
  return {invoke: async (command, args = {}) => copy(dispatch(command, args ?? {}))};
}
