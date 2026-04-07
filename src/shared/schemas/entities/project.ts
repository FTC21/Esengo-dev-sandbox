import { z } from "zod";

export const createProjectSchema = z.object({
  departmentId: z.string().optional(),
  name: z.string().min(1, "Le nom du projet est requis."),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
  status: z.string().optional(),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  departmentId: z.string().optional(),
  name: z.string().min(1, "Le nom du projet est requis.").optional(),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
  status: z.string().optional(),
});
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
