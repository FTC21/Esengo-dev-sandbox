import { BottomTabBar } from "@/components/layout/bottom-tab-bar";

export default function AgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-screen max-w-lg">
      <div className="px-4 py-4">{children}</div>
      <div className="md:hidden">
        <BottomTabBar portal="agent" withSpacer />
      </div>
    </div>
  );
}
