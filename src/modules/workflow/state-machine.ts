import { prisma } from "@/lib/prisma";
import { toLocalStatus, toStateHandle } from "./status-maps";
import type { WorkflowTransition } from "./guards/types";

export async function getAllowedTransitions(
  entityType: string,
  currentStatus: string,
): Promise<string[] | null> {
  const currentState = toStateHandle(entityType, currentStatus);
  if (!currentState) return null;

  const template = await prisma.workflowTemplate.findFirst({
    where: { entityType, isActive: true },
    select: { transitionsJson: true },
  });
  if (!template) return null;

  const transitions = template.transitionsJson as unknown as WorkflowTransition[];
  return transitions
    .filter((transition) => transition.fromState === currentState)
    .map((transition) => toLocalStatus(entityType, transition.toState))
    .filter((status): status is string => Boolean(status));
}
