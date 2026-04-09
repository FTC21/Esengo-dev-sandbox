import { z } from "zod";

export const createLeadSchema = z.object({
  clientId: z.string().optional(),
  sourceChannel: z
    .string({ error: "Le canal de source est requis." })
    .min(1, { message: "Le canal de source est requis." }),
  estimatedDealValue: z
    .number()
    .positive({ message: "La valeur estimée doit être positive." })
    .optional(),
  probability: z.number().min(0).max(100).optional(),
  notes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
});
export type CreateLeadInput = z.infer<typeof createLeadSchema>;

export const updateLeadSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  departmentId: z.string().optional(),
  clientId: z.string().optional(),
  sourceChannel: z.string().optional(),
  estimatedDealValue: z
    .number()
    .positive({ message: "La valeur estimée doit être positive." })
    .optional(),
  probability: z.number().min(0).max(100).optional(),
  notes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
  status: z.string().optional(),
});
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
