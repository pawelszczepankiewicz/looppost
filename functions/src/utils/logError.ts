import { FieldValue } from 'firebase-admin/firestore';
import { db } from '../config/firebase';

/**
 * Logs an error to the system_errors Firestore collection and console.
 * Fire-and-forget — never throws, never blocks the caller.
 */
export function logError(
  functionName: string,
  error: unknown,
  context: Record<string, string | undefined> = {},
  severity: 'error' | 'warn' = 'error'
): void {
  const err = error instanceof Error ? error : new Error(String(error));

  // Always log to console so Cloud Logging still works
  console.error(`[${functionName}]`, err);

  // Fire-and-forget write to Firestore
  db.collection('system_errors')
    .add({
      functionName,
      message: (err.message || '').slice(0, 500),
      stack: (err.stack || '').slice(0, 2000),
      context: Object.fromEntries(
        Object.entries(context).filter(([, v]) => v !== undefined)
      ),
      severity,
      checked: false,
      createdAt: FieldValue.serverTimestamp(),
    })
    .catch(() => {
      // Swallow — logging should never break the caller
    });
}
