"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Responsive, WidthProvider } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import {
  ChevronRight,
  GripVertical,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PERFORMANCE_ROUTE = "/sandbox/desktop-performance";

// sandbox: customizable dashboard not offered.

const ResponsiveGridLayout = WidthProvider(Responsive);

type GridLayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
};

type GridLayouts = Record<string, GridLayoutItem[]>;

const LIGHT = {
  pageBg: "#faf8ff",
  surface: "#ffffff",
  border: "#E2E8F0",
  primary: "#004ac6",
  primaryTint: "#eaedff",
  amber: "#feae2c",
  amberTint: "#fff4e0",
  green: "#007e37",
  textPrimary: "#131b2e",
  textSecondary: "#434655",
  hoverTint: "#f2f3ff",
};

const DARK = {
  pageBg: "#0f1320",
  surface: "#1a2032",
  border: "#2a3142",
  primary: "#5b8def",
  primaryTint: "#1e2840",
  amber: "#fbbf24",
  amberTint: "#3a2f1a",
  green: "#34d399",
  textPrimary: "#e8ebf2",
  textSecondary: "#9aa3b8",
  hoverTint: "#222a40",
};

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:ring-offset-2";

const HOVER_INTERACTIVE =
  "transition-colors duration-200 hover:border-[var(--primary)] hover:bg-[var(--hover-tint)]";

const DRAG_BODY_CLASSES = ["cursor-grabbing", "select-none"] as const;

const DISPLAY_NAME_FORMAT = "civility-surname" as const;

type Person = {
  firstName: string;
  surname: string;
  civility: string;
};

function formatPersonName(person: Person): string {
  if (DISPLAY_NAME_FORMAT === "civility-surname") {
    return `${person.civility} ${person.surname}`;
  }
  return `${person.firstName} ${person.surname}`;
}

const PEOPLE = {
  bamba: { firstName: "Kouadio", surname: "Bamba", civility: "M." },
  kone: { firstName: "Moussa", surname: "Koné", civility: "M." },
  cisse: { firstName: "Ibrahim", surname: "Cissé", civility: "M." },
} as const satisfies Record<string, Person>;

type InteractionType =
  | "call"
  | "meeting"
  | "visit"
  | "whatsapp"
  | "email"
  | "sms";

const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  call: "Appel",
  meeting: "Rendez-vous",
  visit: "Visite",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
};

type WorkItem =
  | {
      objectType: "task";
      id: string;
      title: string;
      dueLabel: string;
      dueClass: string;
      priorityId?: "high" | "normal";
    }
  | {
      objectType: "interaction";
      id: string;
      interactionType: InteractionType;
      clientName: string;
      dueLabel: string;
      dueClass: string;
      priorityId?: "high" | "normal";
    };

type TaskSection = {
  label: string;
  count: number;
  labelClass: string;
  items: WorkItem[];
};

const TYPE_CHIP_CLASS =
  "shrink-0 rounded-full bg-[var(--hover-tint)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]";

const TASK_SECTIONS: TaskSection[] = [
  {
    label: "En retard",
    count: 2,
    labelClass: "text-[var(--amber)]",
    items: [
      {
        objectType: "interaction",
        id: "bamba-relance-overdue",
        interactionType: "call",
        clientName: formatPersonName(PEOPLE.bamba),
        dueLabel: "Hier",
        dueClass: "bg-[var(--amber-tint)] text-[var(--text-primary)]",
        priorityId: "high",
      },
      {
        objectType: "task",
        id: "mandat-riviera",
        title: "Signature mandat Riviera",
        dueLabel: "20 mai",
        dueClass: "bg-[var(--amber-tint)] text-[var(--text-primary)]",
        priorityId: "high",
      },
    ],
  },
  {
    label: "Aujourd'hui",
    count: 3,
    labelClass: "text-[var(--primary)]",
    items: [
      {
        objectType: "interaction",
        id: "latrille-visit",
        interactionType: "visit",
        clientName: "Bd Latrille",
        dueLabel: "11:00",
        dueClass: "bg-[var(--primary-tint)] text-[var(--primary)]",
      },
      {
        objectType: "interaction",
        id: "cisse-meeting",
        interactionType: "meeting",
        clientName: formatPersonName(PEOPLE.cisse),
        dueLabel: "14:30",
        dueClass: "bg-[var(--primary-tint)] text-[var(--primary)]",
      },
      {
        objectType: "task",
        id: "prep-dossier",
        title: "Préparer dossier mandat Riviera",
        dueLabel: "Aujourd'hui",
        dueClass: "bg-[var(--primary-tint)] text-[var(--primary)]",
        priorityId: "normal",
      },
    ],
  },
  {
    label: "À venir",
    count: 4,
    labelClass: "text-[var(--text-secondary)]",
    items: [
      {
        objectType: "interaction",
        id: "bamba-relance-upcoming",
        interactionType: "call",
        clientName: formatPersonName(PEOPLE.bamba),
        dueLabel: "Demain",
        dueClass: "bg-[var(--hover-tint)] text-[var(--text-secondary)]",
      },
      {
        objectType: "interaction",
        id: "cocody-visit",
        interactionType: "visit",
        clientName: "Villa Cocody",
        dueLabel: "30 mai",
        dueClass: "bg-[var(--hover-tint)] text-[var(--text-secondary)]",
      },
    ],
  },
];

const PIPELINE_STAGES = [
  { stage: "Nouveau", count: 4 },
  { stage: "Qualifié", count: 2 },
  { stage: "Proposition", count: 1 },
  { stage: "Gagné", count: 1 },
] as const;

const PIPELINE_ROWS = [
  { name: "Villa Cocody", value: "45 M F CFA", stage: "Qualifié" },
  { name: "Bureau Plateau", value: "12 M F CFA", stage: "Proposition" },
  { name: "Appart Marcory", value: "28 M F CFA", stage: "Nouveau" },
] as const;

const WEEK_STATS = [
  { value: "8", valueClass: "text-[var(--primary)]", label: "Interactions" },
  { value: "2", valueClass: "text-[var(--text-primary)]", label: "Visites" },
  { value: "1", valueClass: "text-[var(--green)]", label: "Mandat signé" },
] as const;

const SIGNAL_ROWS = [
  {
    title: "Prospect Cissé refroidi",
    meta: "Sans contact depuis 14 jours",
    dotClass: "bg-[var(--amber)]",
  },
  {
    title: "Mandat Riviera en attente",
    meta: "Signature non reçue · 5 jours",
    dotClass: "bg-[var(--amber)]",
  },
  {
    title: "Visite Bd Latrille",
    meta: "Rappel dans 1h32",
    dotClass: "bg-[var(--primary)]",
  },
] as const;

type WidgetKey =
  | "mesTaches"
  | "pipeline"
  | "bilan"
  | "prochain"
  | "signaux";

const WIDGET_IDS: WidgetKey[] = [
  "mesTaches",
  "pipeline",
  "bilan",
  "prochain",
  "signaux",
];

// Layout is in-session only (drag + resize). Persisting it (localStorage or backend) is a future enhancement.
const DEFAULT_LAYOUTS: GridLayouts = {
  lg: [
    { i: "mesTaches", x: 0, y: 0, w: 6, h: 11, minW: 4, minH: 6 },
    { i: "pipeline", x: 6, y: 0, w: 6, h: 7, minW: 3, minH: 5 },
    { i: "bilan", x: 6, y: 7, w: 6, h: 4, minW: 3, minH: 4 },
    { i: "prochain", x: 0, y: 11, w: 4, h: 3, minW: 3, minH: 2 },
    { i: "signaux", x: 4, y: 11, w: 8, h: 5, minW: 4, minH: 4 },
  ],
  sm: [
    { i: "mesTaches", x: 0, y: 0, w: 1, h: 11 },
    { i: "pipeline", x: 0, y: 11, w: 1, h: 7 },
    { i: "bilan", x: 0, y: 18, w: 1, h: 4 },
    { i: "prochain", x: 0, y: 22, w: 1, h: 3 },
    { i: "signaux", x: 0, y: 25, w: 1, h: 5 },
  ],
};

type SelectedWorkItem = WorkItem & { sectionLabel: string };

function workItemLabel(item: WorkItem): string {
  return item.objectType === "task" ? item.title : item.clientName;
}

function workItemTypeChip(item: WorkItem): string {
  if (item.objectType === "task") return "Tâche";
  return INTERACTION_TYPE_LABELS[item.interactionType];
}

type TaskStatut = "À faire" | "En cours" | "Terminé";
type TaskPriorite = "Basse" | "Moyenne";

function getDefaultStatut(sectionLabel: string): TaskStatut {
  if (sectionLabel === "Aujourd'hui") return "En cours";
  if (sectionLabel === "Terminé") return "Terminé";
  return "À faire";
}

function CardShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[var(--border)] bg-[var(--surface)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

function PageHeader({
  dark,
  onToggleTheme,
}: {
  dark: boolean;
  onToggleTheme: () => void;
}) {
  return (
    <header className="flex flex-col gap-4 py-6 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between lg:py-8">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)] lg:text-3xl">
          Bonjour Aminata
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">Mardi 28 mai</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <button
          type="button"
          className={cn(
            "rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]",
            FOCUS_RING,
            HOVER_INTERACTIVE,
          )}
        >
          Ma semaine
        </button>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          0 tâches terminées
        </span>
        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          1 collaborateur
        </span>
        {/* Theme is in-session only; a real implementation would use a theme provider + persisted preference. */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]",
            FOCUS_RING,
            HOVER_INTERACTIVE,
          )}
        >
          {dark ? (
            <Sun className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
          ) : (
            <Moon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
          )}
        </button>
      </div>
    </header>
  );
}

function MesTachesWidget({
  onItemClick,
}: {
  onItemClick: (item: SelectedWorkItem) => void;
}) {
  return (
    <CardShell className="flex h-full min-h-0 flex-col p-5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Mes tâches</h2>
        <button
          type="button"
          className={cn(
            "text-xs font-semibold text-[var(--primary)]",
            FOCUS_RING,
            "rounded-md px-1 py-0.5 transition-opacity hover:opacity-80",
          )}
        >
          Voir tout
        </button>
      </div>

      <div className="mt-4 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto">
        {TASK_SECTIONS.map((section) => (
          <div key={section.label}>
            <p
              className={cn(
                "text-xs font-semibold uppercase tracking-wide",
                section.labelClass,
              )}
            >
              {section.label} ({section.count})
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {section.items.map((item) => {
                const isHighPriority = item.priorityId === "high";

                return (
                  <li key={`${section.label}-${item.id}`}>
                    <button
                      type="button"
                      onClick={() =>
                        onItemClick({ ...item, sectionLabel: section.label })
                      }
                      className={cn(
                        "flex w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-left",
                        FOCUS_RING,
                        HOVER_INTERACTIVE,
                        isHighPriority && "border-l-[3px] border-l-[var(--amber)]",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--text-primary)]">
                        {workItemLabel(item)}
                      </span>
                      <span className={TYPE_CHIP_CLASS}>
                        {workItemTypeChip(item)}
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          item.dueClass,
                        )}
                      >
                        {item.dueLabel}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </CardShell>
  );
}

function PipelineWidget() {
  return (
    <CardShell className="flex h-full min-h-0 flex-col p-5">
      <h2 className="shrink-0 text-lg font-semibold text-[var(--text-primary)]">Pipeline</h2>

      <ul className="mt-4 flex shrink-0 flex-col gap-2 border-b border-[var(--border)] pb-4">
        {PIPELINE_STAGES.map((item) => (
          <li
            key={item.stage}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-[var(--text-secondary)]">{item.stage}</span>
            <span className="font-semibold tabular-nums text-[var(--text-primary)]">
              {item.count}
            </span>
          </li>
        ))}
      </ul>

      <ul className="mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {PIPELINE_ROWS.map((row) => (
          <li key={row.name}>
            <button
              type="button"
              className={cn(
                "flex w-full flex-col gap-1 rounded-xl border border-[var(--border)] px-3 py-2.5 text-left sm:flex-row sm:items-center sm:justify-between",
                FOCUS_RING,
                HOVER_INTERACTIVE,
              )}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[var(--text-primary)]">
                  {row.name}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">{row.value}</span>
              </span>
              <span className="w-fit shrink-0 rounded-full bg-[var(--primary-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                {row.stage}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

function BilanSemaineWidget() {
  return (
    <Link
      href={PERFORMANCE_ROUTE}
      className={cn(
        "group flex h-full min-h-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors duration-200",
        FOCUS_RING,
        "hover:border-[var(--primary)] hover:bg-[var(--hover-tint)]",
      )}
    >
      <div className="flex shrink-0 items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Bilan de la semaine
          </h2>
          <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">depuis lundi</p>
        </div>
        <span className="shrink-0 text-[10px] font-semibold text-[var(--primary)] transition-opacity group-hover:opacity-80">
          Voir ma performance →
        </span>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 overflow-auto rounded-xl border border-[var(--border)]">
        {WEEK_STATS.map((stat, index) => (
          <div
            key={stat.label}
            className={cn(
              "flex flex-1 flex-col items-center justify-center px-2 py-3",
              index > 0 && "border-l border-[var(--border)]",
            )}
          >
            <span
              className={cn(
                "text-xl font-bold leading-none",
                stat.valueClass,
              )}
            >
              {stat.value}
            </span>
            <span className="mt-0.5 text-center text-[10px] text-[var(--text-secondary)]">
              {stat.label}
            </span>
          </div>
        ))}
      </div>
    </Link>
  );
}

function ProchainWidget() {
  return (
    <button
      type="button"
      className={cn(
        "flex h-full w-full items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--primary-tint)] p-5 text-left",
        FOCUS_RING,
        "transition-colors duration-200 hover:border-[var(--primary)] hover:bg-[var(--hover-tint)]",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          PROCHAIN
        </p>
        <p className="mt-1 text-base font-semibold text-[var(--text-primary)] lg:text-lg">
          Visite Bd Latrille
        </p>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">à 11h00 · dans 1h32</p>
      </div>
      <ChevronRight
        className="h-5 w-5 shrink-0 text-[var(--text-secondary)]"
        strokeWidth={1.5}
        aria-hidden
      />
    </button>
  );
}

function SignauxWidget() {
  return (
    <CardShell className="flex h-full min-h-0 flex-col p-5">
      <div className="flex shrink-0 items-center gap-2">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Signaux</h2>
        <span className="rounded-full bg-[var(--amber-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--text-primary)]">
          3
        </span>
      </div>

      <ul className="mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
        {SIGNAL_ROWS.map((signal) => (
          <li key={signal.title}>
            <button
              type="button"
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border border-[var(--border)] px-3 py-2.5 text-left",
                FOCUS_RING,
                HOVER_INTERACTIVE,
              )}
            >
              <span
                className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", signal.dotClass)}
                aria-hidden
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[var(--text-primary)]">
                  {signal.title}
                </span>
                <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                  {signal.meta}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

function GridWidget({
  isDraggingGlobal,
  children,
}: {
  isDraggingGlobal: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid-widget-shell group relative h-full select-none">
      <button
        type="button"
        aria-label="Réorganiser le widget"
        className={cn(
          "widget-drag-handle absolute right-3 top-3 z-20 flex h-8 w-8 cursor-grab items-center justify-center rounded-md text-[var(--text-secondary)] opacity-0 transition-opacity duration-200 active:cursor-grabbing",
          "group-hover:opacity-100",
          FOCUS_RING,
          "hover:bg-[var(--hover-tint)] hover:text-[var(--primary)]",
          "[-webkit-tap-highlight-color:transparent]",
          isDraggingGlobal && "cursor-grabbing",
        )}
      >
        <GripVertical className="h-4 w-4" strokeWidth={1.5} aria-hidden />
      </button>
      <div className="grid-widget-card h-full min-h-0">{children}</div>
    </div>
  );
}

function TaskEditModal({
  item,
  onClose,
}: {
  item: SelectedWorkItem;
  onClose: () => void;
}) {
  const [titre, setTitre] = useState(workItemLabel(item));
  const [statut, setStatut] = useState<TaskStatut>(
    getDefaultStatut(item.sectionLabel),
  );
  const [echeance, setEcheance] = useState(item.dueLabel);
  const [priorite, setPriorite] = useState<TaskPriorite>(
    item.priorityId === "high" ? "Moyenne" : "Basse",
  );
  const [description, setDescription] = useState("");

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const handleSave = () => {
    // Static edit modal. Wiring to updateTask is a future enhancement (governed; out of sandbox scope).
    onClose();
  };

  const fieldClass = cn(
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)]",
    FOCUS_RING,
    "transition-colors hover:border-[var(--primary)]",
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Fermer la fenêtre"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          item.objectType === "task"
            ? "Modifier la tâche"
            : "Modifier l'interaction"
        }
        className="relative z-10 w-full max-w-[520px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {item.objectType === "task"
              ? "Modifier la tâche"
              : "Modifier l'interaction"}
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-secondary)]",
              FOCUS_RING,
              "transition-colors hover:bg-[var(--hover-tint)] hover:text-[var(--primary)]",
            )}
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Titre</span>
            <input
              type="text"
              value={titre}
              onChange={(event) => setTitre(event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Statut</span>
            <select
              value={statut}
              onChange={(event) =>
                setStatut(event.target.value as TaskStatut)
              }
              className={fieldClass}
            >
              <option value="À faire">À faire</option>
              <option value="En cours">En cours</option>
              <option value="Terminé">Terminé</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Échéance
            </span>
            <input
              type="text"
              value={echeance}
              onChange={(event) => setEcheance(event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Priorité
            </span>
            <select
              value={priorite}
              onChange={(event) =>
                setPriorite(event.target.value as TaskPriorite)
              }
              className={fieldClass}
            >
              <option value="Basse">Basse</option>
              <option value="Moyenne">Moyenne</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Description
            </span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Ajouter des détails sur la tâche…"
              rows={3}
              className={cn(fieldClass, "resize-y")}
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--text-secondary)]",
              FOCUS_RING,
              HOVER_INTERACTIVE,
            )}
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={cn(
              "rounded-full bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white",
              FOCUS_RING,
              "transition-[filter] duration-200 hover:brightness-90",
            )}
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

function renderWidget(
  key: WidgetKey,
  onItemClick: (item: SelectedWorkItem) => void,
) {
  switch (key) {
    case "mesTaches":
      return <MesTachesWidget onItemClick={onItemClick} />;
    case "pipeline":
      return <PipelineWidget />;
    case "bilan":
      return <BilanSemaineWidget />;
    case "prochain":
      return <ProchainWidget />;
    case "signaux":
      return <SignauxWidget />;
  }
}

function clearDragBodyClasses() {
  for (const className of DRAG_BODY_CLASSES) {
    document.body.classList.remove(className);
  }
}

function applyDragBodyClasses() {
  for (const className of DRAG_BODY_CLASSES) {
    document.body.classList.add(className);
  }
}

export default function SandboxHomeDesktopPage() {
  const [dark, setDark] = useState(false);
  const t = dark ? DARK : LIGHT;

  const [layouts, setLayouts] = useState<GridLayouts>(DEFAULT_LAYOUTS);
  const [selectedItem, setSelectedItem] = useState<SelectedWorkItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    return () => {
      clearDragBodyClasses();
    };
  }, []);

  const handleLayoutChange = useCallback(
    (_layout: GridLayoutItem[], allLayouts: GridLayouts) => {
      setLayouts(allLayouts);
    },
    [],
  );

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    applyDragBodyClasses();
  }, []);

  const handleDragStop = useCallback(() => {
    setIsDragging(false);
    clearDragBodyClasses();
  }, []);

  const handleItemClick = useCallback((item: SelectedWorkItem) => {
    setSelectedItem(item);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedItem(null);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setDark((prev) => !prev);
  }, []);

  return (
    <div
      className="min-h-full bg-[var(--bg)] text-sm text-[var(--text-secondary)]"
      style={{
        fontFamily: "Inter, system-ui, sans-serif",
        ["--bg" as string]: t.pageBg,
        ["--surface" as string]: t.surface,
        ["--border" as string]: t.border,
        ["--primary" as string]: t.primary,
        ["--primary-tint" as string]: t.primaryTint,
        ["--amber" as string]: t.amber,
        ["--amber-tint" as string]: t.amberTint,
        ["--green" as string]: t.green,
        ["--text-primary" as string]: t.textPrimary,
        ["--text-secondary" as string]: t.textSecondary,
        ["--hover-tint" as string]: t.hoverTint,
      }}
    >
      <style>{`
        .layout .react-grid-item {
          -webkit-tap-highlight-color: transparent;
          user-select: none;
          overflow: visible;
        }

        .layout .react-grid-item > .react-resizable-handle-se {
          position: absolute;
          right: 6px;
          bottom: 6px;
          width: 24px;
          height: 24px;
          padding: 0;
          background: none !important;
          background-image: none !important;
          opacity: 0;
          cursor: se-resize;
          z-index: 10;
          transition: opacity 0.2s ease;
        }

        .layout .react-grid-item:hover > .react-resizable-handle-se {
          opacity: 1;
        }

        .layout .react-grid-item > .react-resizable-handle-se::after {
          content: "";
          position: absolute;
          right: 2px;
          bottom: 2px;
          width: 12px;
          height: 12px;
          border: none;
          background: linear-gradient(
            135deg,
            transparent 42%,
            var(--text-secondary) 42%,
            var(--text-secondary) 46%,
            transparent 46%,
            transparent 54%,
            var(--text-secondary) 54%,
            var(--text-secondary) 58%,
            transparent 58%
          );
          pointer-events: none;
        }

        .layout .react-grid-item.react-draggable-dragging {
          cursor: grabbing;
          background: transparent !important;
        }

        .layout .react-grid-item.resizing {
          background: transparent !important;
        }

        .layout .react-grid-item.react-grid-placeholder {
          background: color-mix(in srgb, var(--primary) 8%, transparent) !important;
          border: 1px dashed var(--text-secondary);
          border-radius: 1rem;
          opacity: 1 !important;
        }

        .layout .react-grid-item.react-draggable-dragging .grid-widget-card > *,
        .layout .react-grid-item.resizing .grid-widget-card > * {
          box-shadow:
            0 10px 15px -3px rgb(0 0 0 / 0.1),
            0 4px 6px -4px rgb(0 0 0 / 0.1);
          outline: 2px solid color-mix(in srgb, var(--primary) 40%, transparent);
          outline-offset: 0;
        }
      `}</style>

      <div className="mx-auto w-full max-w-[1280px] px-6 lg:px-8">
        <PageHeader dark={dark} onToggleTheme={handleToggleTheme} />

        <ResponsiveGridLayout
          className="layout pb-10"
          layouts={layouts}
          breakpoints={{ lg: 1024, sm: 0 }}
          cols={{ lg: 12, sm: 1 }}
          rowHeight={40}
          margin={[24, 24]}
          compactType="vertical"
          preventCollision={false}
          isResizable={true}
          isDraggable={true}
          draggableHandle=".widget-drag-handle"
          onLayoutChange={handleLayoutChange}
          onDragStart={handleDragStart}
          onDragStop={handleDragStop}
        >
          {WIDGET_IDS.map((widgetKey) => (
            <div key={widgetKey}>
              <GridWidget isDraggingGlobal={isDragging}>
                {renderWidget(widgetKey, handleItemClick)}
              </GridWidget>
            </div>
          ))}
        </ResponsiveGridLayout>
      </div>

      {selectedItem ? (
        <TaskEditModal
          key={`${selectedItem.sectionLabel}-${selectedItem.id}`}
          item={selectedItem}
          onClose={handleCloseModal}
        />
      ) : null}
    </div>
  );
}
