export async function sendWhatsAppNotification(
  recipientPhone: string,
  payload: { titleFr: string; bodyFr: string; severity: string; category: string },
): Promise<{ success: boolean }> {
  console.log(`[WhatsApp STUB] Would send to ${recipientPhone}: ${payload.titleFr}`);
  return { success: false };
}
