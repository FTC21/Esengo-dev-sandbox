"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  MessageCircle,
  Pencil,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  focusRing,
  pageFont,
  pressMotion,
  rowInteractive,
} from "../mobile-profile/_components/styles";
import {
  formatAddressName,
  type SandboxPerson,
} from "../_lib/person-name";

type InteractionType =
  | "call"
  | "meeting"
  | "visit"
  | "whatsapp"
  | "email"
  | "sms";

type ClientInteraction = {
  id: string;
  interactionType: InteractionType;
  eventDate: string;
  interactionSubject: string;
  interactionNotes?: string;
  followUpRequired?: boolean;
  followUpDate?: string;
  sentimentScore?: number;
};

const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  call: "Appel",
  meeting: "Rendez-vous",
  visit: "Visite",
  whatsapp: "WhatsApp",
  email: "Email",
  sms: "SMS",
};

const QUICK_LOG_TYPES: InteractionType[] = [
  "call",
  "visit",
  "meeting",
  "whatsapp",
];

const CLIENT: SandboxPerson & {
  phone: string;
  email: string;
  clientTypeLabel: string;
  notes: string;
  sentimentScore: number;
  openDealStage: "Qualifié";
} = {
  civility: "M.",
  firstName: "Ahmed",
  lastName: "Konan",
  phone: "+225 07 48 32 15 60",
  email: "konan.ahmed@email.ci",
  clientTypeLabel: "Particulier",
  notes:
    "Cherche un 3 pièces Cocody ou Riviera, budget autour de 35 M F CFA. Préfère les visites en matinée.",
  sentimentScore: 4,
  openDealStage: "Qualifié",
};

const INTERACTIONS: ClientInteraction[] = [
  {
    id: "int-1",
    interactionType: "call",
    eventDate: "2026-05-12",
    interactionSubject: "Proposition discutée — appartement Riviera Golf",
    interactionNotes:
      "Intéressé par le 3 pièces au 4e étage. Demande à revoir le plan et les charges de copropriété avant de programmer une seconde visite.",
    followUpRequired: true,
    followUpDate: "2026-06-11",
    sentimentScore: 4,
  },
  {
    id: "int-2",
    interactionType: "visit",
    eventDate: "2026-05-05",
    interactionSubject: "Visite Bd Latrille — résidence Les Palmiers",
    interactionNotes:
      "A visité le bien avec sa conjointe. Apprécie la luminosité et la proximité des écoles. Hésite sur le prix affiché.",
    sentimentScore: 4,
  },
  {
    id: "int-3",
    interactionType: "whatsapp",
    eventDate: "2026-04-28",
    interactionSubject: "Envoi photos et plan appartement Cocody",
    interactionNotes: "A accusé réception, demande un créneau visite la semaine suivante.",
    sentimentScore: 3,
  },
  {
    id: "int-4",
    interactionType: "meeting",
    eventDate: "2026-04-20",
    interactionSubject: "Premier rendez-vous agence Cocody",
    interactionNotes:
      "Présentation du portefeuille actuel. Critères : 3 pièces, parking, sécurité 24h. Budget indicatif communiqué.",
    sentimentScore: 4,
  },
  {
    id: "int-5",
    interactionType: "call",
    eventDate: "2026-04-15",
    interactionSubject: "Premier contact téléphonique",
    interactionNotes: "Prospect issu du bouche-à-oreille. Souhaite acheter pour résidence principale.",
    sentimentScore: 3,
  },
];

const TODAY = "2026-06-11";

const typeChipClass =
  "rounded-full bg-[#f8f9fc] px-2 py-0.5 text-[10px] font-medium text-[#434655]";

const stageChipClass =
  "rounded-full bg-[#eaedff] px-2 py-0.5 text-[10px] font-medium text-[#004ac6]";

const cardClass = "rounded-2xl border border-[#E2E8F0] bg-white";

function formatEventDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  return date.toLocaleDateString("fr-CI", { day: "numeric", month: "short" });
}

function formatFollowUpDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  return date.toLocaleDateString("fr-CI", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function isFollowUpDueToday(followUpDate: string): boolean {
  return followUpDate === TODAY;
}

function relationCue(sentimentScore: number): {
  label: string;
  className: string;
} {
  if (sentimentScore >= 4) {
    return {
      label: "Relation active",
      className: "text-[#434655]",
    };
  }
  if (sentimentScore === 3) {
    return {
      label: "Relation stable",
      className: "text-[#434655]",
    };
  }
  return {
    label: "À relancer",
    className: "text-[#b45309]",
  };
}

function getScheduledFollowUp(): ClientInteraction | undefined {
  return INTERACTIONS.find(
    (item) =>
      item.followUpRequired &&
      item.followUpDate &&
      item.followUpDate >= TODAY,
  );
}

function InteractionTimelineRow({ item }: { item: ClientInteraction }) {
  const [expanded, setExpanded] = useState(false);
  const hasNotes = Boolean(item.interactionNotes?.trim());

  return (
    <li className="relative pl-5">
      <span
        className="absolute left-0 top-2 h-2 w-2 rounded-full bg-[#004ac6]"
        aria-hidden
      />
      <span
        className="absolute bottom-0 left-[3px] top-4 w-px bg-[#E2E8F0] last:hidden"
        aria-hidden
      />
      <div className={cn(cardClass, "px-3 py-2.5")}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={typeChipClass}>
            {INTERACTION_TYPE_LABELS[item.interactionType]}
          </span>
          <span className="text-xs text-[#434655]">
            {formatEventDate(item.eventDate)}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium leading-snug text-[#131b2e]">
          {item.interactionSubject}
        </p>
        {hasNotes ? (
          <div className="mt-1">
            {expanded ? (
              <p className="text-xs leading-relaxed text-[#434655]">
                {item.interactionNotes}
              </p>
            ) : (
              <p className="line-clamp-1 text-xs text-[#434655]">
                {item.interactionNotes}
              </p>
            )}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className={cn(
                "mt-1 inline-flex min-h-[44px] items-center gap-0.5 text-xs font-medium text-[#004ac6]",
                pressMotion,
                focusRing,
                "rounded px-1",
              )}
            >
              {expanded ? (
                <>
                  Réduire
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                </>
              ) : (
                <>
                  Voir les notes
                  <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </li>
  );
}

export default function MobileClientPage() {
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [quickLogType, setQuickLogType] = useState<InteractionType>("call");
  const [quickLogNote, setQuickLogNote] = useState("");
  const [quickLogFollowUp, setQuickLogFollowUp] = useState("");
  const [infosOpen, setInfosOpen] = useState(false);

  const scheduledFollowUp = getScheduledFollowUp();
  const relation = relationCue(CLIENT.sentimentScore);

  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-10 text-sm text-[#434655]"
      style={pageFont}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 pt-4">
        {/* Top bar */}
        <header className="mb-4 flex items-center">
          <Link
            href="/sandbox/mobile-clients"
            className={cn(
              "inline-flex min-h-[44px] items-center gap-1 text-sm font-medium text-[#004ac6]",
              pressMotion,
              focusRing,
              "rounded-lg px-1 hover:bg-[#f2f3ff]",
            )}
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            Clients
          </Link>
        </header>

        {/* 1. Header — identity + contact actions */}
        <section className="mb-5">
          <h1 className="text-xl font-bold text-[#131b2e]">
            {formatAddressName(CLIENT)}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className={typeChipClass}>{CLIENT.clientTypeLabel}</span>
            {CLIENT.openDealStage ? (
              <span className={stageChipClass}>
                Prospect · {CLIENT.openDealStage}
              </span>
            ) : null}
          </div>
          <p className={cn("mt-2 text-xs", relation.className)}>
            {relation.label}
          </p>

          <p className="mt-3 text-base font-semibold tracking-wide text-[#131b2e]">
            {CLIENT.phone}
          </p>
          {CLIENT.email ? (
            <p className="mt-0.5 text-xs text-[#434655]">{CLIENT.email}</p>
          ) : null}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                // sandbox: would dial
              }}
              className={cn(
                "inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#004ac6] text-sm font-semibold text-white",
                pressMotion,
                focusRing,
                "hover:bg-[#003ea8] active:bg-[#003580]",
              )}
            >
              <Phone className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              Appeler
            </button>
            <button
              type="button"
              onClick={() => {
                // sandbox: would open WhatsApp
              }}
              className={cn(
                "inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-sm font-semibold text-white",
                pressMotion,
                focusRing,
                "hover:bg-[#20BD5A] active:bg-[#1DA851]",
              )}
            >
              <MessageCircle className="h-5 w-5" strokeWidth={1.5} aria-hidden />
              WhatsApp
            </button>
          </div>
        </section>

        {/* 2. Prochaine relance */}
        <section className="mb-5">
          {scheduledFollowUp?.followUpDate ? (
            <div
              className={cn(
                cardClass,
                "mb-3 px-4 py-3",
                isFollowUpDueToday(scheduledFollowUp.followUpDate) &&
                  "border-[#feae2c] bg-[#fffbeb]",
              )}
            >
              <p
                className={cn(
                  "text-sm font-medium text-[#131b2e]",
                  isFollowUpDueToday(scheduledFollowUp.followUpDate) &&
                    "text-[#b45309]",
                )}
              >
                {isFollowUpDueToday(scheduledFollowUp.followUpDate)
                  ? "Relance à faire aujourd'hui"
                  : `Relance prévue · ${formatFollowUpDate(scheduledFollowUp.followUpDate)}`}
              </p>
              <p className="mt-0.5 text-xs text-[#434655]">
                Suite à l&apos;appel du {formatEventDate(scheduledFollowUp.eventDate)}
              </p>
            </div>
          ) : null}
          <button
            type="button"
            onClick={() => {
              // sandbox: would open follow-up scheduler
            }}
            className={cn(
              "flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#004ac6] bg-[#f2f3ff] text-sm font-medium text-[#004ac6]",
              pressMotion,
              focusRing,
              "hover:bg-[#eaedff] active:bg-[#dae2fd]",
            )}
          >
            <Calendar className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            Planifier une relance
          </button>
        </section>

        {/* 3. Historique — interaction timeline */}
        <section className="mb-5">
          <h2 className="mb-3 text-sm font-semibold text-[#131b2e]">
            Historique
          </h2>
          <ol className="space-y-3">
            {INTERACTIONS.map((item) => (
              <InteractionTimelineRow key={item.id} item={item} />
            ))}
          </ol>
        </section>

        {/* 4. Quick-log */}
        <section className="mb-5">
          {!showQuickLog ? (
            <button
              type="button"
              onClick={() => setShowQuickLog(true)}
              className={cn(
                "flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#004ac6] text-sm font-semibold text-white",
                pressMotion,
                focusRing,
                "hover:bg-[#003ea8] active:bg-[#003580]",
              )}
            >
              Enregistrer une interaction
            </button>
          ) : (
            <div className={cn(cardClass, "p-4")}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#131b2e]">
                  Nouvelle interaction
                </h3>
                <button
                  type="button"
                  onClick={() => setShowQuickLog(false)}
                  className={cn(
                    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-xs font-medium text-[#434655]",
                    pressMotion,
                    focusRing,
                    rowInteractive,
                  )}
                >
                  Fermer
                </button>
              </div>

              <p className="mt-3 text-xs font-medium text-[#434655]">Type</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {QUICK_LOG_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setQuickLogType(type)}
                    className={cn(
                      "min-h-[44px] rounded-full px-3 text-xs font-medium",
                      pressMotion,
                      focusRing,
                      quickLogType === type
                        ? "bg-[#004ac6] text-white"
                        : "bg-[#f8f9fc] text-[#434655] hover:bg-[#eaedff]",
                    )}
                  >
                    {INTERACTION_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>

              <label
                htmlFor="quick-log-note"
                className="mt-4 block text-xs font-medium text-[#434655]"
              >
                Note (optionnel)
              </label>
              <textarea
                id="quick-log-note"
                value={quickLogNote}
                onChange={(event) => setQuickLogNote(event.target.value)}
                rows={3}
                placeholder="Résumé de l'échange…"
                className={cn(
                  "mt-1.5 w-full resize-none rounded-xl border border-[#E2E8F0] bg-[#faf8ff] px-3 py-2.5 text-sm text-[#131b2e] placeholder:text-[#434655]/60",
                  focusRing,
                )}
              />

              <label
                htmlFor="quick-log-follow-up"
                className="mt-3 block text-xs font-medium text-[#434655]"
              >
                Relance à faire le (optionnel)
              </label>
              <input
                id="quick-log-follow-up"
                type="date"
                value={quickLogFollowUp}
                onChange={(event) => setQuickLogFollowUp(event.target.value)}
                className={cn(
                  "mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#faf8ff] px-3 text-sm text-[#131b2e]",
                  focusRing,
                )}
              />

              <button
                type="button"
                onClick={() => {
                  // sandbox: would log interaction
                  setShowQuickLog(false);
                  setQuickLogNote("");
                  setQuickLogFollowUp("");
                }}
                className={cn(
                  "mt-4 flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-[#004ac6] text-sm font-semibold text-white",
                  pressMotion,
                  focusRing,
                  "hover:bg-[#003ea8] active:bg-[#003580]",
                )}
              >
                Enregistrer
              </button>
            </div>
          )}
        </section>

        {/* 5. Infos — collapsed secondary */}
        <section>
          <button
            type="button"
            onClick={() => setInfosOpen((prev) => !prev)}
            aria-expanded={infosOpen}
            className={cn(
              "flex min-h-[52px] w-full items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white px-4",
              pressMotion,
              focusRing,
              rowInteractive,
            )}
          >
            <span className="text-sm font-medium text-[#131b2e]">Infos</span>
            {infosOpen ? (
              <ChevronUp className="h-4 w-4 text-[#434655]" strokeWidth={1.5} aria-hidden />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#434655]" strokeWidth={1.5} aria-hidden />
            )}
          </button>

          {infosOpen ? (
            <div className={cn(cardClass, "mt-2 px-4 py-3")}>
              <dl className="space-y-3">
                <div>
                  <dt className="text-xs text-[#434655]">Téléphone</dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#131b2e]">
                    {CLIENT.phone}
                  </dd>
                </div>
                {CLIENT.email ? (
                  <div>
                    <dt className="text-xs text-[#434655]">Email</dt>
                    <dd className="mt-0.5 text-sm text-[#131b2e]">
                      {CLIENT.email}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-xs text-[#434655]">Type de client</dt>
                  <dd className="mt-0.5 text-sm text-[#131b2e]">
                    {CLIENT.clientTypeLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#434655]">Notes</dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-[#434655]">
                    {CLIENT.notes}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  // sandbox: would open client edit
                }}
                className={cn(
                  "mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#004ac6]",
                  pressMotion,
                  focusRing,
                  "rounded px-1",
                )}
              >
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                Modifier
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
