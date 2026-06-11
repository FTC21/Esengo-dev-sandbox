import { MobileSubPage } from "./mobile-sub-page";

type StubLeafPageProps = {
  title: string;
  message: string;
  backHref?: string;
};

export function StubLeafPage({ title, message, backHref }: StubLeafPageProps) {
  return (
    <MobileSubPage title={title} backHref={backHref}>
      <p className="text-sm text-[#64748b]">{message}</p>
    </MobileSubPage>
  );
}
