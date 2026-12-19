import type { PiiRedactionResult, PiiType } from './types';

// Match country-prefixed phones first because they can also contain 12 digits.
const sensitive = /(?<!\d)(?:(\+91[ -]?[6-9]\d{4}[ -]?\d{5})|(\d{4}[ -]?\d{4}[ -]?\d{4})|[6-9]\d{4}[ -]?\d{5})(?!\d)/g;

export function redactPii(text: string): PiiRedactionResult {
  const detections: PiiType[] = [];
  const redactedText = text.replace(sensitive, (_, _international, aadhaar) => {
    detections.push(aadhaar ? 'aadhaar' : 'phone');
    return aadhaar ? '[AADHAAR_REDACTED]' : '[PHONE_REDACTED]';
  });
  return { redactedText, detections, redactedCount: detections.length };
}

export function containsRawAadhaar(text: string): boolean {
  return redactPii(text).detections.includes('aadhaar');
}
