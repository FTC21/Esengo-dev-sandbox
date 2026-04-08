import { z } from "zod";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;
const MIN_PAGE_SIZE = 1;

export const cursorPaginationInputSchema = z.object({
  cursor: z.string().optional(),
  pageSize: z
    .number()
    .int()
    .min(MIN_PAGE_SIZE, { message: "La taille de page doit être au moins 1." })
    .max(MAX_PAGE_SIZE, { message: "La taille de page ne peut pas dépasser 100." })
    .default(DEFAULT_PAGE_SIZE),
});
export type CursorPaginationInput = z.infer<typeof cursorPaginationInputSchema>;

export const offsetPaginationInputSchema = z.object({
  page: z
    .number()
    .int()
    .min(1, { message: "Le numéro de page doit être au moins 1." })
    .default(1),
  pageSize: z
    .number()
    .int()
    .min(MIN_PAGE_SIZE, { message: "La taille de page doit être au moins 1." })
    .max(MAX_PAGE_SIZE, { message: "La taille de page ne peut pas dépasser 100." })
    .default(DEFAULT_PAGE_SIZE),
});
export type OffsetPaginationInput = z.infer<typeof offsetPaginationInputSchema>;

export const dateRangeSchema = z
  .object({
    dateFrom: z.string().datetime({ message: "Date de début invalide." }),
    dateTo: z.string().datetime({ message: "Date de fin invalide." }),
  })
  .refine((data) => new Date(data.dateFrom) <= new Date(data.dateTo), {
    message: "La date de début doit précéder la date de fin.",
  });
