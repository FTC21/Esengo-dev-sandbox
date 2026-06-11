import { BottomTabBar } from "@/components/layout/bottom-tab-bar";

export default function SandboxMobileHomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-[420px] bg-[#faf8ff]">
      {children}
      <BottomTabBar portal="sandbox" withSpacer />
    </div>
  );
}
