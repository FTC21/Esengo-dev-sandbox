import { z } from "zod";

import { baseIngestionSchema } from "@/shared/schemas/base/ingestion-context";
import { eventInputSchema } from "@/shared/schemas/base/event-input";

export const attendanceCheckedInPayloadSchema = z
  .object({
    attendanceId: z.uuid({ error: "L'identifiant de présence est requis." }),
    checkInTimestamp: z.iso.datetime({ error: "La date de pointage d'entrée est invalide." }),
    shiftId: z.uuid().optional(),
    siteLocationId: z.uuid().optional(),
  })
  .merge(baseIngestionSchema);
export type AttendanceCheckedInPayload = z.infer<typeof attendanceCheckedInPayloadSchema>;

export const attendanceCheckedOutPayloadSchema = z
  .object({
    attendanceId: z.uuid({ error: "L'identifiant de présence est requis." }),
    checkOutTimestamp: z.iso.datetime({ error: "La date de pointage de sortie est invalide." }),
    workedHours: z.number().positive("Le nombre d'heures travaillées doit être positif.").max(24),
    overtimeFlag: z.boolean().optional(),
  })
  .merge(baseIngestionSchema);
export type AttendanceCheckedOutPayload = z.infer<typeof attendanceCheckedOutPayloadSchema>;

export const submitAttendanceCheckedInSchema = eventInputSchema;
export const submitAttendanceCheckedOutSchema = eventInputSchema.extend({
  payload: attendanceCheckedOutPayloadSchema,
});
