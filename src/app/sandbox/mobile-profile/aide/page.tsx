import { DrillDownList } from "../_components/drill-down-list";
import { MobileSubPage } from "../_components/mobile-sub-page";

const AIDE_ROWS = [
  {
    label: "Contacter le support",
    href: "/sandbox/mobile-profile/aide/contact",
  },
  {
    label: "Version de l'app",
    href: "/sandbox/mobile-profile/aide/version",
    value: "v0.1.0",
  },
  {
    label: "Conditions d'utilisation",
    href: "/sandbox/mobile-profile/aide/conditions",
  },
  {
    label: "Politique de confidentialité",
    href: "/sandbox/mobile-profile/aide/confidentialite",
  },
];

export default function AidePage() {
  return (
    <MobileSubPage title="Aide et support">
      <DrillDownList rows={AIDE_ROWS} />
    </MobileSubPage>
  );
}
