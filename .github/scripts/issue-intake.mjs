// OpenAI-Codex; carries forward the 2026-12-12 community intake contract.
const forms = [
  { title: /^\[Bug\]\s/i, label: 'bug', fields: [
    'App version and Windows version', 'Steps to reproduce', 'Expected and actual behavior',
  ] },
  { title: /^\[Feature\]\s/i, label: 'enhancement', fields: [
    'Problem to solve', 'Desired outcome',
  ] },
];
const headings = new Set(forms.flatMap(form => form.fields));
export const reminderMarker = '<!-- gtavmm-issue-form-reminder -->';
export const needsInfoManagedMarker = '<!-- gtavmm-needs-info-managed -->';
const needsInfoLabel = 'needs-info';

function stripHtmlComments(line, state) {
  let output = '';
  let remaining = line;
  while (remaining.length) {
    if (state.inComment) {
      const end = remaining.indexOf('-->');
      if (end === -1) return output;
      remaining = remaining.slice(end + 3);
      state.inComment = false;
      continue;
    }
    const start = remaining.indexOf('<!--');
    if (start === -1) return output + remaining;
    output += remaining.slice(0, start);
    const end = remaining.indexOf('-->', start + 4);
    if (end === -1) {
      state.inComment = true;
      return output;
    }
    remaining = remaining.slice(end + 3);
  }
  return output;
}

function isBlockQuote(line) {
  return /^ {0,3}>/.test(line);
}

function fenceOpening(line) {
  return /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
}

function fenceClosing(line, fence) {
  const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line);
  return Boolean(close && close[1][0] === fence.char && close[1].length >= fence.length);
}

/** Return actual form-field sections; code, quotes, and comments cannot create headings. */
export function parseFormSections(body) {
  const sections = new Map();
  const commentState = { inComment: false };
  let section;
  let fence;
  for (const rawLine of (typeof body === 'string' ? body : '').split(/\r?\n/)) {
    const line = stripHtmlComments(rawLine, commentState);
    if (fence) {
      if (fenceClosing(line, fence)) {
        fence = undefined;
      } else if (section) {
        sections.get(section).push(line);
      }
      continue;
    }
    if (isBlockQuote(line)) continue;
    const open = fenceOpening(line);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      continue;
    }
    if (/^(?: {4,}|\t)/.test(line)) {
      if (section) sections.get(section).push(line);
      continue;
    }
    if (line.startsWith('### ')) {
      const heading = line.slice(4).trim();
      section = headings.has(heading) ? heading : undefined;
      if (section && !sections.has(section)) sections.set(section, []);
      continue;
    }
    if (section) sections.get(section).push(line);
  }
  return sections;
}

/** Form title detection is kept separate from parsing the answer sections. */
export function detectFormTitle(title) {
  const safeTitle = typeof title === 'string' ? title : '';
  return forms.find(form => form.title.test(safeTitle))?.label ?? null;
}

function normalizePlaceholder(value) {
  return value.replace(/^`+([\s\S]*?)`+$/, '$1').trim();
}

/** Code content can answer a field; fence delimiters and blank placeholders cannot. */
export function hasMeaningfulAnswer(lines) {
  if (!Array.isArray(lines)) return false;
  const value = lines.join('\n')
    .replace(/^ {0,3}(`{3,}|~{3,})[^\r\n]*$/gm, '')
    .trim();
  if (!value) return false;
  return normalizePlaceholder(value) !== '_No response_';
}

function visibleTextLines(body) {
  const result = [];
  const commentState = { inComment: false };
  let fence;
  for (const rawLine of (typeof body === 'string' ? body : '').split(/\r?\n/)) {
    let line = stripHtmlComments(rawLine, commentState);
    if (fence) {
      if (fenceClosing(line, fence)) fence = undefined;
      continue;
    }
    const open = fenceOpening(line);
    if (open) {
      fence = { char: open[1][0], length: open[1].length };
      continue;
    }
    if (isBlockQuote(line) || /^(?: {4,}|\t)/.test(line)) continue;
    line = line.replace(/(`+).*?\1/g, ' ')
      .replace(/"[^"\r\n]*"|“[^”\r\n]*”|‘[^’\r\n]*’|«[^»\r\n]*»/g, ' ')
      .replace(/(^|[\s([{])'[^'\r\n]+'(?=$|[\s,.;:!?)}\]])/g, (_match, prefix) => prefix);
    result.push(line);
  }
  return result;
}

/** Keyword classification only reads visible prose, never quotes or code. */
export function classifyGeneralIssueBody(body) {
  const text = visibleTextLines(body).join('\n').replace(
    /\b(?:(?:not|no|without)\s+(?:(?:a|an)\s+)?|(?:isn't|is\s+not)\s+(?:(?:a|an)\s+)?)(?:bugs?|broken|crash(?:ed|es|ing)?|errors?|exceptions?|fail(?:s|ed|ing|ure)?|regressions?)\b/gi,
    ' ',
  );
  const rules = [
    ['bug', [
      /\b(?:bugs?|crash(?:ed|es|ing)?|broken|error|exception|fail(?:s|ed|ing|ure)?|regression)\b/i,
      /\b(?:not\s+working|does(?:\s+not|n't)\s+work(?:ing)?)\b/i,
      /(?:錯誤|崩潰|當機|無法(?:使用|運作)?|失敗)/u,
    ]],
    ['enhancement', [
      /\b(?:feature\s+request|new\s+feature|enhancement|improvement|suggestion|would\s+like|please\s+add|add\s+support)\b/i,
      /(?:建議|新增功能|希望支援)/u,
    ]],
  ];
  const matches = rules.filter(([, patterns]) => patterns.some(pattern => pattern.test(text)))
    .map(([label]) => label);
  return matches.length === 1 ? matches[0] : null;
}

function normalizedLabels(labels) {
  if (!Array.isArray(labels)) return [];
  return labels.map(label => typeof label === 'string' ? label.trim().toLowerCase() :
    typeof label?.name === 'string' ? label.name.trim().toLowerCase() : '');
}

function availableLabel(label, catalog) {
  return new Set(normalizedLabels(catalog)).has(label.toLowerCase()) ? label : null;
}

export function inspectIssue(title, body) {
  const titleLabel = detectFormTitle(title);
  const sections = parseFormSections(body);
  const bodyForms = forms.filter(form => form.fields.some(field => sections.has(field)));
  const form = forms.find(candidate => candidate.label === titleLabel) ??
    (bodyForms.length === 1 ? bodyForms[0] : null);
  if (!form) return null;
  const missing = form.fields.filter(field => !hasMeaningfulAnswer(sections.get(field)));
  return { label: form.label, missing };
}

export function planIntake(issue, comments, availableLabels = []) {
  if (!issue || issue.state !== 'open' || issue.pull_request) return null;
  const form = inspectIssue(issue.title, issue.body);
  const inferredLabel = form?.label ?? classifyGeneralIssueBody(issue.body);
  const existingLabels = new Set(normalizedLabels(issue.labels));
  const labelsToAdd = [];
  const labelsToRemove = [];
  const categoryLabel = inferredLabel && !existingLabels.has(inferredLabel)
    ? availableLabel(inferredLabel, availableLabels)
    : null;
  if (categoryLabel) labelsToAdd.push(categoryLabel);
  const previous = (Array.isArray(comments) ? comments : []).find(comment =>
    comment.user?.login === 'github-actions[bot]' && comment.user?.type === 'Bot' &&
    Number.isSafeInteger(comment.id) && comment.id > 0 &&
    typeof comment.body === 'string' && comment.body.startsWith(reminderMarker + '\n'));
  const ownsNeedsInfo = previous?.body.split(/\r?\n/).includes(needsInfoManagedMarker) ?? false;
  const hasNeedsInfo = existingLabels.has(needsInfoLabel);
  const canUseNeedsInfo = availableLabel(needsInfoLabel, availableLabels) !== null;

  let reminder = null;
  let message;
  if (form?.missing.length) {
    if (!hasNeedsInfo && canUseNeedsInfo) labelsToAdd.push(needsInfoLabel);
    const recordsOwnership = ownsNeedsInfo || (!hasNeedsInfo && canUseNeedsInfo);
    const lines = [reminderMarker];
    if (recordsOwnership) lines.push(needsInfoManagedMarker);
    message = 'Please complete these form fields: ' + form.missing.join(', ') + '.';
    lines.push(message);
    const bodyText = lines.join('\n');
    reminder = bodyText !== previous?.body ? { id: previous?.id ?? null, body: bodyText } : null;
  } else if (previous) {
    if (ownsNeedsInfo && hasNeedsInfo && canUseNeedsInfo) labelsToRemove.push(needsInfoLabel);
    message = form ? 'All required form fields are present.' : 'The issue no longer uses a supported form.';
    const bodyText = reminderMarker + '\n' + message;
    reminder = bodyText !== previous.body ? { id: previous.id, body: bodyText } : null;
  }
  if (!form && !previous && labelsToAdd.length === 0) return null;
  return { labelsToAdd: [...new Set(labelsToAdd)], labelsToRemove, reminder };
}
