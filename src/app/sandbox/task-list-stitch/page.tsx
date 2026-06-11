import {
  Bell,
  ChevronRight,
  Home,
  ListTodo,
  Plus,
  SlidersHorizontal,
  User,
} from "lucide-react";

type SectionKind = "overdue" | "today" | "upcoming";

type TaskRow = {
  title: string;
  meta: string;
  pill: string;
};

type TaskSection = {
  kind: SectionKind;
  label: string;
  accentColor: string;
  cardBackground: string;
  tasks: TaskRow[];
};

const SECTIONS: TaskSection[] = [
  {
    kind: "overdue",
    label: "EN RETARD (3)",
    accentColor: "#EF4444",
    cardBackground: "#FEF2F2",
    tasks: [
      {
        title: "Relancer le prospect Konan Yao",
        meta: "Villa Cocody",
        pill: "En retard",
      },
      {
        title: "Envoyer devis M. Diallo",
        meta: "Plateau",
        pill: "Hier",
      },
      {
        title: "Vérifier contrat SOTRA",
        meta: "Zone 4",
        pill: "20 nov",
      },
    ],
  },
  {
    kind: "today",
    label: "AUJOURD'HUI (5)",
    accentColor: "#10B981",
    cardBackground: "#ffffff",
    tasks: [
      {
        title: "Appeler M. Bamba",
        meta: "Équipe Ventes",
        pill: "14:00",
      },
      {
        title: "Rendez-vous Cité Palmeraie",
        meta: "Visite terrain",
        pill: "16:30",
      },
    ],
  },
  {
    kind: "upcoming",
    label: "À VENIR (8)",
    accentColor: "#9CA3AF",
    cardBackground: "#ffffff",
    tasks: [
      {
        title: "Visite villa Riviera",
        meta: "Équipe Ventes",
        pill: "24 nov",
      },
      {
        title: "Réunion d'équipe régionale",
        meta: "Bureau central",
        pill: "25 nov",
      },
    ],
  },
];

function titleClasses(kind: SectionKind): string {
  const base = "truncate text-base leading-snug";
  switch (kind) {
    case "overdue":
      return `${base} font-bold text-[#1b1b24]`;
    case "today":
      return `${base} font-semibold text-[#1b1b24]`;
    case "upcoming":
      return `${base} font-medium text-[#9CA3AF]`;
  }
}

function pillClasses(kind: SectionKind): string {
  const base =
    "shrink-0 rounded-full px-2 py-1 text-xs font-semibold leading-none";
  switch (kind) {
    case "overdue":
      return `${base} bg-[#FEF2F2] text-[#EF4444]`;
    case "today":
      return `${base} bg-[#ECFDF5] text-[#10B981]`;
    case "upcoming":
      return `${base} bg-[#F3F4F6] text-[#6B7280]`;
  }
}

function TaskCard({ section }: { section: TaskSection }) {
  return (
    <div
      className="overflow-hidden rounded-2xl shadow-[0px_4px_12px_rgba(0,0,0,0.05)]"
      style={{
        backgroundColor: section.cardBackground,
        borderLeft: `3px solid ${section.accentColor}`,
      }}
    >
      {section.tasks.map((task, index) => (
        <div key={task.title}>
          {index > 0 ? (
            <div className="mx-3 border-t border-[#E5E7EB] sm:mx-4" />
          ) : null}
          <div className="flex min-h-12 cursor-default items-center gap-2 px-3 py-3 sm:min-h-[48px] sm:px-4 sm:py-3">
            <div className="min-w-0 flex-1">
              <p className={titleClasses(section.kind)}>{task.title}</p>
              <p className="mt-0.5 truncate text-[13px] font-normal text-[#464555]">
                {task.meta}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <span className={pillClasses(section.kind)}>{task.pill}</span>
              <ChevronRight
                className="size-4 shrink-0 text-[#9CA3AF]"
                aria-hidden
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function TaskListStitchSandboxPage() {
  return (
    <div
      className="mx-auto flex min-h-screen max-w-[420px] flex-col font-[family-name:var(--font-inter,'Inter'),system-ui,sans-serif] text-[#1b1b24]"
      style={{ backgroundColor: "#fcf8ff", fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      <header className="relative flex items-center justify-center px-4 pb-2 pt-4">
        <h1 className="text-lg font-semibold text-[#1b1b24]">Tâches</h1>
        <button
          type="button"
          className="absolute right-4 flex size-10 items-center justify-center text-[#464555]"
          aria-label="Filtrer"
        >
          <SlidersHorizontal className="size-5" strokeWidth={2} />
        </button>
      </header>

      <main className="flex-1 space-y-3 overflow-y-auto px-4 pb-36 pt-2">
        {SECTIONS.map((section) => (
          <section key={section.kind} className="space-y-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.05em] text-[#464555]">
              {section.label}
            </h2>
            <TaskCard section={section} />
          </section>
        ))}
      </main>

      <div className="fixed bottom-[72px] left-1/2 z-10 w-full max-w-[420px] -translate-x-1/2 px-4">
        <button
          type="button"
          className="w-full rounded-full bg-[#3525cd] py-3 text-sm font-semibold text-white shadow-[0px_4px_12px_rgba(53,37,205,0.25)]"
        >
          + Nouvelle tâche
        </button>
      </div>

      <nav
        className="fixed bottom-0 left-1/2 z-10 flex w-full max-w-[420px] -translate-x-1/2 items-end justify-around border-t border-[#E5E7EB] bg-white px-2 pb-2 pt-2"
        aria-label="Navigation principale"
      >
        <TabItem icon={Home} label="Accueil" active={false} />
        <TabItem icon={ListTodo} label="Tâches" active />
        <button
          type="button"
          className="-mt-5 flex size-12 items-center justify-center rounded-full bg-[#3525cd] text-white shadow-[0px_4px_12px_rgba(53,37,205,0.3)]"
          aria-label="Créer"
        >
          <Plus className="size-6" strokeWidth={2.5} />
        </button>
        <TabItem icon={Bell} label="Alertes" active={false} />
        <TabItem icon={User} label="Profil" active={false} />
      </nav>
    </div>
  );
}

function TabItem({
  icon: Icon,
  label,
  active,
}: {
  icon: typeof Home;
  label: string;
  active: boolean;
}) {
  const color = active ? "#3525cd" : "#464555";
  return (
    <button
      type="button"
      className="flex min-w-[56px] flex-col items-center gap-0.5 py-1"
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-5" style={{ color }} strokeWidth={active ? 2.25 : 2} />
      <span
        className="text-[10px] font-medium leading-tight"
        style={{ color }}
      >
        {label}
      </span>
    </button>
  );
}
