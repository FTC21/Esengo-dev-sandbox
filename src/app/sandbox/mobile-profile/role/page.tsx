import { MobileSubPage } from "../_components/mobile-sub-page";

const PERMISSIONS = [
  "Voir et gérer ses propres prospects",
  "Enregistrer des interactions et visites",
  "Consulter ses propres performances",
  "Soumettre des mandats pour validation",
  "Consulter l'agenda de son équipe",
] as const;

export default function RolePage() {
  return (
    <MobileSubPage title="Mon rôle et accès">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#434655]">
          Rôle actuel
        </p>
        <p className="mt-1 text-lg font-bold text-[#131b2e]">Négociatrice</p>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <p className="border-b border-[#E2E8F0] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#434655]">
          Ce que ce rôle permet
        </p>
        <ul className="divide-y divide-[#E2E8F0]">
          {PERMISSIONS.map((permission) => (
            <li
              key={permission}
              className="px-4 py-3 text-sm text-[#131b2e]"
            >
              {permission}
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-[#64748b]">
        Vos accès sont définis par votre administrateur.
      </p>
    </MobileSubPage>
  );
}
