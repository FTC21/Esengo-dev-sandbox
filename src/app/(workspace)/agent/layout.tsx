export default function AgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="mx-auto max-w-lg px-4 py-6 sm:max-w-none sm:px-6">{children}</div>;
}
