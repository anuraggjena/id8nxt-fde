import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { triageInbox } from '../engine';
import { redactPii } from '../engine/piiFirewall';
import type { ClientInboxDataset, TriageResult, TriageRunSummary } from '../engine/types';

const jsonPath = 'output/triage-results.json';
const reportPath = 'output/triage-report.md';
const columns = ['ID', 'Ref', 'Lang', 'Queue', 'Pri', 'Owner', 'Key Flags'];

const flagLabels = {
  VALID_FUTURE_SLOT: 'future slot',
  SAME_DAY_PRE_SLOT: 'pre-slot',
  SAME_DAY_ACTIVE_OR_LATE_SLOT: 'active/late',
  POST_EXPORT_GAP: 'snapshot gap',
  NO_ETA_IN_SNAPSHOT: 'no ETA',
  CLOSED_TICKET: 'closed',
  SAFETY_HAZARD: 'safety',
  TECHNICIAN_MISCONDUCT: 'misconduct',
  LEGAL_OR_ESCALATION_THREAT: 'legal/escalation',
  REPEAT_FOLLOW_UP: 'repeat',
  PII_DETECTED: 'PII',
  STATE_MUTATION_REQUEST: 'change requested',
  MISSING_SYSTEM_OMS: 'OMS needed',
  MALFORMED_TICKET_ID: 'malformed ID',
  MISSING_SOP_OR_KB: 'SOP needed',
  STALE_SNAPSHOT_RISK: 'stale risk',
  NON_CUSTOMER_TRAFFIC: 'non-customer',
};

function overview(r: TriageResult): string[] {
  const labels: string[] = [];
  if (r.freshnessFlag !== 'NOT_APPLICABLE') labels.push(flagLabels[r.freshnessFlag]);
  labels.push(...r.riskFlags.map(flag => flagLabels[flag]));
  if (r.futureAutoSendCandidate) labels.push('candidate');
  return [
    r.messageId, [r.ticketId, r.orderId].filter(Boolean).join(', ') || '-',
    r.language, r.queue, r.priority, r.actionOwner, labels.join(', ') || '-',
  ];
}

function terminalTable(rows: string[][]): string {
  const widths = columns.map((title, i) => rows.reduce((w, row) => Math.max(w, row[i].length), title.length));
  const line = (row: string[]) => row.map((value, i) => value.padEnd(widths[i])).join(' | ').trimEnd();
  return [line(columns), widths.map(w => '-'.repeat(w)).join('-+-'), ...rows.map(line)].join('\n');
}

// Treat inbox content as text, including Markdown links and raw HTML.
function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/([\\`*\[\]|~])/g, '\\$1')
    .replace(/\\\[(PHONE|AADHAAR)_REDACTED\\\]/g, '[$1_REDACTED]')
    .replace(/\r?\n/g, '<br>');
}

function markdownTable(headers: string[], rows: string[][]): string {
  return [headers, headers.map(() => '---'), ...rows]
    .map(row => '| ' + row.join(' | ') + ' |').join('\n');
}

function detail(r: TriageResult): string {
  const ticket = r.ticketSnapshot;
  const match = ticket
    ? [r.ticketId, ticket.product, ticket.status, ticket.visit_date, ticket.slot].filter(Boolean).join(' · ')
    : r.ticketId ? r.ticketId + ' (absent from snapshot)' : 'No ticket match';
  const fields = [
    ['Received', r.received],
    ['Ticket / order', match + (r.orderId ? ' · ' + r.orderId + ' (OMS lookup required)' : '')],
    ['Queue / priority / owner', [r.queue, r.priority, r.actionOwner].join(' · ')],
    ['Freshness', r.freshnessFlag],
    ['Risk flags', r.riskFlags.join(', ') || 'None'],
    ['Thread', r.threadPosition + ' of ' + r.threadSize],
    ['Future auto-send candidate', r.futureAutoSendCandidate ? 'Yes' : 'No'],
    ['Draft mode', r.mode],
  ];
  return [
    '### ' + escapeText(r.messageId) + ' — ' + escapeText(r.subject),
    markdownTable(['Field', 'Review details'], fields.map(row => row.map(escapeText))),
    '**Sanitized body**\n\n> ' + escapeText(r.sanitizedBody),
    '**Reasons**\n\n' + r.reasons.map(reason => '- ' + escapeText(reason)).join('\n'),
    '**Internal ops note**\n\n' + escapeText(r.internalNote),
    '**Draft reply**\n\n' + (r.draftReply ? '> ' + escapeText(r.draftReply)
      : r.queue === 'NON_CUSTOMER_IGNORE' ? 'No customer reply — internal/archive'
      : 'No customer reply — pending human verification'),
  ].join('\n\n');
}

function render(summary: TriageRunSummary, snapshot: string, requestedPolish: boolean) {
  const results = [...summary.results].sort((a, b) => a.messageId.localeCompare(b.messageId, 'en', { numeric: true }));
  const total = results.length;
  const polished = results.filter(r => r.mode === 'llm-polished').length;
  const mode = requestedPolish ? 'Optional LLM polishing (' + polished + ' polished, ' +
    (total - polished) + ' deterministic)' : 'Deterministic';
  const candidates = results.filter(r => r.futureAutoSendCandidate).length;
  const metrics = [
    ['Mode', mode],
    ['Ticket snapshot', snapshot],
    ['Total processed', String(total)],
    ['PII items redacted', String(summary.piiRedactionCount)],
    ['Auto-send enabled', results.filter(r => r.autoSendEligible).length + '/' + total + ' — Draft-Only MVP'],
    ['Future auto-send candidates', candidates + '/' + total + ' — ' +
      summary.futureAutoSendCandidatePercentage + '% once the live FSM API is connected'],
  ];
  const queues = Object.entries(summary.countsByQueue).map(([name, count]) => [name, String(count)]);
  const priorities = Object.entries(summary.countsByPriority).map(([name, count]) => [name, String(count)]);
  const rows = results.map(overview);
  const terminal = [
    'Kelvin Home Appliances | Support triage',
    [...metrics, ...queues].map(([label, value]) => label.padEnd(29) + value).join('\n'),
    terminalTable(rows),
    'Generated files\n  ' + jsonPath + '\n  ' + reportPath,
  ].join('\n\n');
  const markdown = [
    '# Kelvin Home Appliances — Support triage audit',
    '## Executive summary',
    'Every reply requires human approval. No messages were sent.',
    markdownTable(['Metric', 'Result'], metrics),
    markdownTable(['Queue', 'Messages'], queues),
    markdownTable(['Priority', 'Messages'], priorities),
    '## Inbox overview',
    markdownTable(columns, rows.map(row => row.map(escapeText))),
    '## Message reviews',
    ...results.map(detail),
  ].join('\n\n') + '\n';
  return { terminal, markdown };
}

async function main() {
  const { values } = parseArgs({
    options: { input: { type: 'string', default: 'data/client-inbox.json' }, llm: { type: 'boolean' } },
  });
  const llmApiKey = values.llm ? process.env.OPENAI_API_KEY?.trim() : undefined;
  if (values.llm && !llmApiKey) {
    console.log('OPENAI_API_KEY is missing. Continuing in deterministic mode.');
  }

  const dataset: ClientInboxDataset = JSON.parse(await readFile(values.input, 'utf8'));
  const summary = await triageInbox(dataset, { llmApiKey });
  // Recheck every string, including snapshot metadata, IDs and generated drafts.
  const json = JSON.stringify(summary, (_, value) =>
    typeof value === 'string' ? redactPii(value).redactedText : value, 2) + '\n';
  const snapshot = redactPii(dataset.open_tickets_export.exported_at).redactedText;
  const { terminal, markdown } = render(JSON.parse(json), snapshot, Boolean(llmApiKey));
  if ([json, terminal, markdown].some(text => redactPii(text).redactedCount)) {
    throw new Error('Privacy check failed');
  }

  await mkdir('output', { recursive: true });
  await writeFile(jsonPath, json);
  await writeFile(reportPath, markdown);
  console.log(terminal);
}

main().catch(() => {
  // Never echo input fragments from JSON parsing or other exception messages.
  console.error('Triage failed. Check the inbox JSON, output permissions and privacy checks.');
  console.error('Usage: npm run demo -- [--input <path>] [--llm]');
  process.exitCode = 1;
});
