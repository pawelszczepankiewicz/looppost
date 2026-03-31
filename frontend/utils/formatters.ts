import type { Timestamp } from 'firebase/firestore';

export function formatDate(ts: Timestamp | null | undefined): string {
  if (!ts) return '—';
  const date = ts.toDate ? ts.toDate() : new Date(ts as any);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(ts: Timestamp | null | undefined): string {
  if (!ts) return '—';
  const date = ts.toDate ? ts.toDate() : new Date(ts as any);
  return date.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

export function formatPercent(n: number): string {
  return `${(n * 100).toFixed(2)}%`;
}

export function formatLimit(n: number): string {
  return n === -1 ? 'Unlimited' : n.toString();
}
