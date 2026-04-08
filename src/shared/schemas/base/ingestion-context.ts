import { z } from "zod";

export const baseIngestionSchema = z.object({
  sessionId: z.string().max(255).optional(),
  deviceId: z.string().max(255).optional(),
  clientIpAddress: z.string().optional(),
  timezoneOffset: z
    .string()
    .regex(/^[+-]\d{2}:\d{2}$/, {
      message: "Format attendu : +HH:MM ou -HH:MM.",
    })
    .optional(),
  languageCode: z
    .string()
    .length(2, {
      message: "Le code langue doit contenir exactement 2 caractères (ex: fr, en).",
    })
    .optional(),
  notesInternal: z
    .string()
    .max(2000, {
      message: "Les notes internes ne peuvent pas dépasser 2000 caractères.",
    })
    .optional(),
});
