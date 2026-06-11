export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2";

export const pressMotion =
  "transition-colors duration-200 ease-out motion-reduce:transition-none";

export const rowInteractive = `${pressMotion} hover:bg-[#f2f3ff] active:bg-[#eaedff]`;

export const destructiveRowInteractive = `${pressMotion} hover:bg-[#fef2f2] active:bg-[#fee2e2]`;

export const pageFont = { fontFamily: "Inter, system-ui, sans-serif" } as const;

export const HUB_PATH = "/sandbox/mobile-profile";
