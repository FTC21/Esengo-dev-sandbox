const xofFormatter = new Intl.NumberFormat("fr-CI", {
  style: "currency",
  currency: "XOF",
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("fr-CI", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Format number with French locale */
export function formatNumber(value: number, decimals = 1): string {
  return new Intl.NumberFormat("fr-CI", {
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Format XOF monetary value with executive scaling */
export function formatXOF(value: number | bigint): string {
  const num = Number(value);
  if (Math.abs(num) >= 1_000_000_000) {
    return `${formatNumber(num / 1_000_000_000)} Md F CFA`;
  }
  if (Math.abs(num) >= 1_000_000) {
    return `${formatNumber(num / 1_000_000)} M F CFA`;
  }
  return xofFormatter.format(num);
}

/** Format percentage: "85,0 %" */
export function formatPercent(value: number): string {
  return percentFormatter.format(value / 100);
}

/** Trend arrow based on current vs previous */
export function trendArrow(current: number, previous: number | null): string {
  if (previous === null) return "—";
  if (current > previous * 1.02) return "↗";
  if (current < previous * 0.98) return "↘";
  return "→";
}
