/** Formats a rate/power number with up to 2 decimals, trimming trailing zeros. */
export function formatNumber(n: number, maxDecimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  return n.toLocaleString('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/** Formats a machine count as "ceil (exact)", e.g. "12" or "12 (11.43)". */
export function formatMachineCount(count: number): string {
  const ceil = Math.ceil(count);
  const exact = formatNumber(count, 2);
  if (Math.abs(count - ceil) < 1e-9) {
    return `${ceil}`;
  }
  return `${ceil} (${exact})`;
}
