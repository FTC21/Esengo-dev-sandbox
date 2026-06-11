import { BottomTabBar } from "@/components/layout/bottom-tab-bar";

export default function AgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-full w-full max-w-[420px] md:max-w-none">
      <div className="px-0 py-0 md:px-0 md:py-0">{children}</div>
      <BottomTabBar portal="agent" withSpacer />
    </div>
  );
}
