import { z } from "zod";

export const createIncidentSchema = z.object({
  departmentId: z.string({ error: "Le département est requis." }),
  teamId: z.string().optional(),
  severityLevel: z.string({ error: "Le niveau de sévérité est requis." }),
  category: z.string({ error: "La catégorie est requise." }),
  description: z.string().min(1, "La description est requise."),
});
export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;

export const updateIncidentSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  departmentId: z.string().optional(),
  teamId: z.string().optional(),
  severityLevel: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  status: z.string().optional(),
});
export type UpdateIncidentInput = z.infer<typeof updateIncidentSchema>;
