// =============================================================================
// BIS Platform - Sector Configuration Defaults (§8.3.3)
// MVP: hardcoded real_estate configuration
// =============================================================================

export interface SectorConfig {
  sectorHandle: string;
  modules: {
    lead_opportunity_tracking: boolean;
    client_interaction_tracking: boolean;
  };
  customLabels?: {
    clientLabel?: string;
    siteLabel?: string;
  };
}

export const UNIVERSAL_MODULES = [
  "operational_task_execution",
  "incident_issue_reporting",
  "attendance_workforce_tracking",
  "resource_asset_usage_tracking",
  "project_initiative_tracking",
] as const;

const MVP_SECTOR_CONFIG: SectorConfig = {
  sectorHandle: "real_estate",
  modules: {
    lead_opportunity_tracking: true,
    client_interaction_tracking: true,
  },
};

export function getSectorConfig(_organizationId: string): SectorConfig {
  return MVP_SECTOR_CONFIG;
}
