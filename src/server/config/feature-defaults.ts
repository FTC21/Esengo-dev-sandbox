// =============================================================================
// BIS Platform - Feature Flags Defaults (§8.3.4)
// MVP: hardcoded flags
// =============================================================================

export interface FeatureFlags {
  powerBiEnabled: boolean;
  whatsappNotifications: boolean;
  emailNotifications: boolean;
  offlineMode: boolean;
  dqDashboard: boolean;
  correctionWorkflow: boolean;
  gpsCapture: boolean;
}

const MVP_FEATURE_FLAGS: FeatureFlags = {
  powerBiEnabled: false,
  whatsappNotifications: false,
  emailNotifications: false,
  offlineMode: true,
  dqDashboard: false,
  correctionWorkflow: false,
  gpsCapture: true,
};

export function getFeatureFlags(_organizationId: string): FeatureFlags {
  return MVP_FEATURE_FLAGS;
}
