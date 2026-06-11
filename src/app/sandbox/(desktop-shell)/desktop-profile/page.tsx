"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Globe,
  HelpCircle,
  Settings,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const pageFont = { fontFamily: "Inter, system-ui, sans-serif" } as const;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2";

const cardInteractive =
  "cursor-pointer transition duration-200 ease-out motion-reduce:transition-none hover:border-[#004ac6] hover:shadow-md hover:ring-1 hover:ring-[#004ac6]/30";

const outlineButtonInteractive =
  "transition duration-200 ease-out motion-reduce:transition-none hover:border-[#004ac6] hover:text-[#004ac6]";

const signOutInteractive =
  "transition duration-200 ease-out motion-reduce:transition-none hover:bg-[#fef2f2] hover:ring-1 hover:ring-red-200";

const fieldClass = cn(
  "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#131b2e]",
  focusRing,
  "transition-colors hover:border-[#004ac6]",
);

type ProfileData = {
  firstName: string;
  lastName: string;
  title: string;
  team: string;
  location: string;
  email: string;
  phone: string;
};

const DEFAULT_PROFILE: ProfileData = {
  firstName: "Aminata",
  lastName: "Traoré",
  title: "Négociatrice",
  team: "Équipe Ventes",
  location: "Abidjan",
  email: "aminata.traore@agence.ci",
  phone: "+225 07 00 00 00 00",
};

function getInitials(profile: ProfileData) {
  const first = profile.firstName.trim().charAt(0);
  const last = profile.lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase() || "?";
}

type HubCard = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const HUB_CARDS: HubCard[] = [
  {
    title: "Performance",
    description: "Vos KPIs et votre activité",
    href: "/sandbox/desktop-performance",
    icon: BarChart3,
  },
  {
    title: "Notifications",
    description: "Alertes, briefs et rappels",
    href: "/sandbox/mobile-profile/notifications",
    icon: Bell,
  },
  {
    title: "Paramètres",
    description: "Affichage et préférences",
    href: "/sandbox/mobile-profile/parametres",
    icon: Settings,
  },
  {
    title: "Aide et support",
    description: "Contact, version, conditions",
    href: "/sandbox/mobile-profile/aide",
    icon: HelpCircle,
  },
  {
    title: "Compte et sécurité",
    description: "Mot de passe et sessions",
    href: "/sandbox/mobile-profile/compte",
    icon: ShieldCheck,
  },
  {
    title: "Langue et région",
    description: "Français",
    href: "/sandbox/mobile-profile/langue",
    icon: Globe,
  },
  {
    title: "Mon rôle et accès",
    description: "Votre rôle et vos permissions",
    href: "/sandbox/mobile-profile/role",
    icon: UserCog,
  },
];

function HubBlurbCard({ title, description, href, icon: Icon }: HubCard) {
  return (
    <Link
      href={href}
      className={cn(
        "relative flex min-h-[140px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5",
        cardInteractive,
        focusRing,
      )}
    >
      <ChevronRight
        className="absolute top-5 right-5 h-4 w-4 text-[#434655]/60"
        strokeWidth={1.5}
        aria-hidden
      />
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaedff]"
        aria-hidden
      >
        <Icon className="h-5 w-5 text-[#004ac6]" strokeWidth={1.5} />
      </div>
      <h2 className="mt-3 text-base font-semibold text-[#131b2e]">{title}</h2>
      <p className="mt-1 text-sm text-[#434655]">{description}</p>
    </Link>
  );
}

function EditProfileModal({
  draft,
  onChange,
  onClose,
  onSave,
}: {
  draft: ProfileData;
  onChange: (next: ProfileData) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  const updateField = <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => {
    onChange({ ...draft, [key]: value });
  };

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
        aria-labelledby="edit-profile-title"
        className="relative z-10 max-h-[min(90vh,720px)] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="edit-profile-title"
              className="text-lg font-semibold text-[#131b2e]"
            >
              Modifier le profil
            </h2>
            <p className="mt-1 text-sm text-[#434655]">
              Ajustez vos informations de contact et votre fonction.
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#434655]",
              focusRing,
              "transition-colors hover:bg-[#f2f3ff] hover:text-[#004ac6]",
            )}
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#434655]">Prénom</span>
            <input
              type="text"
              value={draft.firstName}
              onChange={(event) => updateField("firstName", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#434655]">Nom</span>
            <input
              type="text"
              value={draft.lastName}
              onChange={(event) => updateField("lastName", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-[#434655]">Fonction</span>
            <input
              type="text"
              value={draft.title}
              onChange={(event) => updateField("title", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#434655]">Équipe</span>
            <input
              type="text"
              value={draft.team}
              onChange={(event) => updateField("team", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-[#434655]">Ville</span>
            <input
              type="text"
              value={draft.location}
              onChange={(event) => updateField("location", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-[#434655]">E-mail</span>
            <input
              type="email"
              value={draft.email}
              onChange={(event) => updateField("email", event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-semibold text-[#434655]">
              Téléphone
            </span>
            <input
              type="tel"
              value={draft.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              className={fieldClass}
            />
          </label>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#434655]",
              focusRing,
              outlineButtonInteractive,
            )}
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={onSave}
            className={cn(
              "rounded-full bg-[#004ac6] px-4 py-2 text-sm font-semibold text-white",
              focusRing,
              "transition-colors duration-200 hover:bg-[#003ea8]",
            )}
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DesktopProfileHubPage() {
  const [profile, setProfile] = useState<ProfileData>(DEFAULT_PROFILE);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [draft, setDraft] = useState<ProfileData>(DEFAULT_PROFILE);

  const openEditModal = useCallback(() => {
    setDraft(profile);
    setIsEditOpen(true);
  }, [profile]);

  const closeEditModal = useCallback(() => {
    setIsEditOpen(false);
  }, []);

  const handleSave = useCallback(() => {
    setProfile(draft);
    setIsEditOpen(false);
  }, [draft]);

  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  return (
    <div
      className="min-h-full bg-[#faf8ff] pb-16 text-[#434655]"
      style={pageFont}
    >
      <div className="mx-auto w-full max-w-[1080px] px-6 pt-8 lg:px-8">
        <Link
          href="/sandbox"
          className={cn(
            "mb-8 inline-flex items-center gap-1 text-sm font-medium text-[#004ac6]",
            outlineButtonInteractive,
            focusRing,
            "rounded-lg px-1 py-1",
          )}
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          Retour
        </Link>

        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 lg:p-8">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <div
              className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-[#eaedff] text-2xl font-bold text-[#004ac6]"
              aria-hidden
            >
              {getInitials(profile)}
            </div>

            <div className="min-w-0 flex-1">
              <h1 className="text-2xl font-bold text-[#131b2e]">{fullName}</h1>
              <p className="mt-1 text-sm text-[#434655]">
                {profile.title} · {profile.team} · {profile.location}
              </p>
              <p className="mt-1 text-sm text-[#434655]">
                {profile.email} · {profile.phone}
              </p>
            </div>

            <button
              type="button"
              onClick={openEditModal}
              className={cn(
                "shrink-0 self-start rounded-full border border-[#E2E8F0] px-5 py-2.5 text-sm font-medium text-[#131b2e] sm:self-center",
                outlineButtonInteractive,
                focusRing,
              )}
            >
              Modifier le profil
            </button>
          </div>
        </section>

        <section className="mt-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {HUB_CARDS.map((card) => (
              <HubBlurbCard key={card.href} {...card} />
            ))}
          </div>
        </section>

        <section className="mt-10 border-t border-[#E2E8F0] pt-8">
          <button
            type="button"
            className={cn(
              "rounded-2xl px-4 py-3 text-sm font-medium text-[#dc2626]",
              signOutInteractive,
              focusRing,
            )}
          >
            Se déconnecter
          </button>
        </section>
      </div>

      {isEditOpen ? (
        <EditProfileModal
          draft={draft}
          onChange={setDraft}
          onClose={closeEditModal}
          onSave={handleSave}
        />
      ) : null}
    </div>
  );
}
