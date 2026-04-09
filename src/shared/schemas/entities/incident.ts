import { z } from "zod";

export const createIncidentSchema = z.object({
  teamId: z.string().optional(),
  severityLevel: z.enum(["low", "medium", "high", "critical"], {
    error: () => "Niveau de gravité invalide.",
  }),
  category: z
    .string({ error: "La catégorie est requise." })
    .min(1, { message: "La catégorie est requise." }),
  description: z
    .string()
    .min(10, { message: "La description doit contenir au moins 10 caractères." })
    .max(2000, { message: "La description ne peut pas dépasser 2000 caractères." }),
});
export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;

export const updateIncidentSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  departmentId: z.string().optional(),
  teamId: z.string().optional(),
  severityLevel: z.enum(["low", "medium", "high", "critical"]).optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
});
export type UpdateIncidentInput = z.infer<typeof updateIncidentSchema>;
