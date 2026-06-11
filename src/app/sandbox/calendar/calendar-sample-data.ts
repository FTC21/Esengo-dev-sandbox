/** Shared sandbox calendar sample data — used by desktop and mobile calendar pages. */

export type EventType = "visite" | "tâche" | "urgent" | "mandat";

export type SampleEvent = {
  id: string;
  title: string;
  /** Start day of month in May 2026 */
  day: number;
  /** Inclusive end day for multi-day events */
  endDay?: number;
  time: string;
  endTime: string;
  hour: number;
  minute: number;
  endHour: number;
  endMinute: number;
  type: EventType;
  description?: string;
};

export const INITIAL_EVENTS: SampleEvent[] = [
  {
    id: "e1",
    title: "Visite Cocody",
    day: 5,
    time: "10h00",
    endTime: "11h00",
    hour: 10,
    minute: 0,
    endHour: 11,
    endMinute: 0,
    type: "visite",
  },
  {
    id: "e2",
    title: "Relance M. Koné",
    day: 6,
    time: "15h30",
    endTime: "16h30",
    hour: 15,
    minute: 30,
    endHour: 16,
    endMinute: 30,
    type: "urgent",
  },
  {
    id: "e3",
    title: "Campagne mandats Q2",
    day: 12,
    endDay: 14,
    time: "09h00",
    endTime: "12h00",
    hour: 9,
    minute: 0,
    endHour: 12,
    endMinute: 0,
    type: "mandat",
  },
  {
    id: "e4",
    title: "Point pipeline",
    day: 19,
    time: "11h00",
    endTime: "12h00",
    hour: 11,
    minute: 0,
    endHour: 12,
    endMinute: 0,
    type: "tâche",
  },
  {
    id: "e5",
    title: "Visite Bd Latrille",
    day: 28,
    time: "11h00",
    endTime: "12h00",
    hour: 11,
    minute: 0,
    endHour: 12,
    endMinute: 0,
    type: "visite",
    description: "Appartement T3, clés chez le gardien.",
  },
  {
    id: "e6",
    title: "Relancer M. Bamba",
    day: 28,
    time: "14h00",
    endTime: "15h00",
    hour: 14,
    minute: 0,
    endHour: 15,
    endMinute: 0,
    type: "tâche",
  },
  {
    id: "e7",
    title: "Prospect Cissé — relance",
    day: 29,
    time: "09h30",
    endTime: "10h30",
    hour: 9,
    minute: 30,
    endHour: 10,
    endMinute: 30,
    type: "urgent",
  },
  {
    id: "e8",
    title: "Signature mandat Riviera",
    day: 30,
    time: "16h00",
    endTime: "17h00",
    hour: 16,
    minute: 0,
    endHour: 17,
    endMinute: 0,
    type: "mandat",
  },
  {
    id: "e9",
    title: "Réunion équipe",
    day: 31,
    time: "10h00",
    endTime: "11h30",
    hour: 10,
    minute: 0,
    endHour: 11,
    endMinute: 30,
    type: "tâche",
    description: "Ordre du jour : pipeline Q2, objectifs juin.",
  },
];

export const TODAY_DAY = 28;
export const REF_YEAR = 2026;
export const REF_MONTH = 4; // May (0-indexed)

export const SNAP_MINUTES = 15;

export const TYPE_COLORS: Record<
  EventType,
  { dot: string; chip: string; label: string }
> = {
  visite: {
    dot: "bg-[#2563eb]",
    chip: "bg-[#eaedff] text-[#004ac6]",
    label: "Visite",
  },
  tâche: {
    dot: "bg-[#2563eb]",
    chip: "bg-[#eaedff] text-[#004ac6]",
    label: "Tâche",
  },
  urgent: {
    dot: "bg-[#feae2c]",
    chip: "bg-[#fff4e0] text-[#131b2e]",
    label: "Urgent",
  },
  mandat: {
    dot: "bg-[#007e37]",
    chip: "bg-[#e6f4ec] text-[#007e37]",
    label: "Mandat",
  },
};

export const TYPE_BAR: Record<EventType, { bg: string; text: string }> = {
  visite: { bg: "bg-[#2563eb]", text: "text-white" },
  tâche: { bg: "bg-[#2563eb]", text: "text-white" },
  urgent: { bg: "bg-[#feae2c]", text: "text-[#131b2e]" },
  mandat: { bg: "bg-[#007e37]", text: "text-white" },
};

export function eventEndDay(event: SampleEvent): number {
  return event.endDay ?? event.day;
}

export function eventSpansDay(event: SampleEvent, day: number): boolean {
  return day >= event.day && day <= eventEndDay(event);
}

export function timeToMinutes(hour: number, minute: number): number {
  return hour * 60 + minute;
}

export function snapMinutesTo15(totalMinutes: number): number {
  return Math.round(totalMinutes / SNAP_MINUTES) * SNAP_MINUTES;
}

export function formatTimeLabel(hour: number, minute: number): string {
  return `${hour.toString().padStart(2, "0")}h${minute.toString().padStart(2, "0")}`;
}

export function formatTimeRange(event: SampleEvent): string {
  return `${event.time} – ${event.endTime}`;
}

export function eventDurationMinutes(event: SampleEvent): number {
  return (
    timeToMinutes(event.endHour, event.endMinute) -
    timeToMinutes(event.hour, event.minute)
  );
}

export function applyTimeAtMinutes(
  event: SampleEvent,
  hour: number,
  minute: number,
): SampleEvent {
  const startMinutes = timeToMinutes(hour, minute);
  const endMinutes = startMinutes + eventDurationMinutes(event);
  const endHour = Math.floor(endMinutes / 60);
  const endMinute = endMinutes % 60;
  return {
    ...event,
    hour,
    minute,
    time: formatTimeLabel(hour, minute),
    endHour,
    endMinute,
    endTime: formatTimeLabel(endHour, endMinute),
  };
}

export function eventsForDay(events: SampleEvent[], day: number): SampleEvent[] {
  return events
    .filter((e) => eventSpansDay(e, day))
    .sort(
      (a, b) =>
        a.day - b.day ||
        a.hour * 60 + a.minute - (b.hour * 60 + b.minute),
    );
}

export function formatDayHeader(date: Date): string {
  const weekday = date.toLocaleDateString("fr-FR", { weekday: "long" });
  const month = date.toLocaleDateString("fr-FR", { month: "long" });
  const cap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${cap} ${date.getDate()} ${month}`;
}

export function formatShortDayLabel(date: Date): string {
  const weekday = date.toLocaleDateString("fr-FR", { weekday: "short" });
  const cap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return cap;
}

export function formatThreeDayRange(start: Date): string {
  const end = new Date(start);
  end.setDate(start.getDate() + 2);
  const startMonth = start.toLocaleDateString("fr-FR", { month: "long" });
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${startMonth}`;
  }
  const startShort = start.toLocaleDateString("fr-FR", { month: "short" });
  const endShort = end.toLocaleDateString("fr-FR", { month: "short" });
  return `${start.getDate()} ${startShort} – ${end.getDate()} ${endShort}`;
}

export function isTodayDate(date: Date): boolean {
  return (
    date.getFullYear() === REF_YEAR &&
    date.getMonth() === REF_MONTH &&
    date.getDate() === TODAY_DAY
  );
}

export function dateToDayNumber(date: Date): number | null {
  if (date.getFullYear() !== REF_YEAR || date.getMonth() !== REF_MONTH) {
    return null;
  }
  return date.getDate();
}
