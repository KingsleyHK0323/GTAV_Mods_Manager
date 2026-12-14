// OpenAI-Codex_QA & Test Engineer
// OpenAI-Codex_Responsible: Website
// Run directly with node desktop-fixture.test.mjs. No test framework or native APIs.
import assert from 'node:assert/strict';
import { createDesktopFixture } from '../src/scripts/remake/desktop/desktop-fixture.mjs';

const sp = 'legacy-sp', lp = 'legacy-lspdfr', fm = 'fivem-client';
const { invoke } = createDesktopFixture();
const picker = (...extensions) => invoke('plugin:dialog|open', { options:{filters:[{extensions}]} });
const folder = title => invoke('plugin:dialog|open',{options:{directory:true,multiple:false,title}});
const save = (defaultPath,extension) => invoke('plugin:dialog|save',
  {options:{defaultPath,filters:[{name:'Files',extensions:[extension]}]}});
const startup = () => invoke('load_startup_state');
const mods = mode => invoke('list_mods',{mode});
const history = (mode,modId=null) => invoke('list_history',{mode,modId});
const rejected = (cmd,args) => assert.rejects(invoke(cmd,args), /offline sample/);
assert.deepEqual(await startup(), {language:'en',theme:'light',terms_accepted:false,onboarding_completed:false});
await rejected('complete_onboarding');
await invoke('accept_terms');
assert.equal((await startup()).onboarding_completed,false);
const detection = await invoke('detect_game');
assert.equal(detection.edition,'legacy');
const root = await invoke('plugin:dialog|open',{options:{directory:true}});
assert.deepEqual(await invoke('validate_game_path',{path:root}),detection);
assert.deepEqual(await invoke('validate_game_path',{path:'other'}),{status:'not_found'});
await invoke('complete_onboarding',{gameInstallPathOverride:root});
await invoke('set_theme',{theme:'dark'});
await invoke('set_language',{language:'zh-TW'});
assert.deepEqual(await startup(), {language:'zh-TW',theme:'dark',terms_accepted:true,onboarding_completed:true});
assert.equal((await invoke('load_user_settings')).terms_accepted_version,'2');
assert.equal((await invoke('update_user_settings',{gameInstallPathOverride:{action:'clear'}})).game_install_path_override,null);
await rejected('check_components',{mode:sp,gamePath:null});
await rejected('inspect_install_preview',{mode:lp,path:await picker('zip'),gamePath:null});
await rejected('update_user_settings',{gameInstallPathOverride:{action:'set',path:'other'}});
assert.equal((await invoke('update_user_settings',{gameInstallPathOverride:{action:'set',path:root}})).game_install_path_override,root);
assert.equal((await invoke('update_user_settings',{defaultAutoBackup:false})).default_auto_backup,false);
await rejected('update_user_settings',{defaultAutoBackup:true});
await rejected('update_user_settings',{backupRootOverride:{action:'set',path:root}});

for (const mode of [sp,lp]) {
  const rows = await mods(mode);
  assert.ok(rows.some(m => m.status === 'Active'));
  assert.ok(rows.every(m => m.mode === mode));
  const events = await history(mode);
  assert.ok(events.length && events.every(e => rows.some(m => m.id === e.installed_mod_id)));
  assert.equal((await invoke(mode === sp ? 'check_components':'check_framework',{mode})).length,3);
  assert.equal((await invoke('list_manual_dlc_tasks',{mode}))[0].recommendation,'check_present');
  rows[0].name = 'mutated';
  assert.notEqual((await mods(mode))[0].name,'mutated');
}
assert.equal((await mods()).length,(await mods(sp)).length+(await mods(lp)).length);
assert.deepEqual(await invoke('search_mods',{query:'   '}),[]);
assert.deepEqual(await invoke('search_mods',{query:'not-in-the-sample'}),[]);
assert.equal((await invoke('search_mods',{query:'SUNSET'}))[0].status,'active');
await invoke('update_mod_details',{modId:1,notes:'new label',link:null});
assert.equal((await invoke('search_mods',{query:'new label'}))[0].id,1);
await rejected('update_mod_details',{modId:1,link:'javascript:void(0)'});
await rejected('uninstall_mod',{mode:lp,modId:1});
await invoke('enable_mod',{modId:3});
assert.equal((await history(sp,3))[0].event_type,'Enable');

const path = await picker('asi','dll','xml','zip','7z','rar');
const input = {mode:sp,gamePath:null,path,role:null};
await rejected('install_mod',{...input,expectedGameRoot:root});
const preview = await invoke('inspect_install_preview',input);
assert.equal(preview.plan.format,'Zip');
assert.ok((await invoke('scan_mod_path',{path})).Unavailable);
await rejected('install_mod',{...input,expectedGameRoot:'other'});
const install = {...input,expectedGameRoot:preview.game_root,overrideForeignConflicts:false};
const {Success} = await invoke('install_mod',install);
const modId = Success.installed_mod_id;
assert.equal(Success.files_written,preview.plan.files.length);
await rejected('install_mod',install);
await invoke('inspect_install_preview',input);
assert.equal((await invoke('install_mod',install)).RequiresOverride.foreign_conflicts[0].owner_mod_id,modId);
await invoke('reinstall_mod',{modId,mode:sp,newSourcePath:path,versionLabel:'sample'});
await invoke('uninstall_mod',{modId,mode:sp});
const [entry] = await invoke('list_recycle_bin',{mode:sp});
assert.equal(entry.original_installed_mod_id,modId);
assert.equal(await invoke('sweep_expired_recycle_bin'),0);
await invoke('restore_recycle_bin_entry',{entryId:entry.id,gamePath:null});
await rejected('restore_recycle_bin_entry',{entryId:entry.id});
assert.deepEqual((await history(sp,modId)).map(e => e.event_type),['Restore','Uninstall','Install','Install']);
await rejected('install_mod',install);
const dllPath = await picker('dll');
const managed = {path:dllPath,mode:lp,role:null};
assert.equal((await invoke('inspect_install_preview',managed)).role_required,true);
await rejected('install_mod',{...managed,expectedGameRoot:root});
managed.role='callout';
await invoke('inspect_install_preview',managed);
await invoke('install_mod',{...managed,expectedGameRoot:root});
assert.equal((await mods(lp)).at(-1).category,'callout');

// The client starts unconfigured and empty. No game or server paths are interchangeable.
assert.equal(await invoke('load_fivem_client_path'),null);
assert.deepEqual(await mods(fm),[]);
assert.deepEqual(await history(fm),[]);
assert.deepEqual(await invoke('list_recycle_bin',{mode:fm}),[]);
const client = await folder('Select your FiveM client folder');
assert.equal(client,'C:\\Sample\\FiveM.app');
assert.equal(await folder('選擇你的 FiveM 用戶端資料夾'),client);
assert.equal(await folder('Choose your GTA V folder'),root);
assert.equal(await folder('選擇您的 GTA V 資料夾'),root);
assert.equal(await folder('Choose a backup folder'),null);
assert.equal(await folder('Select resources\\ folder'),null);
assert.equal(await picker('cfg'),null);
await rejected('save_fivem_client_path',{path:root});
await rejected('save_fivem_client_path',{path:'C:\\Other'});
assert.equal(await invoke('save_fivem_client_path',{path:' '+client+' '}),client);
assert.equal(await invoke('load_fivem_client_path'),client);
assert.equal((await invoke('load_user_settings')).fivem_client_path,client);
assert.equal((await invoke('load_user_settings')).game_install_path_override,root);
await rejected('list_manual_dlc_tasks',{mode:fm});
const fmInput = {mode:fm,gamePath:client,path,role:null};
await rejected('inspect_install_preview',{...fmInput,gamePath:root});
await rejected('inspect_install_preview',{...fmInput,gamePath:null});
await rejected('inspect_install_preview',{...fmInput,mode:sp});
const fmPreview = await invoke('inspect_install_preview',fmInput);
assert.equal(fmPreview.game_root,client);
assert.equal(fmPreview.mode,fm);
assert.equal(fmPreview.role_required,false);
assert.deepEqual(fmPreview.conflicts.foreign_conflicts,[]);
await rejected('install_mod',{...fmInput,expectedGameRoot:root});
const fmInstall = await invoke('install_mod',{...fmInput,name:null,overrideForeignConflicts:false,expectedGameRoot:client});
const fmId = fmInstall.Success.installed_mod_id;
const fmRow = (await mods(fm))[0];
assert.equal(fmRow.id,fmId);
assert.equal(fmRow.install_path,client);
assert.equal(fmRow.mode,fm);
assert.equal((await mods()).length,(await mods(sp)).length+(await mods(lp)).length+1);
const fmAction = {modId:fmId,mode:fm,gamePath:client};
await rejected('reinstall_mod',{...fmAction,gamePath:null,newSourcePath:path});
await invoke('reinstall_mod',{...fmAction,newSourcePath:path,versionLabel:'sample'});
await rejected('uninstall_mod',{...fmAction,gamePath:root});
await rejected('uninstall_mod',{modId:fmId});
await invoke('uninstall_mod',fmAction);
const [fmEntry] = await invoke('list_recycle_bin',{mode:fm});
assert.equal(fmEntry.original_installed_mod_id,fmId);
assert.ok(!(await invoke('list_recycle_bin',{mode:sp})).some(e => e.id === fmEntry.id));
await invoke('restore_recycle_bin_entry',{entryId:fmEntry.id,gamePath:null});
assert.deepEqual(await invoke('list_recycle_bin',{mode:fm}),[]);
assert.deepEqual((await history(fm,fmId)).map(e => e.event_type),['Restore','Uninstall','Install','Install']);
assert.equal((await mods(fm))[0].status,'Active');
// Newly installed, unassigned mods stay active when switching to a complete profile.
assert.deepEqual(await invoke('profile_switch',{profileId:2}),{enabled:[],disabled:[]});
assert.equal((await mods(fm))[0].status,'Active');

const dlcRpf = await picker('rpf'), outputDir = await folder('Select output folder');
assert.equal(dlcRpf,'C:\\Sample\\dlc.rpf');
assert.equal(outputDir,'C:\\Sample\\Converted');
assert.equal(await folder('選擇輸出資料夾'),outputDir);
await rejected('convert_vehicle_pack',{dlcRpf,outputDir:client});
await rejected('convert_vehicle_pack',{dlcRpf:path,outputDir});
const report = await invoke('convert_vehicle_pack',{dlcRpf,outputDir});
assert.deepEqual(report,{data_files:['vehicles.meta','handling.meta'],stream_files:['sample.yft','sample.ytd'],
  skipped_files:['sample-notes.txt']});
report.stream_files.length = 0;
assert.equal((await invoke('convert_vehicle_pack',{dlcRpf,outputDir})).stream_files.length,2);

const {invoke: fresh} = createDesktopFixture({firstRun:false,theme:'system',language:'zh-TW'});
assert.equal(await fresh('load_fivem_client_path'),null);
assert.deepEqual(await fresh('list_mods',{mode:fm}),[]);
assert.deepEqual(await fresh('load_startup_state'),{theme:'system',language:'zh-TW',terms_accepted:true,onboarding_completed:true});
assert.deepEqual(await fresh('profile_switch',{profileId:2}),{enabled:[3],disabled:[]});
await assert.rejects(fresh('profile_switch',{profileId:1}), e => e === 'GTAVMM_PROFILE_MOD_DISABLING_UNAVAILABLE');
assert.equal((await fresh('profile_list')).find(p => p.is_active).id,2);
const profileId = await fresh('profile_create',{name:'Test'});
await fresh('profile_add_mod',{profileId,modId:1});
assert.deepEqual(await fresh('profile_mod_ids',{profileId}),[1]);
await fresh('profile_remove_mod',{profileId,modId:1});
await fresh('profile_delete',{profileId});
assert.equal((await fresh('profile_list')).length,2);
const inputPath = await picker('json');
const imported = await invoke('profile_import',{inputPath});
assert.deepEqual(imported.matched,['Sunset Park']);
assert.deepEqual(imported.not_found_locally,['Missing sample']);
assert.deepEqual(await invoke('profile_mod_ids',{profileId:imported.profile_id}),[1]);
const profileOutput = await save('Sample collection.json','json');
assert.equal(profileOutput,inputPath);
await invoke('profile_export',{profileId:imported.profile_id,outputPath:profileOutput});
await invoke('profile_delete',{profileId:imported.profile_id});
assert.deepEqual((await invoke('profile_import',{inputPath})).not_found_locally,[]);
await rejected('profile_import',{inputPath:'other'});
await rejected('profile_export',{profileId:1,outputPath:'other'});
const sheet = await save('gtavmm-mods.xlsx','xlsx');
assert.equal(await invoke('export_mods_to_xlsx',{mode:sp,outputPath:sheet}),null);
await rejected('export_mods_to_xlsx',{mode:fm,outputPath:sheet});
assert.equal(await save('other.xlsx','xlsx'),null);
assert.equal(await save('C:\\Other\\Profile.json','json'),null);
await rejected('read_text_file',{path:sheet});

for (const [kind, fields] of [['saved_link',{url:'https://example.invalid/test'}],['prompt_template',{content:'Short labels'}]]) {
  const id = await invoke('add_'+kind,{...fields,name:'Test'});
  await invoke('update_'+kind,{...fields,name:'Updated',id});
  const rows = () => invoke('list_'+kind+'s');
  assert.equal((await rows()).find(x => x.id === id).name,'Updated');
  await invoke('delete_'+kind,{id});
  assert.ok(!(await rows()).some(x => x.id === id));
}
assert.equal((await invoke('read_app_log',{maxLines:2})).length,2);
await invoke('clear_app_log');
assert.deepEqual(await invoke('read_app_log'),[]);
assert.ok((await fresh('read_app_log')).length);
const config = await picker('ini','xml','json');
assert.match(await invoke('read_text_file',{path:config}),/Theme=Day/);
const edited = '[Display]\nTheme=Night\n';
await invoke('write_text_file',{path:config,content:edited});
assert.equal(await invoke('read_text_file',{path:config}),edited);
assert.match(await fresh('read_text_file',{path:config}),/Theme=Day/);
await rejected('write_text_file',{path:'other',content:edited});
await rejected('write_text_file',{path:config,content:'x'.repeat(4097)});
assert.equal((await invoke('compute_file_hashes',{path:await picker()})).sha256.length,64);
const inspection = await invoke('inspect_dll',{dllPath});
assert.equal(inspection.translatable.length,2);
const dllOutput = await save('C:\\Sample\\Studio.zh-TW.dll','dll');
assert.equal(dllOutput,'C:\\Sample\\Studio.zh-TW.dll');
const translation = {dllPath,targetLanguage:'zh-TW',expectedSha256:inspection.source_sha256,
  translations:['日光','Close'],outputPath:dllOutput};
await rejected('patch_dll_translations',{...translation,outputPath:dllPath});
await rejected('patch_dll_translations',{...translation,expectedSha256:'stale'});
await rejected('patch_dll_translations',{...translation,targetLanguage:'../other',outputPath:null});
assert.deepEqual(await invoke('patch_dll_translations',translation),
  {output_path:dllOutput,strings_translated:1,call_sites_patched:1,skipped:[]});
await rejected('patch_dll_translations',translation);
assert.deepEqual(await invoke('inspect_dll',{dllPath}),inspection);
assert.equal((await fresh('patch_dll_translations',{...translation,outputPath:null})).output_path,dllOutput);
const doc = await invoke('read_dlclist_document',{path:await picker('xml')});
const analysis = await invoke('validate_dlclist_draft',{original:doc.content,draft:doc.content.replace('sunset','rain')});
assert.deepEqual(analysis.diff,{added:['dlcpacks:/rain/'],removed:['dlcpacks:/sunset/'],reordered:false});
const xmlOutput = await save(doc.source_path.replace(/\.xml$/,'.edited.xml'),'xml');
const xmlSave = {sourcePath:doc.source_path,expectedSourceHash:doc.source_hash,outputPath:xmlOutput,
  content:doc.content.replace('sunset','rain')};
await rejected('save_dlclist_copy',{...xmlSave,expectedSourceHash:'stale'});
await rejected('save_dlclist_copy',{...xmlSave,outputPath:doc.source_path});
assert.equal(await invoke('save_dlclist_copy',xmlSave),xmlOutput);
assert.equal(await invoke('read_text_file',{path:xmlOutput}),xmlSave.content);
assert.deepEqual(await invoke('read_dlclist_document',{path:doc.source_path}),doc);
await rejected('save_dlclist_copy',xmlSave);
await assert.rejects(fresh('read_text_file',{path:xmlOutput}),/offline sample/);
for (const mode of ['enhanced-sp','enhanced-lspdfr','fivem-server','fivem-converter','unknown']) {
  for (const command of ['list_mods','list_history','list_recycle_bin','inspect_install_preview']) {
    await rejected(command,{mode,path});
  }
}
for (const command of ['disable_mod','set_mod_mode','set_mod_category','create_full_backup','list_full_backups',
  'restore_full_backup','profile_import','profile_export','export_mods_to_xlsx','plugin:dialog|save',
  'write_text_file','save_dlclist_copy','patch_dll_translations','check_for_update','ai_set_provider_api_key',
  'ai_enable','ai_diagnose','translate_dll_draft','prepare_dlclist_ai','suggest_dlclist_ai',
  'generate_config_translation_draft','fivem_resolve_load_order','fivem_apply_load_order',
  'plugin:clipboard-manager|write_text','plugin:opener|open_url','constructor','unknown']) await rejected(command);
assert.equal((await invoke('ai_load_settings')).enabled,false);
assert.equal(await invoke('ai_has_provider_api_key',{provider:'offline'}),false);
await rejected('read_text_file',{path:'other'});
console.log('Desktop fixture offline checks passed.');
