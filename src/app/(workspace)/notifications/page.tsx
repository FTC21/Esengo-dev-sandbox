import { NotificationList } from "@/components/notifications/notification-list";
import { TrustConsole } from "@/components/dq/trust-console";
import { createTRPCContext } from "@/server/trpc/init";
import { appRouter } from "@/server/trpc/router";
import { getWorkspaceUser } from "@/server/workspace-user";
import { PermissionHandle } from "@/shared/constants/permissions";

export default async function NotificationsPage() {
  const caller = appRouter.createCaller(await createTRPCContext());
  const initialData = await caller.notification.list({ limit: 20 });
  const user = await getWorkspaceUser();
  const canViewTrust = [
    PermissionHandle.VIEW_TEAM_RECORDS,
    PermissionHandle.VIEW_DEPARTMENT_RECORDS,
    PermissionHandle.VIEW_ENTERPRISE_RECORDS,
  ].some((permission) => user.permissions.includes(permission));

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
      {canViewTrust ? (
        <section className="mt-6 border-t border-gray-200 pt-6">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">Confiance des donnees</h2>
          <TrustConsole />
        </section>
      ) : null}
    </div>
  );
}
