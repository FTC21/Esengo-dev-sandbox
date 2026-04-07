import { z } from "zod";

export const createSiteSchema = z.object({
  siteTypeId: z.string({ error: "Le type de site est requis." }),
  name: z.string().min(1, "Le nom du site est requis."),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  details: z.string().max(2000, "Les détails ne peuvent pas dépasser 2000 caractères.").optional(),
});
export type CreateSiteInput = z.infer<typeof createSiteSchema>;

export const updateSiteSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  siteTypeId: z.string().optional(),
  name: z.string().min(1, "Le nom du site est requis.").optional(),
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  details: z.string().max(2000, "Les détails ne peuvent pas dépasser 2000 caractères.").optional(),
});
export type UpdateSiteInput = z.infer<typeof updateSiteSchema>;

export const deactivateSiteSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
});
export type DeactivateSiteInput = z.infer<typeof deactivateSiteSchema>;
