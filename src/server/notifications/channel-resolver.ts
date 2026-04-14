type SignalEvent =
  | "opened"
  | "acknowledged"
  | "investigating"
  | "resolved"
  | "escalated";

export function resolveChannels(
  event: SignalEvent,
  severity: string,
): { whatsapp: boolean; email: boolean } {
  if (event === "acknowledged" || event === "investigating") {
    return { whatsapp: false, email: false };
  }

  if (event === "escalated") {
    return { whatsapp: true, email: true };
  }

  if (event === "resolved") {
    return { whatsapp: false, email: true };
  }

  return {
    whatsapp: severity === "high" || severity === "critical",
    email: severity === "critical",
  };
}
