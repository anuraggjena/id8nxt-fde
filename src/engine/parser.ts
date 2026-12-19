import { redactPii } from './piiFirewall';
import type { InboxMessage, ParsedMessage } from './types';

const hindi = /\b(kab|aayega|ayega|bhaiya|mera|meri|hoga|batao|kal|kar|rahe|hain|hai|se|nahi|kya|ka|ki|liye|abhi|tak|hua|karo)\b/gi;

export function normalizeTicketId(value: string): string | null {
  const match = /^sr[- ]?(\d{5})$/i.exec(value.trim());
  return match ? 'SR-' + match[1] : null;
}

function parse(message: InboxMessage): ParsedMessage {
  const subject = redactPii(message.subject);
  const body = redactPii(message.body);
  const detections = [...subject.detections, ...body.detections];
  const text = subject.redactedText + '\n' + body.redactedText;
  const reference = text.match(/\bsr[- ]?\d{5}\b/i)?.[0];

  return {
    messageId: message.id,
    received: message.received,
    subject: subject.redactedText,
    sanitizedBody: body.redactedText,
    pii: { ...body, detections, redactedCount: detections.length },
    ticketId: reference ? normalizeTicketId(reference) : null,
    malformedTicketIds: [...new Set(text.match(/\bsr[- ]\d{1,4}\b/gi) ?? [])],
    orderIds: [...new Set(text.toUpperCase().match(/\bKH-\d{5}\b/g) ?? [])],
    language: (text.match(hindi)?.length ?? 0) >= 2 ? 'hinglish' : 'en',
    threadPosition: 1,
    threadSize: 1,
    relatedMessageIds: [],
  };
}

export function parseInboxMessages(messages: InboxMessage[]): ParsedMessage[] {
  const parsed = messages.map(parse).sort((a, b) => Date.parse(a.received) - Date.parse(b.received));
  const threads = new Map<string, string[]>();
  for (const item of parsed) {
    if (!item.ticketId) continue;
    const ids = threads.get(item.ticketId) ?? [];
    item.threadPosition = ids.push(item.messageId);
    threads.set(item.ticketId, ids);
  }
  for (const item of parsed) {
    if (!item.ticketId) continue;
    const ids = threads.get(item.ticketId)!;
    item.threadSize = ids.length;
    item.relatedMessageIds = ids.filter(id => id !== item.messageId);
  }
  return parsed;
}

export function parseSingleMessage(message: InboxMessage, priorMessages: InboxMessage[] = []): ParsedMessage {
  const history = priorMessages.filter(prior => prior.id !== message.id);
  return parseInboxMessages([...history, message]).find(item => item.messageId === message.id)!;
}
