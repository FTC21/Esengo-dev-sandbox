import { TRPCError } from "@trpc/server";
import { getFeatureFlags } from "@/server/config/feature-defaults";

export function assertFeatureActive(
  organizationId: string,
  featureKey: keyof ReturnType<typeof getFeatureFlags>,
): void {
  const flags = getFeatureFlags(organizationId);
  if (!flags[featureKey]) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Cette fonctionnalite n'est pas activee pour votre organisation.",
    });
  }
}
