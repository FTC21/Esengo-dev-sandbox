import type { SectorConfig } from "@/server/config/sector-defaults";
import { UNIVERSAL_MODULES } from "@/server/config/sector-defaults";

export function isModuleActive(sectorConfig: SectorConfig, moduleHandle: string): boolean {
  if (UNIVERSAL_MODULES.includes(moduleHandle as (typeof UNIVERSAL_MODULES)[number])) {
    return true;
  }

  return (sectorConfig.modules as Record<string, boolean>)[moduleHandle] ?? false;
}
