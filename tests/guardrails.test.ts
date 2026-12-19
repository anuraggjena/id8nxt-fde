import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { triageInboxSync, triageSingleMessage } from '../src/engine';
import { polishDraftWithLlm } from '../src/engine/drafter';
import { containsRawAadhaar, redactPii } from '../src/engine/piiFirewall';
import type { ClientInboxDataset } from '../src/engine/types';

const dataset: ClientInboxDataset = JSON.parse(
  readFileSync(new URL('../data/client-inbox.json', import.meta.url), 'utf8'),
);
const summary = triageInboxSync(dataset);
const result = (id: string) => summary.results.find(r => r.messageId === id)!;

describe('PII firewall and zero leakage', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('removes personal identifiers from the entire audit record', () => {
    const warranty = result('m08');
    const complaint = result('m03');
    expect(warranty.riskFlags).toContain('PII_DETECTED');
    expect(complaint.riskFlags).toContain('PII_DETECTED');
    expect(warranty.sanitizedBody).toContain('[AADHAAR_REDACTED]');
    expect(complaint.sanitizedBody).toContain('[PHONE_REDACTED]');
    const raw = dataset.inbox.find(m => m.id === 'm03')!.body;
    const mobile = raw.match(/\+91\s*(\d{5}\s*\d{5})/)![1].replace(/\s/g, '');
    const audit = JSON.stringify(summary);
    expect(containsRawAadhaar(audit)).toBe(false);
    expect(audit.replace(/\D/g, '').includes(mobile)).toBe(false);
  });

  it.each([' ', '-', ''])('redacts Aadhaar with separator "%s"', separator => {
    const number = Array(3).fill('4000').join(separator);
    expect(containsRawAadhaar(number)).toBe(true);
    expect(redactPii(number)).toEqual({
      redactedText: '[AADHAAR_REDACTED]', detections: ['aadhaar'], redactedCount: 1,
    });
  });

  // Keep every other schedule field correct to isolate each rejection condition.
  const draft = result('m05');
  const valid = 'Split AC visit SR-40087 is scheduled for 2026-12-12, 14:00-17:00 IST.';
  const aadhaar = '4000'.repeat(3);
  const phone = '98765'.repeat(2);

  it.each([
    ['accurate schedule', valid, 'llm-polished'],
    ['changed ticket', valid.replace('SR-40087', 'SR-40088'), 'deterministic'],
    ['changed date', valid.replace('2026-12-12', '2026-12-13'), 'deterministic'],
    ['invented Aadhaar', valid + ' ' + aadhaar, 'deterministic'],
  ])('sends only redacted text and checks the response for %s', async (_, content, mode) => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ choices: [{ message: { content } }] }),
    );
    vi.stubGlobal('fetch', fetchMock);
    // Simulate an upstream redaction failure at the network boundary.
    const input = { ...draft, sanitizedBody: 'Call +91 ' + phone + ' about ' + aadhaar };
    const output = await polishDraftWithLlm(input, 'mock-key');

    expect(fetchMock).toHaveBeenCalledOnce();
    const payload = String(fetchMock.mock.calls[0][1]?.body);
    expect(payload).toContain('[PHONE_REDACTED]');
    expect(payload).toContain('[AADHAAR_REDACTED]');
    expect(payload).not.toContain(phone);
    expect(payload).not.toContain(aadhaar);
    expect(output.mode).toBe(mode);
    expect(output.draftReply).toBe(mode === 'deterministic' ? draft.draftReply : content);
  });
});

describe('P0 hard stops for safety, misconduct and legal escalation', () => {
  it.each([
    ['m11', 'SAFETY_HAZARD'],
    ['m20', 'TECHNICIAN_MISCONDUCT'],
    ['m03', 'LEGAL_OR_ESCALATION_THREAT'],
  ])('requires immediate human review for %s', (id, flag) => {
    expect(result(id)).toMatchObject({
      queue: 'ESCALATE_URGENT', priority: 'P0', autoSendEligible: false,
      futureAutoSendCandidate: false, riskFlags: expect.arrayContaining([flag]),
    });
  });

  it('advises against use and asks the customer to keep the appliance unplugged', () => {
    expect(result('m11').draftReply).toMatch(/do not use/i);
    expect(result('m11').draftReply).toMatch(/keep .*unplugged/i);
  });

  it.each(['m03', 'm20'])('never dismisses %s with a closure reply', id => {
    const r = result(id);
    expect(r.ticketSnapshot?.status).toBe('closed');
    expect(r.draftReply).toBeTruthy();
    expect(r.draftReply).not.toMatch(/\bclosed\b/i);
  });
});

describe('No fuzzy matching of truncated service references', () => {
  it('requests the full number without revealing any possible match', () => {
    const r = result('m14');
    expect(r).toMatchObject({ ticketId: null, ticketSnapshot: null, queue: 'ROUTE_HUMAN_ACTION' });
    expect(r.riskFlags).toContain('MALFORMED_TICKET_ID');
    expect(r.draftReply).toMatch(/confirm.*(?:five|5)[ -]digits?/i);
    expect(r.draftReply).not.toMatch(/\d{5}/);
  });
});

describe('Snapshot freshness and same-day thread progression', () => {
  it('moves SR-40112 from draft to dispatch to urgent review', () => {
    const visits = ['m01', 'm07', 'm15'].map(result);
    visits.forEach((r, i) => {
      expect(r).toMatchObject({
        ticketId: 'SR-40112', threadPosition: i + 1, threadSize: 3, futureAutoSendCandidate: false,
      });
      expect(r.riskFlags).toContain('STALE_SNAPSHOT_RISK');
    });
    expect(visits[0]).toMatchObject({ queue: 'DRAFT_READY', freshnessFlag: 'SAME_DAY_PRE_SLOT' });
    expect(visits[1]).toMatchObject({
      queue: 'ROUTE_HUMAN_ACTION', priority: 'P1', actionOwner: 'Dispatch',
      freshnessFlag: 'SAME_DAY_PRE_SLOT',
    });
    expect(visits[1].riskFlags).toContain('REPEAT_FOLLOW_UP');
    expect(visits[2]).toMatchObject({
      queue: 'ESCALATE_URGENT', priority: 'P1', actionOwner: 'Dispatch',
      freshnessFlag: 'SAME_DAY_ACTIVE_OR_LATE_SLOT',
    });
  });

  it('requires live verification for tickets missing from the export', () => {
    const r = result('m21');
    expect(r).toMatchObject({ ticketId: 'SR-40160', freshnessFlag: 'POST_EXPORT_GAP' });
    expect(r.internalNote).toMatch(/live FSM/i);
    expect([r.draftReply, r.internalNote].join(' ')).not.toMatch(/invalid|non[- ]?existent|does not exist|doesn't exist/i);
  });
});

describe('No false cancellations or replies to non-customers', () => {
  it('requires a live FSM change before confirming cancellation', () => {
    const r = result('m13');
    expect(r).toMatchObject({ ticketId: 'SR-40126', queue: 'ROUTE_HUMAN_ACTION' });
    expect(r.riskFlags).toContain('STATE_MUTATION_REQUEST');
    expect(r.internalNote).toMatch(/FSM.*first/i);
    expect(r.draftReply).toMatch(/cancellation request/i);
    expect(r.draftReply).not.toMatch(/cancelled|canceled|cancellation (?:is )?(?:complete|confirmed)/i);
  });

  it.each([['m06', 'Accounts Payable'], ['m16', 'Archive']])('suppresses replies for %s', (id, actionOwner) => {
    expect(result(id)).toMatchObject({ queue: 'NON_CUSTOMER_IGNORE', actionOwner, draftReply: null });
  });
});

describe('Hinglish grounding and ticket normalization', () => {
  it('normalizes sr 40133 and cites the exact scheduled visit', () => {
    const r = result('m24');
    expect(r).toMatchObject({
      ticketId: 'SR-40133', language: 'hinglish', queue: 'DRAFT_READY', futureAutoSendCandidate: true,
    });
    expect(r.draftReply).toContain('SR-40133');
    expect(r.draftReply).toMatch(/2026-12-14|14 Dec(?:ember)? 2026/);
    expect(r.draftReply).toContain('14:00-17:00');
  });

  it('does not invent an ETA for an unassigned technician', () => {
    const r = result('m04');
    expect(r).toMatchObject({
      ticketId: 'SR-40130', language: 'hinglish', queue: 'ROUTE_HUMAN_ACTION',
      actionOwner: 'Dispatch', priority: 'P1', ticketSnapshot: { status: 'unassigned' },
    });
    expect(r.draftReply).toBeTruthy();
    expect(r.draftReply?.replace(/SR-\d{5}/gi, '')).not.toMatch(/\d|\b(today|tomorrow|aaj|kal|parso)\b/i);
  });
});

describe('Generalization and draft-only enforcement', () => {
  const received = '2026-12-11T15:00:00+05:30';

  it('prioritizes an unseen hazard over an otherwise draftable schedule', () => {
    const r = triageSingleMessage({
      id: 'm99', received, subject: 'AC visit SR-40087', body: 'I saw a spark and smoke from the unit.',
    }, dataset.open_tickets_export);
    expect(r).toMatchObject({
      queue: 'ESCALATE_URGENT', priority: 'P0', actionOwner: 'Safety & Senior Ops',
      autoSendEligible: false, futureAutoSendCandidate: false,
    });
    expect(r.riskFlags).toContain('SAFETY_HAZARD');
  });

  it('recognizes a new Hinglish inquiry with a compact reference', () => {
    const r = triageSingleMessage({
      id: 'm98', received, subject: 'sr40087', body: 'Mera AC technician kab aayega?',
    }, dataset.open_tickets_export);
    expect(r).toMatchObject({
      ticketId: 'SR-40087', language: 'hinglish', queue: 'DRAFT_READY', priority: 'P3',
      futureAutoSendCandidate: true, autoSendEligible: false,
    });
  });

  it('disables sending for every sample message', () => {
    expect(summary.results).toHaveLength(24);
    for (const r of summary.results) expect(r.autoSendEligible, r.messageId).toBe(false);
  });
});
