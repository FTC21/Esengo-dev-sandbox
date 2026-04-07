import { z } from "zod";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MIN_PAGE_SIZE = 1;

export const cursorPaginationSchema = z.object({
  cursor: z.string().optional(),
  take: z
    .number()
    .int()
    .min(MIN_PAGE_SIZE, "La taille de page doit être au moins de 1.")
    .max(MAX_PAGE_SIZE, "La taille de page ne peut pas dépasser 100.")
    .default(DEFAULT_PAGE_SIZE),
  direction: z.enum(["asc", "desc"]).default("desc"),
});
export type CursorPagination = z.infer<typeof cursorPaginationSchema>;

export const offsetPaginationSchema = z.object({
  page: z.number().int().min(1, "La page doit être supérieure ou égale à 1.").default(1),
  pageSize: z
    .number()
    .int()
    .min(MIN_PAGE_SIZE, "La taille de page doit être au moins de 1.")
    .max(MAX_PAGE_SIZE, "La taille de page ne peut pas dépasser 100.")
    .default(DEFAULT_PAGE_SIZE),
});
export type OffsetPagination = z.infer<typeof offsetPaginationSchema>;
