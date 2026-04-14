import type { prisma } from "@/lib/prisma";
import { buildBody, buildTitle } from "@/server/notifications/message-builder";
import { resolveChannels } from "@/server/notifications/channel-resolver";
import { buildThreadKey } from "@/server/notifications/thread-key";

type SignalEvent =
  | "opened"
  | "acknowledged"
  | "investigating"
  | "resolved"
  | "escalated";

type NotificationCategory = "signal" | "infrastructure" | "governance" | "system";

interface SignalPayload {
  id: string;
  organizationId: string;
  signalHandle: string;
  kpiHandle: string;
  severityLevel: string;
  scopeKey?: string | null;
  kpiValue?: number | null;
  thresholdValue?: number | null;
  evaluatedAt: Date;
}

interface Recipient {
  id: string;
  phone?: string | null;
  email?: string | null;
}

export async function dispatchNotification(
  db: typeof prisma,
  signal: SignalPayload,
  event: SignalEvent,
  recipient: Recipient,
  category: NotificationCategory = "signal",
): Promise<void> {
  const channels = resolveChannels(event, signal.severityLevel);
  const prefs = await db.notificationPreference.findUnique({
    where: { userId: recipient.id },
  });

  const wantsWhatsApp = channels.whatsapp && (prefs?.whatsappEnabled ?? true);
  const wantsEmail = channels.email && (prefs?.emailEnabled ?? true);

  const notification = await db.notification.create({
    data: {
      organizationId: signal.organizationId,
      signalId: signal.id,
      signalHandle: signal.signalHandle,
      recipientUserId: recipient.id,
      titleFr: buildTitle(signal),
      bodyFr: buildBody(signal, event),
      severity: signal.severityLevel,
      category,
      channelInApp: true,
      channelWhatsApp: wantsWhatsApp,
      channelEmail: wantsEmail,
      deliveredInApp: true,
      threadKey: buildThreadKey(signal),
    },
  });

  if (wantsWhatsApp && recipient.phone) {
    await queueExternalDelivery(db, notification.id, "whatsapp", {
      phone: recipient.phone,
      titleFr: notification.titleFr,
      bodyFr: notification.bodyFr,
      severity: signal.severityLevel,
      category: notification.category,
      kpiHandle: signal.kpiHandle,
    });
  }

  if (wantsEmail && recipient.email) {
    await queueExternalDelivery(db, notification.id, "email", {
      email: recipient.email,
      titleFr: notification.titleFr,
      bodyFr: notification.bodyFr,
      severity: signal.severityLevel,
      category: notification.category,
      kpiHandle: signal.kpiHandle,
    });
  }
}

async function queueExternalDelivery(
  db: typeof prisma,
  notificationId: string,
  channel: "whatsapp" | "email",
  recipientData: Record<string, unknown>,
): Promise<void> {
  try {
    const dataJson = JSON.stringify(recipientData);
    await db.$executeRaw`
      INSERT INTO public.notification_delivery_queue
        (notification_id, channel, recipient_data)
      VALUES (${notificationId}, ${channel}, ${dataJson}::jsonb)
      ON CONFLICT (notification_id, channel) DO NOTHING
    `;
  } catch (error) {
    console.error(`Failed to queue ${channel} delivery for ${notificationId}:`, error);
  }
}
