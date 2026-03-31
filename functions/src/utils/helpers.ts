import { Timestamp } from 'firebase-admin/firestore';

export function getNextMonthReset(): Timestamp {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Timestamp.fromDate(next);
}

export function parseJsonFromText(text: string): any | null {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}
