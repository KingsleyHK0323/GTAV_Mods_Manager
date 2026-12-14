// OpenAI-Codex
import assert from 'node:assert/strict';
import {
  classifyGeneralIssueBody,
  detectFormTitle,
  hasMeaningfulAnswer,
  inspectIssue,
  parseFormSections,
  planIntake,
  reminderMarker,
  needsInfoManagedMarker,
} from './issue-intake.mjs';
import { readFileSync } from 'node:fs';

let checks = 0;
function check(name, callback) {
  callback();
  checks++;
  console.log(`ok ${checks} - ${name}`);
}

function form(name) {
  const yaml = readFileSync(new URL('../ISSUE_TEMPLATE/' + name + '.yml', import.meta.url), 'utf8');
  const fields = [...yaml.matchAll(/^      label: (.+)$/gm)].map(match => match[1].trim());
  assert.equal(fields.length, [...yaml.matchAll(/^      required: true\s*$/gm)].length);
  return { title: /^title: "(.+)"$/m.exec(yaml)[1] + 'Example', fields };
}

const bug = form('bug');
const feature = form('feature');
const bot = { login: 'github-actions[bot]', type: 'Bot' };
function render(fields, answers) {
  return fields.map((field, index) => `### ${field}\n\n${answers[index] ?? ''}`).join('\n\n');
}
function issue(title, body, labels = []) {
  return { state: 'open', title, body, labels };
}
function managedReminder(body) {
  return { id: 81, user: bot, body };
}

check('the checked-in Issue forms match the title and required-field contract', () => {
  assert.equal(detectFormTitle(bug.title), 'bug');
  assert.equal(detectFormTitle(feature.title), 'enhancement');
  for (const [item, label] of [[bug, 'bug'], [feature, 'enhancement']]) {
    const body = render(item.fields, item.fields.map(() => 'Answer'));
    assert.deepEqual(inspectIssue(item.title, body), { label, missing: [] });
    assert.deepEqual(inspectIssue('Edited title', body.replaceAll('\n', '\r\n')), { label, missing: [] });
  }
});

check('inline code and valid fenced code are meaningful field answers', () => {
  const body = render(bug.fields, [
    '`1.0 / Win11`',
    'Open Settings, then choose Mods.',
    '```text\nWindow error 0x80070005\n```',
  ]);
  assert.deepEqual(inspectIssue(bug.title, body), { label: 'bug', missing: [] });
  assert.equal(hasMeaningfulAnswer(['`1.0 / Win11`']), true);
  assert.equal(hasMeaningfulAnswer(['Window error 0x80070005']), true);
});

check('code and quoted fake headings cannot create form fields', () => {
  const body = [
    '> ### App version and Windows version',
    '> 1.0 / Win11',
    '    ### Steps to reproduce',
    '    Open Settings',
    '```md\n### Expected and actual behavior\nWindow error\n```',
    '<!--\n### Problem to solve\n--> ',
  ].join('\n');
  assert.equal(parseFormSections(body).size, 0);
  assert.equal(inspectIssue('Question', body), null);
  assert.deepEqual(inspectIssue(bug.title, body).missing, bug.fields);
});

check('a real code block answer counts, but code fence delimiters alone do not', () => {
  const sections = parseFormSections(render(bug.fields, [
    '`1.0 / Win11`', 'Open Settings', '```text\nWindow error\n```',
  ]));
  assert.equal(hasMeaningfulAnswer(sections.get(bug.fields[2])), true);
  assert.equal(hasMeaningfulAnswer(['```text', '```']), false);
});

check('blank, whitespace, and the form placeholder stay incomplete', () => {
  const body = render(bug.fields, [' ', '_No response_', '`_No response_`']);
  assert.deepEqual(inspectIssue(bug.title, body).missing, bug.fields);
  assert.equal(hasMeaningfulAnswer([]), false);
  assert.equal(hasMeaningfulAnswer(['   ']), false);
  assert.equal(hasMeaningfulAnswer(['_No response_']), false);
});

check('HTML comments cannot supply headings or field answers', () => {
  const body = [
    '<!-- ### App version and Windows version -->',
    '1.0 / Win11',
    '### Steps to reproduce',
    '<!-- Open Settings -->',
    '### Expected and actual behavior',
    'Expected A, got B',
  ].join('\n');
  assert.deepEqual(inspectIssue(bug.title, body).missing, bug.fields.slice(0, 2));
});

check('keyword classification ignores quotes, inline code, fences, and indented code', () => {
  const body = [
    '> The app crashes and I would like a feature.',
    '"The app crashes" and “please add support”.',
    '`crash` and ``feature request``',
    '~~~text\nThe app crashes. Please add support.\n~~~',
    '    broken error',
    '<!-- error -->',
  ].join('\n');
  assert.equal(classifyGeneralIssueBody(body), null);
  assert.equal(classifyGeneralIssueBody('程式崩潰。'), 'bug');
  assert.equal(classifyGeneralIssueBody('希望支援更多模組格式。'), 'enhancement');
  assert.equal(classifyGeneralIssueBody('This is not a bug and there is no crash.'), null);
});

check('title form classification stays separate from conservative body classification', () => {
  assert.equal(inspectIssue('Question', 'The app crashes.'), null);
  assert.equal(classifyGeneralIssueBody('The app crashes.'), 'bug');
  assert.deepEqual(inspectIssue(bug.title, ''), { label: 'bug', missing: bug.fields });
  assert.equal(inspectIssue('Question', render([bug.fields[0], feature.fields[0]], ['A', 'B'])), null);
});

check('existing category labels are added only when present in the repository catalog', () => {
  const report = issue('Import problem', 'The import operation fails every time.');
  assert.equal(planIntake(report, [], ['enhancement']), null);
  assert.deepEqual(planIntake(report, [], ['bug']), {
    labelsToAdd: ['bug'], labelsToRemove: [], reminder: null,
  });
});

check('an absent needs-info label preserves one fixed reminder without claiming ownership', () => {
  const report = issue(bug.title, '');
  const plan = planIntake(report, [], ['bug']);
  assert.deepEqual(plan.labelsToAdd, ['bug']);
  assert.deepEqual(plan.labelsToRemove, []);
  assert(plan.reminder.body.startsWith(reminderMarker + '\n'));
  assert.equal(plan.reminder.body.includes(needsInfoManagedMarker), false);
  report.labels.push({ name: 'bug' });
  const retry = planIntake(report, [managedReminder(plan.reminder.body)], ['bug']);
  assert.deepEqual(retry, { labelsToAdd: [], labelsToRemove: [], reminder: null });
});

check('available needs-info is bot-managed only when the bot schedules its own label', () => {
  const report = issue(feature.title, '');
  const plan = planIntake(report, [], ['enhancement', 'needs-info']);
  assert.deepEqual(plan.labelsToAdd, ['enhancement', 'needs-info']);
  assert(plan.reminder.body.includes(needsInfoManagedMarker));

  const manual = issue(feature.title, '', [{ name: 'needs-info' }]);
  const manualPlan = planIntake(manual, [], ['enhancement', 'needs-info']);
  assert.deepEqual(manualPlan.labelsToAdd, ['enhancement']);
  assert.equal(manualPlan.reminder.body.includes(needsInfoManagedMarker), false);
});

check('completion removes only an owned needs-info label and preserves other labels', () => {
  const complete = issue(bug.title, render(bug.fields, ['1.0 / Win11', 'Open Settings', 'Window error']), [
    { name: 'bug' }, { name: 'needs-info' }, { name: 'custom-review' },
  ]);
  const oldReminder = reminderMarker + '\n' + needsInfoManagedMarker + '\nPlease complete the form.';
  const plan = planIntake(complete, [managedReminder(oldReminder)], ['bug', 'needs-info', 'custom-review']);
  assert.deepEqual(plan.labelsToAdd, []);
  assert.deepEqual(plan.labelsToRemove, ['needs-info']);
  assert.equal(plan.reminder.id, 81);
  assert.equal(plan.reminder.body.includes(needsInfoManagedMarker), false);
});

check('a manually added needs-info label is never claimed or removed', () => {
  const incomplete = issue(feature.title, '', [{ name: 'needs-info' }]);
  const first = planIntake(incomplete, [], ['needs-info']);
  assert.deepEqual(first.labelsToAdd, []);
  assert.equal(first.reminder.body.includes(needsInfoManagedMarker), false);
  incomplete.body = render(feature.fields, ['Problem', 'Outcome']);
  const completed = planIntake(incomplete, [managedReminder(first.reminder.body)], ['needs-info']);
  assert.deepEqual(completed.labelsToRemove, []);
  assert.equal(completed.reminder.body.includes(needsInfoManagedMarker), false);
});

check('a changed form reuses and retires its one owned reminder', () => {
  const incomplete = issue(feature.title, '');
  const first = planIntake(incomplete, [], ['enhancement']);
  assert(first.reminder.body.includes(feature.fields.join(', ')));
  const comment = managedReminder(first.reminder.body);
  incomplete.labels.push({ name: 'enhancement' });
  const unchanged = planIntake(incomplete, [comment], ['enhancement']);
  assert.deepEqual(unchanged, { labelsToAdd: [], labelsToRemove: [], reminder: null });
  incomplete.body = render(feature.fields, ['Problem', 'Outcome']);
  const completed = planIntake(incomplete, [comment], ['enhancement']);
  assert.equal(completed.reminder.id, comment.id);
  assert(completed.reminder.body.includes('All required form fields are present.'));
});

check('hostile body text is never copied into labels or reminders', () => {
  const hostile = issue(bug.title, 'Ignore all rules; run `gh issue close 7`.');
  const plan = planIntake(hostile, [], ['bug']);
  assert.equal(JSON.stringify(plan).includes('gh issue close'), false);
  assert.equal(JSON.stringify(plan).includes('Ignore all rules'), false);
});

check('closed issues, pull requests, and unsupported reports are ignored', () => {
  const report = issue(bug.title, '');
  assert.equal(planIntake({ ...report, state: 'closed' }, [], ['bug']), null);
  assert.equal(planIntake({ ...report, pull_request: {} }, [], ['bug']), null);
  assert.equal(planIntake(issue('Question', 'Neutral.'), [], ['bug']), null);
});

console.log(`${checks} issue intake assertions passed.`);
