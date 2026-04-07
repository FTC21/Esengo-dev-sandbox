import { z } from "zod";

export const idSchema = z.object({
  id: z.string({ error: "L'identifiant est requis." }),
});
export type IdInput = z.infer<typeof idSchema>;

export const sortOrderSchema = z.enum(["asc", "desc"]).default("desc");
