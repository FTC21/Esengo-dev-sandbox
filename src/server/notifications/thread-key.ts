export function buildThreadKey(signal: {
  organizationId: string;
  signalHandle: string;
  kpiHandle: string;
  scopeKey?: string | null;
  evaluatedAt: Date;
}): string {
  const date = signal.evaluatedAt.toISOString().slice(0, 10);
  const scope = signal.scopeKey ?? "org";
  return `${signal.organizationId}:${signal.signalHandle}:${signal.kpiHandle}:${scope}:${date}`;
}
