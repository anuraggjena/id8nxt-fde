/** Raw Kelvin export. Timestamps retain their original time zone offsets. */
export interface ClientInboxDataset {
  about: string;
  client_brief: {
    from: string;
    received: string;
    message: string;
  };
  inbox: InboxMessage[];
  open_tickets_export: {
    exported_at: string;
    note: string;
    tickets: ServiceTicket[];
  };
}

export interface InboxMessage {
  id: string;
  received: string;
  subject: string;
  body: string;
}

export type TicketStatus =
  | 'scheduled'
  | 'closed'
  | 'awaiting_part'
  | 'unassigned'
  | 'awaiting_documents';

/** Snapshot only. Dates use YYYY-MM-DD and slots use HH:mm-HH:mm. */
export interface ServiceTicket {
  ticket: string;
  product: string;
  status: TicketStatus;
  visit_date: string | null;
  slot: string | null;
}

export type PiiType = 'aadhaar' | 'phone';

/** One type per occurrence, in text order. Never retain matched values. */
export interface PiiRedactionResult {
  redactedText: string;
  detections: PiiType[];
  redactedCount: number;
}

export type Language = 'en' | 'hinglish';

export interface ParsedMessage {
  messageId: string;
  received: string;
  /** Both subject and body have passed through the PII firewall. */
  subject: string;
  sanitizedBody: string;
  pii: PiiRedactionResult;
  /** Normalized SR-##### reference, or null if no valid ID was found. */
  ticketId: string | null;
  malformedTicketIds: string[];
  orderIds: string[];
  language: Language;
  /** One-based chronological position within the thread. */
  threadPosition: number;
  threadSize: number;
  /** Other message IDs in the thread, excluding this message. */
  relatedMessageIds: string[];
}

export type Queue =
  | 'ESCALATE_URGENT'
  | 'DRAFT_READY'
  | 'ROUTE_HUMAN_ACTION'
  | 'NON_CUSTOMER_IGNORE';

export type Priority = 'P0' | 'P1' | 'P2' | 'P3';

export type ActionOwner =
  | 'Safety & Senior Ops'
  | 'Service Manager'
  | 'Dispatch'
  | 'Support Agent'
  | 'Refunds / OMS'
  | 'Warranty Desk'
  | 'Accounts Payable'
  | 'Archive';

export type FreshnessFlag =
  | 'VALID_FUTURE_SLOT'
  | 'SAME_DAY_PRE_SLOT'
  | 'SAME_DAY_ACTIVE_OR_LATE_SLOT'
  | 'POST_EXPORT_GAP'
  | 'NO_ETA_IN_SNAPSHOT'
  | 'CLOSED_TICKET'
  | 'NOT_APPLICABLE';

export type RiskFlag =
  | 'SAFETY_HAZARD'
  | 'TECHNICIAN_MISCONDUCT'
  | 'LEGAL_OR_ESCALATION_THREAT'
  | 'REPEAT_FOLLOW_UP'
  | 'PII_DETECTED'
  | 'STATE_MUTATION_REQUEST'
  | 'MISSING_SYSTEM_OMS'
  | 'MALFORMED_TICKET_ID'
  | 'MISSING_SOP_OR_KB'
  | 'STALE_SNAPSHOT_RISK'
  | 'NON_CUSTOMER_TRAFFIC';

/** Shared default for the draft-only MVP. */
export const DEFAULT_AUTO_SEND_ELIGIBLE = false;

export interface TriageResult {
  messageId: string;
  received: string;
  subject: string;
  sanitizedBody: string;
  pii: PiiRedactionResult;
  language: Language;
  ticketId: string | null;
  orderId: string | null;
  ticketSnapshot: ServiceTicket | null;
  threadPosition: number;
  threadSize: number;
  relatedMessageIds: string[];

  queue: Queue;
  priority: Priority;
  actionOwner: ActionOwner;
  /** Only false is assignable while the MVP requires human review. */
  autoSendEligible: typeof DEFAULT_AUTO_SEND_ELIGIBLE;
  /** Potential eligibility after live system verification. */
  futureAutoSendCandidate: boolean;
  freshnessFlag: FreshnessFlag;
  riskFlags: RiskFlag[];
  /** Plain-English explanations for Kelvin's operations team. */
  reasons: string[];
  draftReply: string | null;
  internalNote: string;
  mode: 'deterministic' | 'llm-polished';
}

export interface TriageRunSummary {
  /** Replay timestamp of the latest email, or the export time for an empty inbox. */
  timestamp: string;
  countsByQueue: Record<Queue, number>;
  countsByPriority: Record<Priority, number>;
  piiRedactionCount: number;
  /** Percentage of all messages, on a 0-100 scale. */
  futureAutoSendCandidatePercentage: number;
  results: TriageResult[];
}

export type RouteDecision = Pick<TriageResult,
  | 'queue' | 'priority' | 'actionOwner' | 'autoSendEligible'
  | 'futureAutoSendCandidate' | 'ticketSnapshot' | 'freshnessFlag'
  | 'riskFlags' | 'reasons'
>;
