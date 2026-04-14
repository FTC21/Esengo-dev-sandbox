export async function sendEmailNotification(
  recipientEmail: string,
  payload: { titleFr: string; bodyFr: string; severity: string; category: string },
): Promise<{ success: boolean }> {
  console.log(`[Email STUB] Would send to ${recipientEmail}: ${payload.titleFr}`);
  return { success: false };
}
