"use client";

import Link from "next/link";
import { ChevronRight, MapPin, Phone, Radio } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatAddressName,
  type SandboxPerson,
} from "@/app/sandbox/_lib/person-name";

// sandbox: flip to preview empty state
const SHOW_EMPTY = false;

const CALENDAR_ROUTE = "/sandbox/mobile-calendar";

const DAYS = [
  { label: "Lun", num: 27, active: false, dot: true },
  { label: "Mar", num: 28, active: true, dot: false },
  { label: "Mer", num: 29, active: false, dot: true },
  { label: "Jeu", num: 30, active: false, dot: false },
  { label: "Ven", num: 31, active: false, dot: true },
  { label: "Sam", num: 1, active: false, dot: false },
  { label: "Dim", num: 2, active: false, dot: false },
] as const;

type Person = SandboxPerson;

const PEOPLE = {
  bamba: { civility: "M.", firstName: "Kouadio", lastName: "Bamba" },
  kone: { civility: "M.", firstName: "Moussa", lastName: "Koné" },
  cisse: { civility: "M.", firstName: "Ibrahim", lastName: "Cissé" },
} as const satisfies Record<string, Person>;

type InteractionType =
  | "call"
  | "meeting"
  | "visit"
  | "whatsapp"
  | "email"
  | "sms";

/** Model-accurate today feed — discriminated union of task, interaction, signal. */
type FeedItem =
  | {
      kind: "task";
      id: string;
      title: string;
      priorityId: "high" | "normal";
      dueDate: string;
      // detail-view only — not rendered on home cards
      category: string;
      assignedUserId?: string;
      isBillable?: boolean;
      estimatedMinutes?: number;
    }
  | {
      kind: "interaction";
      id: string;
      interactionType: InteractionType;
      person: Person;
      isFollowUpDue?: boolean;
      timingLabel?: string;
      daysSinceContact?: number;
    }
  | {
      kind: "signal";
      id: string;
      person: Person;
      signalLabel: string;
      severity: "info" | "attention";
    };

const FEED_ITEMS: FeedItem[] = [
  {
    kind: "interaction",
    id: "bamba-relance",
    interactionType: "call",
    person: PEOPLE.bamba,
    isFollowUpDue: true,
  },
  {
    kind: "interaction",
    id: "kone-visit",
    interactionType: "visit",
    person: PEOPLE.kone,
    timingLabel: "11h00",
  },
  {
    kind: "signal",
    id: "cisse-signal",
    person: PEOPLE.cisse,
    signalLabel: "Sans contact depuis 14 jours",
    severity: "attention",
  },
  {
    kind: "task",
    id: "mandat-riviera",
    title: "Préparer dossier mandat Riviera",
    category: "Administratif",
    priorityId: "high",
    dueDate: "Aujourd'hui",
  },
];

/** Overflow prospects collapsed below the four visible today cards. */
const OVERFLOW_PROSPECT_COUNT = 1;

const LATER_THIS_WEEK = [
  { when: "Demain", label: "Visite Cocody 9h" },
  { when: "Jeudi", label: "Relancer M. Koné" },
  { when: "Vendredi", label: "Visite Plateau 14h" },
] as const;

const EMPTY_PROSPECT_COUNT = 3;

const PROCHAIN = {
  title: "Visite Bd Latrille",
  time: "à 11h00",
  countdown: "dans 1h32",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-1";

const pressMotion =
  "cursor-pointer transition-all duration-200 ease-out motion-reduce:transition-none active:duration-75";

const cardLift = cn(
  "shadow-none will-change-transform",
  "hover:-translate-y-1 hover:shadow-[0_6px_20px_rgba(0,74,198,0.12)]",
  "active:translate-y-0 active:shadow-[0_2px_10px_rgba(0,74,198,0.08)] active:scale-[0.995]",
  "motion-reduce:hover:translate-y-0 motion-reduce:hover:shadow-none motion-reduce:active:scale-100 motion-reduce:active:shadow-none",
);

const cardInteractive = cn(
  pressMotion,
  cardLift,
  focusRing,
  "hover:border-[#004ac6] hover:bg-[#f2f3ff] active:border-[#003ea8] active:bg-[#eaedff]",
);

const prochainInteractive = cn(
  pressMotion,
  cardLift,
  focusRing,
  "group hover:border-[#004ac6] hover:bg-[#e2e7ff] active:border-[#003ea8] active:bg-[#dae2fd]",
);

const dayInteractive = cn(
  pressMotion,
  focusRing,
  "rounded-lg hover:bg-[#f2f3ff] active:bg-[#eaedff]",
);

const actionBtnPrimary = cn(
  pressMotion,
  focusRing,
  "rounded-full bg-[#004ac6] px-3 py-1.5 text-[11px] font-semibold text-white",
  "hover:bg-[#003ea8] active:bg-[#003580]",
);

function getTodayCount(): number {
  if (SHOW_EMPTY) return 0;
  return FEED_ITEMS.length;
}

const typeChipClass =
  "rounded-full bg-[#f8f9fc] px-2 py-0.5 text-[10px] font-medium text-[#434655]";

const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  call: "Appel",
  meeting: "Rendez-vous",
  visit: "Visite",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
};

function interactionPrimaryAction(type: InteractionType): {
  label: string;
  icon: "phone" | "map" | null;
} {
  switch (type) {
    case "call":
    case "whatsapp":
      return { label: "Appeler", icon: "phone" };
    case "visit":
    case "meeting":
      return { label: "Itinéraire", icon: "map" };
    case "email":
    case "sms":
      return { label: "Voir", icon: null };
  }
}

function interactionStatusLine(item: Extract<FeedItem, { kind: "interaction" }>): string {
  if (item.isFollowUpDue) return "Relance aujourd'hui";
  if (item.timingLabel) return item.timingLabel;
  if (item.daysSinceContact) return `Sans contact depuis ${item.daysSinceContact} j`;
  return "";
}

// sandbox: assigné tag removed — see Rno notes (creator vs assignee).

function FeedCardRow({ item }: { item: FeedItem }) {
  if (item.kind === "task") {
    const isHighPriority = item.priorityId === "high";

    return (
      <li>
        <div
          className={cn(
            "rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5 sm:px-3.5 sm:py-3",
            isHighPriority && "border-l-[3px] border-l-[#feae2c]",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                {isHighPriority ? (
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#feae2c]"
                    aria-hidden
                  />
                ) : null}
                <span className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#131b2e] sm:text-base">
                  {item.title}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#434655]">
                {item.dueDate}
              </p>
            </div>
            <button
              type="button"
              className={cn(actionBtnPrimary, "shrink-0")}
              onClick={() => {
                // sandbox: would open task
              }}
            >
              Ouvrir
            </button>
          </div>
        </div>
      </li>
    );
  }

  if (item.kind === "interaction") {
    const actions = interactionPrimaryAction(item.interactionType);
    const PrimaryIcon =
      actions.icon === "map" ? MapPin : actions.icon === "phone" ? Phone : null;
    const statusLine = interactionStatusLine(item);

    return (
      <li>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5 sm:px-3.5 sm:py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#131b2e] sm:text-base">
                {formatAddressName(item.person)}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className={typeChipClass}>
                  {INTERACTION_TYPE_LABELS[item.interactionType]}
                </span>
                {statusLine ? (
                  <span className="text-xs leading-snug text-[#434655]">
                    {statusLine}
                  </span>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              className={cn(
                actionBtnPrimary,
                "shrink-0",
                PrimaryIcon && "inline-flex items-center gap-1",
              )}
              onClick={() => {
                // sandbox: would dial / open directions
              }}
            >
              {PrimaryIcon ? (
                <PrimaryIcon className="h-3 w-3" strokeWidth={2} aria-hidden />
              ) : null}
              {actions.label}
            </button>
          </div>
        </div>
      </li>
    );
  }

  const isAttention = item.severity === "attention";

  return (
    <li>
      <div
        className={cn(
          "rounded-2xl border border-[#E2E8F0] bg-[#faf8ff] px-3 py-2.5 sm:px-3.5 sm:py-3",
          isAttention
            ? "border-l-[3px] border-l-[#feae2c]/70"
            : "border-l-[3px] border-l-[#E2E8F0]",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <Radio
                className="h-3 w-3 shrink-0 text-[#feae2c]/80"
                strokeWidth={1.75}
                aria-hidden
              />
              <span className="text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#131b2e] sm:text-base">
                {formatAddressName(item.person)}
              </span>
            </div>
            <p
              className={cn(
                "mt-0.5 pl-4.5 text-xs leading-snug",
                isAttention ? "font-medium text-[#434655]" : "text-[#434655]",
              )}
            >
              {item.signalLabel}
            </p>
          </div>
          <button
            type="button"
            className={cn(actionBtnPrimary, "inline-flex shrink-0 items-center gap-1")}
            onClick={() => {
              // sandbox: would dial
            }}
          >
            <Phone className="h-3 w-3" strokeWidth={2} aria-hidden />
            Appeler
          </button>
        </div>
      </div>
    </li>
  );
}

export function MobileHome() {
  const todayCount = getTodayCount();

  return (
    <div
      className="min-h-full bg-[#faf8ff] pb-4 text-[13px] leading-snug text-[#434655] sm:text-sm"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="mx-auto w-full max-w-[420px] px-4 pt-1 sm:px-5 sm:pt-2">
        {/* Greeting */}
        <section>
          <h1 className="text-[1.375rem] font-extrabold leading-tight tracking-[-0.03em] text-[#131b2e] sm:text-2xl">
            Bonjour Aminata
          </h1>
          <p className="mt-1 text-xs text-[#434655] sm:mt-1.5 sm:text-[13px]">
            {SHOW_EMPTY ? (
              <>Mardi 28 mai · journée libre</>
            ) : (
              <>
                Mardi 28 mai · {todayCount} chose{todayCount > 1 ? "s" : ""}{" "}
                pour aujourd&apos;hui
              </>
            )}
          </p>
        </section>

        {/* Date strip */}
        <section className="mt-5 sm:mt-6" aria-label="Semaine">
          <div className="flex justify-between gap-0.5">
            {DAYS.map((day) =>
              day.active ? (
                <div
                  key={day.label}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1 py-0.5"
                >
                  <span className="text-[10px] font-semibold text-[#004ac6] sm:text-[11px]">
                    {day.label}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#004ac6] text-xs font-semibold text-white sm:h-9 sm:w-9">
                    {day.num}
                  </span>
                  {day.dot ? (
                    <span
                      className="h-1 w-1 rounded-full bg-[#004ac6] sm:h-1.5 sm:w-1.5"
                      aria-hidden
                    />
                  ) : (
                    <span className="h-1 w-1 sm:h-1.5 sm:w-1.5" aria-hidden />
                  )}
                </div>
              ) : (
                <Link
                  key={day.label}
                  href={CALENDAR_ROUTE}
                  className={cn(
                    "group/day flex min-w-0 flex-1 flex-col items-center gap-1 py-0.5",
                    dayInteractive,
                  )}
                >
                  <span className="text-[10px] font-medium text-[#434655] sm:text-[11px]">
                    {day.label}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] text-xs font-semibold text-[#131b2e] transition-colors duration-200 group-hover/day:border-[#004ac6] group-hover/day:bg-[#f2f3ff] group-active/day:border-[#003ea8] group-active/day:bg-[#eaedff] sm:h-9 sm:w-9">
                    {day.num}
                  </span>
                  {day.dot ? (
                    <span
                      className="h-1 w-1 rounded-full bg-[#004ac6] sm:h-1.5 sm:w-1.5"
                      aria-hidden
                    />
                  ) : (
                    <span className="h-1 w-1 sm:h-1.5 sm:w-1.5" aria-hidden />
                  )}
                </Link>
              ),
            )}
          </div>
          <Link
            href={CALENDAR_ROUTE}
            className={cn(
              "mt-2 flex items-center justify-end gap-0.5 text-[11px] font-medium text-[#004ac6]",
              pressMotion,
              focusRing,
              "rounded-md px-1 py-0.5 hover:underline active:text-[#003ea8]",
            )}
          >
            Voir le calendrier
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          </Link>
        </section>

        {/* Prochain card */}
        {!SHOW_EMPTY && (
          <button
            type="button"
            className={cn(
              "mt-5 flex w-full items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-[#eaedff] px-3.5 py-3 text-left sm:mt-6 sm:gap-4 sm:px-4 sm:py-3.5",
              prochainInteractive,
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#434655]">
                PROCHAIN
              </p>
              <p className="mt-0.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#131b2e] sm:text-base">
                {PROCHAIN.title}
              </p>
              <p className="mt-0.5 text-xs text-[#434655]">
                {PROCHAIN.time} · {PROCHAIN.countdown}
              </p>
            </div>
            <ChevronRight
              className="h-4 w-4 shrink-0 text-[#434655] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[#004ac6] group-active:translate-x-1 sm:h-[18px] sm:w-[18px]"
              strokeWidth={1.5}
              aria-hidden
            />
          </button>
        )}

        {/* Aujourd'hui */}
        <section className="mt-6 sm:mt-7">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[#131b2e] sm:text-lg">
            Aujourd&apos;hui
          </h2>

          {SHOW_EMPTY ? (
            <div className="mt-2.5 rounded-2xl border border-[#E2E8F0] bg-white px-3.5 py-4 sm:mt-3">
              <p className="text-sm font-medium text-[#131b2e]">
                Aucune visite prévue aujourd&apos;hui.
              </p>
              <button
                type="button"
                className={cn(
                  "mt-3 flex w-full items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#f2f3ff] px-3 py-2.5 text-left",
                  cardInteractive,
                )}
              >
                <span>
                  <span className="block text-sm font-semibold text-[#131b2e]">
                    {EMPTY_PROSPECT_COUNT} prospects à relancer
                  </span>
                  <span className="mt-0.5 block text-xs text-[#434655]">
                    Bonne journée pour prospecter
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#004ac6]"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </button>
              <p className="mt-3 text-xs text-[#434655]">
                Votre journée n&apos;est jamais vide — une relance ou une visite
                spontanée peut faire la différence.
              </p>
            </div>
          ) : (
            <ul className="mt-2.5 flex flex-col gap-2.5 sm:mt-3 sm:gap-3">
              {FEED_ITEMS.map((item) => (
                <FeedCardRow key={item.id} item={item} />
              ))}

              {OVERFLOW_PROSPECT_COUNT > 0 ? (
                <li>
                  <button
                    type="button"
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl border border-dashed border-[#E2E8F0] bg-[#faf8ff] px-3 py-2.5 text-left text-xs font-medium text-[#004ac6]",
                      pressMotion,
                      focusRing,
                      "hover:border-[#004ac6]/40 hover:bg-[#f2f3ff] active:bg-[#eaedff]",
                    )}
                  >
                    <span>
                      + {OVERFLOW_PROSPECT_COUNT} autre prospect à relancer
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
                  </button>
                </li>
              ) : null}
            </ul>
          )}
        </section>

        {/* Plus tard cette semaine */}
        <section className="mt-6 sm:mt-7">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[#131b2e] sm:text-lg">
            Plus tard cette semaine
          </h2>
          <ul className="mt-2.5 flex flex-col gap-2 sm:mt-3">
            {LATER_THIS_WEEK.slice(0, 3).map((entry) => (
              <li key={entry.label}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left sm:px-4 sm:py-3",
                    cardInteractive,
                  )}
                >
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-[#004ac6]">
                    {entry.when}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-[#131b2e]">
                    {entry.label}
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-[#434655]"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
