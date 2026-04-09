"use client";

import { useMemo, useState } from "react";
import { api } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Feedback = {
  type: "success" | "error";
  message: string;
};

type AttendanceState = {
  checkedInAt: string | null;
  attendanceId: string | null;
};

function getTimezoneOffsetString(): string {
  const offsetMinutes = -new Date().getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteMinutes = Math.abs(offsetMinutes);
  const hours = String(Math.floor(absoluteMinutes / 60)).padStart(2, "0");
  const minutes = String(absoluteMinutes % 60).padStart(2, "0");
  return `${sign}${hours}:${minutes}`;
}

function computeWorkedHours(checkInIso: string): number {
  const checkInTime = new Date(checkInIso).getTime();
  const now = Date.now();
  const diffInHours = (now - checkInTime) / (1000 * 60 * 60);
  return Math.max(0.01, Math.min(24, Number(diffInHours.toFixed(2))));
}

export function AttendancePanel() {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [attendanceState, setAttendanceState] = useState<AttendanceState>({
    checkedInAt: null,
    attendanceId: null,
  });

  const isCheckedIn = Boolean(attendanceState.checkedInAt);
  const workedHours = useMemo(() => {
    if (!attendanceState.checkedInAt) return 0;
    return computeWorkedHours(attendanceState.checkedInAt);
  }, [attendanceState.checkedInAt]);

  const checkIn = api.capture.submitAttendanceCheckIn.useMutation({
    onSuccess: (_, variables) => {
      const attendanceId = crypto.randomUUID();
      setAttendanceState({
        checkedInAt: variables.eventTimestamp,
        attendanceId,
      });
      setFeedback({
        type: "success",
        message: "Pointage d'arrivee enregistre.",
      });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Erreur lors du pointage.",
      });
    },
  });

  const checkOut = api.capture.submitAttendanceCheckOut.useMutation({
    onSuccess: () => {
      setAttendanceState({
        checkedInAt: null,
        attendanceId: null,
      });
      setFeedback({
        type: "success",
        message: "Pointage de depart enregistre.",
      });
    },
    onError: (error) => {
      setFeedback({
        type: "error",
        message: error.message || "Erreur lors du pointage.",
      });
    },
  });

  const handleCheckIn = () => {
    setFeedback(null);
    checkIn.mutate({
      eventTimestamp: new Date().toISOString(),
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
    });
  };

  const handleCheckOut = () => {
    if (!attendanceState.checkedInAt) return;

    setFeedback(null);
    const checkOutTimestamp = new Date().toISOString();
    const attendanceId = attendanceState.attendanceId ?? crypto.randomUUID();
    checkOut.mutate({
      eventTimestamp: checkOutTimestamp,
      timezoneOffset: getTimezoneOffsetString(),
      languageCode: "fr",
      payload: {
        attendanceId,
        checkOutTimestamp,
        workedHours: computeWorkedHours(attendanceState.checkedInAt),
      },
    });
  };

  return (
    <div className="space-y-4">
      {feedback ? (
        <div
          className={`rounded-lg border p-4 text-sm font-medium ${
            feedback.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Statut du jour</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {isCheckedIn ? "Vous etes actuellement pointe." : "Vous n'etes pas encore pointe."}
          </p>
          {isCheckedIn ? (
            <p className="mt-2 text-sm font-medium text-foreground">
              Heures travaillees: {workedHours.toFixed(2)} h
            </p>
          ) : null}
        </CardContent>
      </Card>

      {!isCheckedIn ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Arrivee</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Enregistrez votre arrivee d&apos;un seul tap.
            </p>
            <Button
              onClick={handleCheckIn}
              disabled={checkIn.isPending}
              className="h-12 w-full text-base"
              size="lg"
            >
              {checkIn.isPending ? "Enregistrement..." : "Pointer mon arrivee"}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Depart</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">
              Enregistrez votre depart pour cloturer la journee.
            </p>
            <Button
              onClick={handleCheckOut}
              disabled={checkOut.isPending}
              variant="outline"
              className="h-12 w-full text-base"
              size="lg"
            >
              {checkOut.isPending ? "Enregistrement..." : "Pointer mon depart"}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
