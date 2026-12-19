import { generateDeterministicDraft, polishDraftWithLlm } from './drafter';
import { parseInboxMessages, parseSingleMessage } from './parser';
import { createRouter, routeMessage } from './router';
import type {
  ClientInboxDataset, InboxMessage, ParsedMessage, RouteDecision, TriageResult, TriageRunSummary,
} from './types';

function assemble(parsed: ParsedMessage, route: RouteDecision, exportedAt: string): TriageResult {
  const { orderIds, malformedTicketIds, ...message } = parsed;
  return {
    ...message,
    orderId: orderIds[0] ?? null,
    ...route,
    ...generateDeterministicDraft(parsed, route, exportedAt),
    mode: 'deterministic',
  };
}

export function triageSingleMessage(
  message: InboxMessage,
  ticketsExport: ClientInboxDataset['open_tickets_export'],
  priorMessages: InboxMessage[] = [],
): TriageResult {
  const parsed = parseSingleMessage(message, priorMessages);
  return assemble(parsed, routeMessage(parsed, ticketsExport), ticketsExport.exported_at);
}

export function triageInboxSync(dataset: ClientInboxDataset): TriageRunSummary {
  const snapshot = dataset.open_tickets_export;
  const route = createRouter(snapshot);
  const results = parseInboxMessages(dataset.inbox).map(item => assemble(item, route(item), snapshot.exported_at));
  const countsByQueue = { ESCALATE_URGENT: 0, DRAFT_READY: 0, ROUTE_HUMAN_ACTION: 0, NON_CUSTOMER_IGNORE: 0 };
  const countsByPriority = { P0: 0, P1: 0, P2: 0, P3: 0 };
  let piiRedactionCount = 0;
  let candidates = 0;
  for (const result of results) {
    countsByQueue[result.queue]++;
    countsByPriority[result.priority]++;
    piiRedactionCount += result.pii.redactedCount;
    if (result.futureAutoSendCandidate) candidates++;
  }
  return {
    // Use the inbox watermark so replaying identical input produces identical output.
    timestamp: results.at(-1)?.received ?? snapshot.exported_at,
    countsByQueue, countsByPriority, piiRedactionCount,
    futureAutoSendCandidatePercentage: results.length ? Math.round(10000 * candidates / results.length) / 100 : 0,
    results,
  };
}

export async function triageInbox(
  dataset: ClientInboxDataset, options: { llmApiKey?: string } = {},
): Promise<TriageRunSummary> {
  const summary = triageInboxSync(dataset);
  if (!options.llmApiKey) return summary;
  const results = await Promise.all(summary.results.map(result => polishDraftWithLlm(result, options.llmApiKey)));
  return { ...summary, results };
}
