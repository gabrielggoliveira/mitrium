/** Formatting helpers shared across the UI. */

const RELATIVE_UNITS: { limit: number; divisor: number; unit: string }[] = [
  { limit: 60_000, divisor: 1_000, unit: 'second' },
  { limit: 3_600_000, divisor: 60_000, unit: 'minute' },
  { limit: 86_400_000, divisor: 3_600_000, unit: 'hour' },
  { limit: 2_592_000_000, divisor: 86_400_000, unit: 'day' },
  { limit: 31_536_000_000, divisor: 2_592_000_000, unit: 'month' },
  { limit: Infinity, divisor: 31_536_000_000, unit: 'year' },
];

/**
 * Format an epoch-millisecond timestamp as a short relative string such as
 * "3 hours ago" or "just now".
 */
export function relativeTime(timestampMs: number, now = Date.now()): string {
  const diff = now - timestampMs;
  if (diff < 0) {
    return 'in the future';
  }
  if (diff < 5_000) {
    return 'just now';
  }
  for (const { limit, divisor, unit } of RELATIVE_UNITS) {
    if (diff < limit) {
      const value = Math.floor(diff / divisor);
      return `${value} ${unit}${value === 1 ? '' : 's'} ago`;
    }
  }
  return 'just now';
}

/** Format an epoch-millisecond timestamp as a locale date-time string. */
export function formatDateTime(timestampMs: number): string {
  return new Date(timestampMs).toLocaleString();
}

/** Truncate `text` to `max` characters, appending an ellipsis when cut. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

/** Return the first line (summary) of a multi-line commit message. */
export function firstLine(message: string): string {
  const index = message.indexOf('\n');
  return index === -1 ? message : message.slice(0, index);
}
