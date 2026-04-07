import { z } from "zod";

export const createOpportunitySchema = z.object({
  departmentId: z.string({ error: "Le département est requis." }),
  leadId: z.string({ error: "Le lead est requis." }),
  accountManagerId: z.string({ error: "Le responsable commercial est requis." }),
  clientId: z.string().optional(),
  currencyId: z.string({ error: "La devise est requise." }),
  estimatedValue: z.number().int().nonnegative().optional(),
  proposalValue: z.number().int().nonnegative().optional(),
  finalDealValue: z.number().int().nonnegative().optional(),
  lossReason: z.string().optional(),
});
export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;

export const updateOpportunitySchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  departmentId: z.string().optional(),
  leadId: z.string().optional(),
  accountManagerId: z.string().optional(),
  clientId: z.string().optional(),
  currencyId: z.string().optional(),
  estimatedValue: z.number().int().nonnegative().optional(),
  proposalValue: z.number().int().nonnegative().optional(),
  finalDealValue: z.number().int().nonnegative().optional(),
  lossReason: z.string().optional(),
  status: z.string().optional(),
});
export type UpdateOpportunityInput = z.infer<typeof updateOpportunitySchema>;
