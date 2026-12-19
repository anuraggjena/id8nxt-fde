import type { TriageResult } from '../engine/types';

export const queues = {
  ESCALATE_URGENT: ['Urgent', 'red'],
  DRAFT_READY: ['Draft Ready', 'green'],
  ROUTE_HUMAN_ACTION: ['Needs Action', 'amber'],
  NON_CUSTOMER_IGNORE: ['Ignore/Finance', 'gray'],
} as const;

export const time = (iso: string) => new Date(iso).toLocaleString('en-GB', {
  timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit',
}) + ' IST';

export type Decision = {
  status: 'Approved' | 'Edited & Approved' | 'Escalated' | 'Correction Flagged';
  draft?: string;
  reason?: string;
  note?: string;
};
export type Review = Decision & Pick<TriageResult, 'messageId' | 'queue' | 'actionOwner' | 'futureAutoSendCandidate'> & {
  reviewedAt: string;
  sent: false;
};
export const storageKey = 'kelvin.reviews.v1';

export function loadReviews(): Review[] {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (!Array.isArray(saved)) throw new Error('Invalid review log');
  return saved;
}

export function download(log: Review[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'kelvin-review-audit.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
