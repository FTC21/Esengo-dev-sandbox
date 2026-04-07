import { z } from "zod";

export const createClientSchema = z.object({
  clientTypeId: z.string({ error: "Le type de client est requis." }),
  name: z.string().min(1, "Le nom du client est requis."),
  phone: z.string().optional(),
  email: z.email("L'adresse e-mail est invalide.").optional(),
  notes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
});
export type CreateClientInput = z.infer<typeof createClientSchema>;

export const updateClientSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  clientTypeId: z.string().optional(),
  name: z.string().min(1, "Le nom du client est requis.").optional(),
  phone: z.string().optional(),
  email: z.email("L'adresse e-mail est invalide.").optional(),
  notes: z.string().max(2000, "Les notes ne peuvent pas dépasser 2000 caractères.").optional(),
});
export type UpdateClientInput = z.infer<typeof updateClientSchema>;

export const deactivateClientSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
});
export type DeactivateClientInput = z.infer<typeof deactivateClientSchema>;
