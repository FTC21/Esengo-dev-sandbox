"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Phone, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  focusRing,
  pageFont,
  pressMotion,
  rowInteractive,
} from "../mobile-profile/_components/styles";
import {
  formatAddressName,
  formatListName,
  getPersonInitials,
  type SandboxPerson,
} from "../_lib/person-name";

type FilterTab = "tous" | "relancer" | "prospects" | "clients";

type InteractionType = "call" | "visit" | "meeting" | "whatsapp";

type LastInteraction = {
  type: InteractionType;
  subject: string;
  daysAgo: number;
};

type ListClient = SandboxPerson & {
  id: string;
  phone?: string;
  isProspect: boolean;
  openDealStage?: string;
  followUpRequired?: boolean;
  followUpDate?: string;
  lastInteraction?: LastInteraction;
  /** System-computed days since last contact — used when cooling signal is salient. */
  daysSinceContact?: number;
};

const TODAY = "2026-06-11";
const TOMORROW = "2026-06-12";

const INTERACTION_TYPE_LABELS: Record<InteractionType, string> = {
  call: "Appel",
  visit: "Visite",
  meeting: "Rendez-vous",
  whatsapp: "WhatsApp",
};

const SAMPLE_CLIENTS: ListClient[] = [
  {
    id: "cl-1",
    civility: "M.",
    firstName: "Ahmed",
    lastName: "Konan",
    phone: "+225 07 48 32 15 60",
    isProspect: true,
    openDealStage: "Qualifié",
    followUpRequired: true,
    followUpDate: TODAY,
    lastInteraction: {
      type: "call",
      subject: "proposition discutée",
      daysAgo: 30,
    },
    daysSinceContact: 30,
  },
  {
    id: "cl-2",
    civility: "Mme",
    firstName: "Bamba",
    lastName: "Traoré",
    phone: "+225 05 12 44 88 30",
    isProspect: true,
    openDealStage: "Nouveau",
    followUpRequired: true,
    followUpDate: "2026-06-09",
    lastInteraction: {
      type: "call",
      subject: "premier contact agence",
      daysAgo: 9,
    },
    daysSinceContact: 9,
  },
  {
    id: "cl-3",
    civility: "Mme",
    firstName: "Marie",
    lastName: "Koffi",
    phone: "+225 07 03 21 67 45",
    isProspect: true,
    openDealStage: "Qualifié",
    followUpRequired: true,
    followUpDate: "2026-06-08",
    lastInteraction: {
      type: "visit",
      subject: "résidence Les Palmiers",
      daysAgo: 14,
    },
    daysSinceContact: 14,
  },
  {
    id: "cl-4",
    civility: "M.",
    firstName: "Ousmane",
    lastName: "Diallo",
    phone: "+225 01 02 55 90 18",
    isProspect: false,
    daysSinceContact: 14,
    lastInteraction: {
      type: "whatsapp",
      subject: "confirmation visite",
      daysAgo: 14,
    },
  },
  {
    id: "cl-5",
    civility: "M.",
    firstName: "Seydou",
    lastName: "Coulibaly",
    phone: "+225 07 77 33 12 09",
    isProspect: false,
    daysSinceContact: 21,
  },
  {
    id: "cl-6",
    civility: "M.",
    firstName: "Jean",
    lastName: "Yao",
    phone: "+225 05 44 18 76 22",
    isProspect: false,
    lastInteraction: {
      type: "visit",
      subject: "villa Cocody",
      daysAgo: 6,
    },
    daysSinceContact: 6,
  },
  {
    id: "cl-7",
    civility: "Mme",
    firstName: "Fatou",
    lastName: "Ouattara",
    phone: "+225 07 58 90 11 34",
    isProspect: false,
    lastInteraction: {
      type: "whatsapp",
      subject: "photos et plan envoyés",
      daysAgo: 3,
    },
    daysSinceContact: 3,
  },
  {
    id: "cl-8",
    civility: "M.",
    firstName: "Kouadio",
    lastName: "Bamba",
    phone: "+225 01 11 22 33 44",
    isProspect: true,
    openDealStage: "Proposition",
    followUpRequired: true,
    followUpDate: TOMORROW,
    lastInteraction: {
      type: "call",
      subject: "devis confirmé",
      daysAgo: 1,
    },
    daysSinceContact: 1,
  },
  {
    id: "cl-9",
    lastName: "SARL Immo Plus",
    phone: "+225 27 22 48 90 00",
    isProspect: false,
    lastInteraction: {
      type: "meeting",
      subject: "portefeuille Q2",
      daysAgo: 10,
    },
    daysSinceContact: 10,
  },
  {
    id: "cl-10",
    civility: "Mme",
    firstName: "Akissi",
    lastName: "Gnagne",
    phone: "+225 07 09 55 44 77",
    isProspect: true,
    openDealStage: "En cours",
    lastInteraction: {
      type: "visit",
      subject: "Angré 8e tranche",
      daysAgo: 4,
    },
    daysSinceContact: 4,
  },
];

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "tous", label: "Tous" },
  { id: "relancer", label: "À relancer" },
  { id: "prospects", label: "Prospects" },
  { id: "clients", label: "Clients" },
];

const stageChipClass =
  "rounded-full bg-[#eaedff] px-2 py-0.5 text-[10px] font-medium text-[#004ac6]";

const relanceBadgeClass =
  "rounded-full bg-[#fef3c7] px-2 py-0.5 text-[10px] font-semibold text-[#b45309]";

function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T12:00:00Z`);
  const to = new Date(`${toIso}T12:00:00Z`);
  return Math.floor((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
}

function getSilentDays(client: ListClient): number {
  return client.daysSinceContact ?? client.lastInteraction?.daysAgo ?? 0;
}

function isFollowUpDue(client: ListClient): boolean {
  return Boolean(
    client.followUpRequired &&
      client.followUpDate &&
      client.followUpDate <= TODAY,
  );
}

function isSalientCooling(client: ListClient): boolean {
  return getSilentDays(client) >= 14 && !isFollowUpDue(client);
}

function formatRelativeTime(daysAgo: number): string {
  if (daysAgo <= 0) return "aujourd'hui";
  if (daysAgo === 1) return "il y a 1 j";
  return `il y a ${daysAgo} j`;
}

function getInitials(client: ListClient): string {
  return getPersonInitials(client);
}

function getSortKey(client: ListClient): [number, number, string] {
  if (isFollowUpDue(client) && client.followUpDate) {
    return [0, -daysBetween(client.followUpDate, TODAY), client.lastName];
  }

  if (isSalientCooling(client)) {
    return [1, -getSilentDays(client), client.lastName];
  }

  return [2, 0, client.lastName];
}

function getMemoryHook(client: ListClient): { text: string; className: string } {
  if (!client.lastInteraction || isSalientCooling(client)) {
    const days = getSilentDays(client);
    return {
      text: `Sans contact depuis ${days} j`,
      className: "text-[#434655]",
    };
  }

  const { type, subject, daysAgo } = client.lastInteraction;
  return {
    text: `${INTERACTION_TYPE_LABELS[type]} · ${subject} · ${formatRelativeTime(daysAgo)}`,
    className: "text-[#434655]/80",
  };
}

function getRelanceBadge(client: ListClient): string | null {
  if (!isFollowUpDue(client) || !client.followUpDate) return null;

  if (client.followUpDate === TODAY) return "Relance";

  const overdueDays = daysBetween(client.followUpDate, TODAY);
  return `Retard ${overdueDays} j`;
}

function isActionRequired(client: ListClient): boolean {
  return isFollowUpDue(client) || isSalientCooling(client);
}

function sortClients(clients: ListClient[]): ListClient[] {
  return [...clients].sort((a, b) => {
    const [tierA, subA, nameA] = getSortKey(a);
    const [tierB, subB, nameB] = getSortKey(b);

    if (tierA !== tierB) return tierA - tierB;
    if (subA !== subB) return subA - subB;
    return nameA.localeCompare(nameB, "fr");
  });
}

function sortClientsAlphabetically(clients: ListClient[]): ListClient[] {
  return [...clients].sort((a, b) =>
    a.lastName.localeCompare(b.lastName, "fr"),
  );
}

function groupClientsByLastNameInitial(
  clients: ListClient[],
): { letter: string; clients: ListClient[] }[] {
  const sorted = sortClientsAlphabetically(clients);
  const groups: { letter: string; clients: ListClient[] }[] = [];

  for (const client of sorted) {
    const letter = client.lastName.charAt(0).toLocaleUpperCase("fr");
    const lastGroup = groups[groups.length - 1];

    if (lastGroup && lastGroup.letter === letter) {
      lastGroup.clients.push(client);
    } else {
      groups.push({ letter, clients: [client] });
    }
  }

  return groups;
}

function matchesSearch(client: ListClient, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const listName = formatListName(client).toLowerCase();
  const addressName = formatAddressName(client).toLowerCase();
  const nameMatch =
    listName.includes(normalized) ||
    addressName.includes(normalized) ||
    client.lastName.toLowerCase().includes(normalized) ||
    client.firstName?.toLowerCase().includes(normalized);
  const phoneMatch = client.phone
    ?.replace(/\s/g, "")
    .includes(normalized.replace(/\s/g, ""));

  return nameMatch || Boolean(phoneMatch);
}

function matchesTab(client: ListClient, tab: FilterTab): boolean {
  switch (tab) {
    case "relancer":
      return isFollowUpDue(client);
    case "prospects":
      return client.isProspect;
    case "clients":
      return !client.isProspect;
    default:
      return true;
  }
}

function ClientRow({ client }: { client: ListClient }) {
  const memoryHook = getMemoryHook(client);
  const relanceBadge = getRelanceBadge(client);
  const showCallButton = isFollowUpDue(client) && Boolean(client.phone);

  return (
    <li>
      <div
        className={cn(
          "flex h-[72px] items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-3",
          rowInteractive,
        )}
      >
        <Link
          href="/sandbox/mobile-client"
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3",
            focusRing,
            "rounded-l-2xl",
          )}
        >
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#eaedff] text-sm font-semibold text-[#004ac6]"
            aria-hidden
          >
            {getInitials(client)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-[#131b2e]">
                {formatListName(client)}
              </span>
              {client.isProspect && client.openDealStage ? (
                <span
                  className={cn(
                    stageChipClass,
                    "shrink-0 whitespace-nowrap",
                  )}
                >
                  Prospect · {client.openDealStage}
                </span>
              ) : null}
            </div>
            <p className={cn("truncate text-xs", memoryHook.className)}>
              {memoryHook.text}
            </p>
          </div>
        </Link>

        <div className="flex w-28 shrink-0 items-center justify-end gap-1">
          {relanceBadge ? (
            <span className={cn(relanceBadgeClass, "whitespace-nowrap")}>
              {relanceBadge}
            </span>
          ) : null}
          {showCallButton ? (
            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                // sandbox: would dial
              }}
              className={cn(
                "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#004ac6]",
                pressMotion,
                focusRing,
                "hover:bg-[#f2f3ff] active:bg-[#eaedff]",
              )}
              aria-label={`Appeler ${formatAddressName(client)}`}
            >
              <Phone className="h-5 w-5" strokeWidth={1.5} aria-hidden />
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export default function MobileClientsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<FilterTab>("tous");

  const relancerCount = useMemo(
    () => SAMPLE_CLIENTS.filter(isFollowUpDue).length,
    [],
  );

  const visibleClients = useMemo(() => {
    const filtered = SAMPLE_CLIENTS.filter(
      (client) =>
        matchesTab(client, activeTab) && matchesSearch(client, searchQuery),
    );

    if (activeTab === "relancer") {
      return sortClients(filtered);
    }

    return sortClientsAlphabetically(filtered);
  }, [activeTab, searchQuery]);

  const useDirectoryLayout =
    activeTab !== "relancer" && searchQuery.trim().length === 0;

  const pinnedClients = useMemo(() => {
    if (!useDirectoryLayout) return [];
    return sortClients(visibleClients.filter(isActionRequired));
  }, [useDirectoryLayout, visibleClients]);

  const clientGroups = useMemo(() => {
    if (!useDirectoryLayout) return null;
    return groupClientsByLastNameInitial(visibleClients);
  }, [useDirectoryLayout, visibleClients]);

  const emptyMessage = useMemo(() => {
    if (searchQuery.trim()) {
      return `Aucun client trouvé pour « ${searchQuery.trim()} »`;
    }
    if (activeTab === "relancer") {
      return "Aucune relance en attente";
    }
    return "Aucun client dans cette vue";
  }, [activeTab, searchQuery]);

  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-10 text-sm text-[#434655]"
      style={pageFont}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 pt-4">
        <header className="mb-4">
          <h1 className="text-xl font-bold text-[#131b2e]">Clients</h1>
          <label className="relative mt-3 block">
            <span className="sr-only">Rechercher un client</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#434655]"
              strokeWidth={1.5}
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Rechercher un nom, un numéro…"
              className={cn(
                "w-full rounded-2xl border border-[#E2E8F0] bg-white py-3 pl-10 pr-3 text-sm text-[#131b2e] placeholder:text-[#434655]/70",
                focusRing,
              )}
            />
          </label>
        </header>

        <div
          className="mb-4 flex gap-2 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Filtrer les clients"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium",
                  pressMotion,
                  focusRing,
                  isActive
                    ? "bg-[#004ac6] text-white"
                    : "border border-[#E2E8F0] bg-white text-[#434655]",
                )}
              >
                {tab.label}
                {tab.id === "relancer" && relancerCount > 0 ? (
                  <span
                    className={cn(
                      "inline-flex min-h-[20px] min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
                      isActive
                        ? "bg-[#fef3c7] text-[#b45309]"
                        : "bg-[#fef3c7] text-[#b45309]",
                    )}
                  >
                    {relancerCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {visibleClients.length > 0 ? (
          <ul className={useDirectoryLayout ? "space-y-4" : "space-y-2"}>
            {clientGroups ? (
              <>
                {pinnedClients.length > 0 ? (
                  <li>
                    <div className="sticky top-0 z-10 -mx-1 flex items-center gap-2 bg-[#faf8ff]/95 px-1 py-1.5 backdrop-blur-sm">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#434655]">
                        À traiter
                      </span>
                      <span className="inline-flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#fef3c7] px-1.5 text-[10px] font-semibold text-[#b45309]">
                        {pinnedClients.length}
                      </span>
                    </div>
                    <ul className="mt-1 space-y-2">
                      {pinnedClients.map((client) => (
                        <ClientRow key={`pinned-${client.id}`} client={client} />
                      ))}
                    </ul>
                  </li>
                ) : null}
                {clientGroups.map(({ letter, clients }) => (
                  <li key={letter}>
                    <div className="sticky top-0 z-10 -mx-1 bg-[#faf8ff]/95 px-1 py-1.5 text-xs font-semibold uppercase tracking-wide text-[#434655] backdrop-blur-sm">
                      {letter}
                    </div>
                    <ul className="mt-1 space-y-2">
                      {clients.map((client) => (
                        <ClientRow key={client.id} client={client} />
                      ))}
                    </ul>
                  </li>
                ))}
              </>
            ) : (
              visibleClients.map((client) => (
                <ClientRow key={client.id} client={client} />
              ))
            )}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-[#E2E8F0] bg-white px-4 py-8 text-center text-sm text-[#434655]">
            {emptyMessage}
          </p>
        )}
      </div>
    </div>
  );
}
