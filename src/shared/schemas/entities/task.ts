import { z } from "zod";

export const createTaskSchema = z.object({
  title: z
    .string()
    .min(3, { message: "Le titre doit contenir au moins 3 caractères." })
    .max(200, { message: "Le titre ne peut pas dépasser 200 caractères." }),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
  category: z
    .string({ error: "La catégorie est requise." })
    .min(1, { message: "La catégorie est requise." }),
  teamId: z.string().optional(),
  assignedUserId: z
    .string({ error: "L'utilisateur assigné est requis." })
    .min(1, { message: "L'utilisateur assigné est requis." }),
  priorityId: z
    .string({ error: "La priorité est requise." })
    .min(1, { message: "La priorité est requise." }),
  workflowTemplateId: z.string().optional(),
  dueDate: z.iso.date({ error: "Date d'échéance invalide." }),
  estimatedMinutes: z.number().int().positive("La durée estimée doit être positive.").optional(),
  isBillable: z.boolean().default(false),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
  title: z
    .string()
    .min(3, { message: "Le titre doit contenir au moins 3 caractères." })
    .max(200, { message: "Le titre ne peut pas dépasser 200 caractères." })
    .optional(),
  description: z.string().max(2000, "La description ne peut pas dépasser 2000 caractères.").optional(),
  category: z.string().optional(),
  departmentId: z.string().optional(),
  teamId: z.string().optional(),
  assignedUserId: z.string().optional(),
  priorityId: z.string().optional(),
  workflowTemplateId: z.string().optional(),
  dueDate: z.iso.date({ error: "Date d'échéance invalide." }).optional(),
  estimatedMinutes: z.number().int().positive("La durée estimée doit être positive.").optional(),
  isBillable: z.boolean().optional(),
  status: z.string().optional(),
});
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
