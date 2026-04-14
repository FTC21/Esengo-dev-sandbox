import { NotificationList } from "@/components/notifications/notification-list";
import { createTRPCContext } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";

export default async function NotificationsPage() {
  const caller = appRouter.createCaller(await createTRPCContext());
  const initialData = await caller.notification.list({ limit: 20 });

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">Notifications</h1>
      </div>
      <NotificationList
        initialData={{
          items: initialData.items.map((item) => ({
            id: item.id,
            titleFr: item.titleFr,
            bodyFr: item.bodyFr,
            severity: item.severity,
            category: item.category,
            signalId: item.signalId,
            readAt: item.readAt ? item.readAt.toISOString() : null,
            threadKey: item.threadKey,
            createdAt: item.createdAt.toISOString(),
          })),
          nextCursor: initialData.nextCursor,
        }}
      />
    </div>
  );
}
