import { normalizeTicketId } from './parser';
import { DEFAULT_AUTO_SEND_ELIGIBLE } from './types';
import type {
  ActionOwner, ClientInboxDataset, FreshnessFlag, ParsedMessage, Priority,
  Queue, RiskFlag, RouteDecision, ServiceTicket,
} from './types';

type TicketsExport = ClientInboxDataset['open_tickets_export'];

// IST is UTC+05:30 year-round. Never use the browser's local timezone.
function ist(timestamp: string) {
  return new Date(Date.parse(timestamp) + 330 * 60000).toISOString();
}

export function scheduleTime(timestamp: string): string {
  const time = ist(timestamp);
  const hour = Number(time.slice(11, 13));
  return (hour % 12 || 12) + time.slice(13, 16) + (hour < 12 ? ' AM' : ' PM');
}

export function routeMessage(parsed: ParsedMessage, ticketsExport: TicketsExport): RouteDecision {
  return createRouter(ticketsExport)(parsed);
}

/** Index once per inbox, with no shared mutable cache between runs. */
export function createRouter(snapshot: TicketsExport) {
  const tickets = new Map<string, ServiceTicket>();
  let maxExportedTicketNum = -1;
  for (const ticket of snapshot.tickets) {
    const id = normalizeTicketId(ticket.ticket);
    if (!id) continue;
    tickets.set(id, ticket);
    maxExportedTicketNum = Math.max(maxExportedTicketNum, Number(id.slice(3)));
  }

  return (parsed: ParsedMessage): RouteDecision => {
    const { ticketId, threadPosition, orderIds, malformedTicketIds } = parsed;
    const ticket = ticketId ? tickets.get(ticketId) ?? null : null;
    const text = (parsed.subject + ' ' + parsed.sanitizedBody).toLowerCase().replace(/\s+/g, ' ');
    const received = ist(parsed.received);
    const date = received.slice(0, 10);
    const time = received.slice(11, 16);
    const flags = new Set<RiskFlag>();
    const reasons: string[] = [];
    let freshnessFlag: FreshnessFlag = 'NOT_APPLICABLE';
    let winner: Pick<RouteDecision, 'queue' | 'priority' | 'actionOwner'> | undefined;

    // First match owns the queue. Subsequent checks still contribute evidence.
    function choose(queue: Queue, priority: Priority, actionOwner: ActionOwner) {
      winner ??= { queue, priority, actionOwner };
    }
    function flag(risk: RiskFlag, reason: string) {
      flags.add(risk);
      reasons.push(reason);
    }

    if (/\b(burning (smell|plastic)|smoke|sparks?|sparking|shocks?|fire|short[ -]circuit|safe to use)\b/.test(text)) {
      choose('ESCALATE_URGENT', 'P0', 'Safety & Senior Ops');
      flag('SAFETY_HAZARD', 'Possible appliance hazard. Senior support must review immediately.');
    }
    if (/\b(technician|engineer|repairman|service agent)\b/.test(text) &&
        /\b(rude|misbehav\w*|extra in cash|demanded cash|bribe\w*|wrong technician behaviou?r|asked for .*cash)\b/.test(text)) {
      choose('ESCALATE_URGENT', 'P0', 'Service Manager');
      flag('TECHNICIAN_MISCONDUCT', 'Investigate the reported conduct and any unofficial payment request.');
    }
    if (/\b(consumer (forum|court)|legal|lawyer|police|third visit)\b/.test(text) ||
        (/\bagain\b/.test(text) && /\b(leaking|broken)\b/.test(text))) {
      choose('ESCALATE_URGENT', 'P0', 'Service Manager');
      flag('LEGAL_OR_ESCALATION_THREAT', 'Legal escalation or repeated repair failure requires manager review.');
    }

    // An invoice attached to a warranty claim is customer evidence.
    const vendor = /\b(overdue|payment reminder|accounts payable|spares|pvt\.? ltd)\b/.test(text) ||
      (!ticketId && !orderIds.length && !/\b(warranty|claim|refund)\b/.test(text) && /\b(invoice|accounts)\b/.test(text));
    const pitch = /\b(partnership|200\+ brands|15 minutes|cut your ticket volume|book a demo|sales)\b/.test(text);
    if (vendor || pitch) {
      choose('NON_CUSTOMER_IGNORE', vendor ? 'P2' : 'P3', vendor ? 'Accounts Payable' : 'Archive');
      flag('NON_CUSTOMER_TRAFFIC', vendor ? 'Vendor billing correspondence.' : 'Unsolicited sales pitch.');
    }

    if (parsed.pii.redactedCount) flag('PII_DETECTED', 'Personal identifiers were redacted before triage.');
    if (threadPosition > 1) flag('REPEAT_FOLLOW_UP', 'Check prior replies on this ticket to avoid duplicate responses.');

    const scheduled = ticket?.status === 'scheduled';
    const slot = ticket?.slot?.match(/^([01]\d:[0-5]\d|2[0-3]:[0-5]\d)-([01]\d:[0-5]\d|2[0-3]:[0-5]\d)$/);
    const validSlot = slot && slot[1] < slot[2];
    if (scheduled && ticket.visit_date === date) {
      flag('STALE_SNAPSHOT_RISK', 'Today\'s schedule may have changed since the export.');
      if (threadPosition >= 3 || (validSlot && time >= slot[1])) {
        freshnessFlag = 'SAME_DAY_ACTIVE_OR_LATE_SLOT';
        choose('ESCALATE_URGENT', 'P1', 'Dispatch');
        flags.add('REPEAT_FOLLOW_UP');
        reasons.push(threadPosition >= 3 ? 'At least three contacts about a same-day visit.'
          : time >= slot![2] ? 'The visit window has ended.' : 'The visit window has started.');
      } else if (validSlot) {
        freshnessFlag = 'SAME_DAY_PRE_SLOT';
        if (threadPosition === 2) {
          choose('ROUTE_HUMAN_ACTION', 'P1', 'Dispatch');
          reasons.push('Confirm the technician ETA proactively before the slot starts.');
        } else {
          choose('DRAFT_READY', 'P2', 'Support Agent');
          reasons.push('The scheduled visit window has not started yet.');
        }
      }
    }

    if (/\b(cancel\w*|reschedul\w*|got it fixed locally)\b/.test(text)) {
      choose('ROUTE_HUMAN_ACTION', 'P2', 'Dispatch');
      flag('STATE_MUTATION_REQUEST', 'Dispatch must update the live FSM before confirming any change.');
    }
    if (orderIds.length || (!ticketId && !malformedTicketIds.length && /\b(refunds?|money back|returns?|returned)\b/.test(text))) {
      choose('ROUTE_HUMAN_ACTION', 'P2', 'Refunds / OMS');
      flag('MISSING_SYSTEM_OMS', 'Order and refund records require a live OMS lookup.');
    }
    if (!ticketId && malformedTicketIds.length) {
      choose('ROUTE_HUMAN_ACTION', 'P3', 'Support Agent');
      flag('MALFORMED_TICKET_ID', 'Incomplete service reference. Request the full number without guessing.');
    }
    if (ticketId && !ticket) {
      freshnessFlag = 'POST_EXPORT_GAP';
      choose('ROUTE_HUMAN_ACTION', 'P2', 'Support Agent');
      const newer = tickets.size && Number(ticketId.slice(3)) > maxExportedTicketNum;
      const when = scheduleTime(snapshot.exported_at);
      flag('STALE_SNAPSHOT_RISK', (newer ? 'Likely created after the ' : 'Missing from the ') +
        when + ' snapshot. Check the live FSM before replying. Do not label the ticket invalid.');
    }

    if (ticket && !scheduled) {
      freshnessFlag = 'NO_ETA_IN_SNAPSHOT';
      switch (ticket.status) {
        case 'closed':
          freshnessFlag = 'CLOSED_TICKET';
          choose('ROUTE_HUMAN_ACTION', 'P2', 'Support Agent');
          reasons.push('Review the closure history. Do not reply "your ticket is closed."');
          break;
        case 'awaiting_documents':
          choose('ROUTE_HUMAN_ACTION', 'P2', 'Warranty Desk');
          reasons.push('Email attachments are not included in the JSON payload. Verify documents securely.');
          break;
        case 'unassigned':
          choose('ROUTE_HUMAN_ACTION', 'P1', 'Dispatch');
          reasons.push('A technician must be assigned before giving an ETA.');
          break;
        case 'awaiting_part':
          choose('ROUTE_HUMAN_ACTION', 'P2', 'Dispatch');
          reasons.push('Confirm part availability before giving an ETA.');
      }
    }
    if (!ticketId && /\b(installation|install|new service|book (a )?(new )?(service|visit|repair))\b/.test(text)) {
      choose('ROUTE_HUMAN_ACTION', 'P3', 'Support Agent');
      flag('MISSING_SOP_OR_KB', 'Verify the booking procedure and fees against an approved source.');
    }

    if (scheduled && ticket.visit_date && ticket.visit_date > date && validSlot) {
      freshnessFlag = 'VALID_FUTURE_SLOT';
      if (!winner) {
        choose('DRAFT_READY', threadPosition === 1 ? 'P3' : 'P2', 'Support Agent');
        reasons.push('The snapshot contains a future visit date and time window.');
      }
    } else if (scheduled && freshnessFlag === 'NOT_APPLICABLE') {
      freshnessFlag = 'NO_ETA_IN_SNAPSHOT';
      choose('ROUTE_HUMAN_ACTION', 'P2', 'Dispatch');
      flag('STALE_SNAPSHOT_RISK', 'Past or incomplete schedule. Verify the visit in the live FSM.');
    }

    if (!winner) reasons.push('No verified service context. Review the request manually.');
    const decision = winner ?? { queue: 'ROUTE_HUMAN_ACTION', priority: 'P3', actionOwner: 'Support Agent' } as const;
    return {
      ...decision, ticketSnapshot: ticket, freshnessFlag, riskFlags: [...flags], reasons,
      autoSendEligible: DEFAULT_AUTO_SEND_ELIGIBLE,
      futureAutoSendCandidate: decision.queue === 'DRAFT_READY' && freshnessFlag === 'VALID_FUTURE_SLOT'
        && threadPosition === 1 && !flags.has('STATE_MUTATION_REQUEST') && !flags.has('MISSING_SYSTEM_OMS'),
    };
  };
}

