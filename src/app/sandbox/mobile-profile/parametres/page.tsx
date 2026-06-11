import { DrillDownList } from "../_components/drill-down-list";
import { MobileSubPage } from "../_components/mobile-sub-page";

const PARAMETRES_ROWS = [
  {
    label: "Langue et région",
    href: "/sandbox/mobile-profile/langue",
    value: "Français",
  },
  {
    label: "Affichage",
    href: "/sandbox/mobile-profile/parametres/affichage",
  },
  {
    label: "Vue par défaut",
    href: "/sandbox/mobile-profile/parametres/vue-par-defaut",
  },
];

export default function ParametresPage() {
  return (
    <MobileSubPage title="Paramètres">
      <DrillDownList rows={PARAMETRES_ROWS} />
    </MobileSubPage>
  );
}
