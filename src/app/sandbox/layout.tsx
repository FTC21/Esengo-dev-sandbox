import { SandboxReturnButton } from "@/components/sandbox/sandbox-return-button";

export default function SandboxLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <SandboxReturnButton />
    </>
  );
}
