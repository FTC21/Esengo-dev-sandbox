import { z } from "zod";

export const createAssetSchema = z.object({
  assetTypeId: z.string({ error: "Le type d'actif est requis." }),
  name: z.string().min(1, "Le nom de l'actif est requis."),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
});
export type CreateAssetInput = z.infer<typeof createAssetSchema>;

export const updateAssetSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  assetTypeId: z.string().optional(),
  name: z.string().min(1, "Le nom de l'actif est requis.").optional(),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
});
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;

export const deactivateAssetSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
});
export type DeactivateAssetInput = z.infer<typeof deactivateAssetSchema>;
