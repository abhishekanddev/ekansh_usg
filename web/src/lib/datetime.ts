/**
 * Normalize the many shapes a Firestore timestamp can arrive in on the client.
 *
 * Firestore Admin `Timestamp` objects returned through a Firebase callable are
 * JSON-serialized as `{ _seconds, _nanoseconds }` (underscored) — NOT the
 * `{ seconds, nanoseconds }` shape the client SDK uses. This helper accepts
 * both, plus ISO strings and epoch millis.
 */
export function tsToDate(ts: unknown): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return ts;
  if (typeof ts === "number") return new Date(ts);
  if (typeof ts === "string") {
    const d = new Date(ts);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof ts === "object") {
    const o = ts as Record<string, number>;
    const secs = o._seconds ?? o.seconds;
    if (typeof secs === "number") return new Date(secs * 1000);
  }
  return null;
}

const DATE_OPTS: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" };

/** Date only, e.g. "13 Jun 2026". Returns "—" for missing/invalid. */
export function formatDate(ts: unknown): string {
  const d = tsToDate(ts);
  return d ? d.toLocaleDateString("en-IN", DATE_OPTS) : "—";
}

/** Date + time, e.g. "13 Jun 2026, 2:15 pm". Returns "—" for missing/invalid. */
export function formatDateTime(ts: unknown): string {
  const d = tsToDate(ts);
  return d ? d.toLocaleString("en-IN", { ...DATE_OPTS, hour: "2-digit", minute: "2-digit" }) : "—";
}
