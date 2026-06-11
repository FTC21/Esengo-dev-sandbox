import Link from "next/link";

const SANDBOX_SCREENS = [
  {
    label: "Mobile Home",
    href: "/sandbox/mobile-home",
    description: "Agent home launchpad — plan my day prototype",
  },
  {
    label: "Fiche client",
    href: "/sandbox/mobile-client",
    description: "Client contact record — identity, interactions, follow-up, quick-log",
  },
  {
    label: "Liste clients",
    href: "/sandbox/mobile-clients",
    description: "Client directory — search, filters, relance triage, A–Z grouping",
  },
  {
    label: "Home Desktop",
    href: "/sandbox/home-desktop",
    description: "Agent desktop home — widget dashboard prototype",
  },
  {
    label: "Task List (Stitch)",
    href: "/sandbox/task-list-stitch",
    description: "Task list with section grouping — Stitch prototype",
  },
  {
    label: "Calendar",
    href: "/sandbox/calendar",
    description: "Calendar views (month, week, day)",
  },
  {
    label: "Mobile Profile",
    href: "/sandbox/mobile-profile",
    description: "Agent profile drill-down hub — mobile Settings pattern",
  },
  {
    label: "Desktop Profile",
    href: "/sandbox/desktop-profile",
    description: "Agent profile card-grid hub — desktop counterpart",
  },
  {
    label: "Desktop Performance",
    href: "/sandbox/desktop-performance",
    description: "Agent performance dashboard — desktop prototype",
  },
] as const;

export default function SandboxIndexPage() {
  return (
    <div
      className="mx-auto min-h-screen max-w-lg bg-[#faf8ff] px-4 py-10"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[#131b2e]">
          Sandbox
        </h1>
        <p className="mt-2 text-sm text-[#434655]">
          Throwaway UI experiments — not production routes.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {SANDBOX_SCREENS.map((screen) => (
          <li key={screen.href}>
            <Link
              href={screen.href}
              className="block rounded-lg border border-[#E2E8F0] bg-white px-4 py-3 transition-colors hover:border-[#004ac6]/30 hover:bg-[#f2f3ff]"
            >
              <span className="text-sm font-medium text-[#004ac6]">
                {screen.label}
              </span>
              <span className="mt-0.5 block text-xs text-[#434655]">
                {screen.description}
              </span>
              <span className="mt-1 block font-mono text-[11px] text-[#64748b]">
                {screen.href}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
