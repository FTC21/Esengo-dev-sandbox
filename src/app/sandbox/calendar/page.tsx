"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlignLeft, ChevronLeft, ChevronRight, Clock, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";

type CalendarView = "month" | "week" | "day";
type EventType = "visite" | "tâche" | "urgent" | "mandat";

type SampleEvent = {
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

type GridDay = {
  day: number;
  month: "prev" | "current" | "next";
};

type WeekDayCell = {
  date: number;
  month: number;
  label: string;
};

type DragState = {
  id: string;
  pointerId: number;
  view: CalendarView;
  startX: number;
  startY: number;
  originLeft: number;
  originTop: number;
  dx: number;
  dy: number;
  moved: boolean;
  previewDay?: number;
  previewHour?: number;
  previewMinute?: number;
  previewMonthDay?: number;
  previewWeekColumnIndex?: number;
  columnWidth?: number;
  originColumnIndex?: number;
  originStartMinutes?: number;
} | null;

type DragContext = {
  view: CalendarView;
  event: SampleEvent;
  columnWidth?: number;
  columnIndex?: number;
  gridTop?: number;
};

const INITIAL_EVENTS: SampleEvent[] = [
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

const TODAY_DAY = 28;
const REF_YEAR = 2026;
const REF_MONTH = 4; // May (0-indexed)
const FIRST_HOUR = 8;
const LAST_HOUR = 19;
const HOUR_HEIGHT = 56;
const GRID_HOUR_COUNT = LAST_HOUR - FIRST_HOUR;
const TIMELINE_HEIGHT = GRID_HOUR_COUNT * HOUR_HEIGHT;

const DRAG_THRESHOLD = 5;
const SNAP_MINUTES = 15;
const TIMELINE_BLOCK_MIN_HEIGHT = 30;
/** ~padding + one title line */
const BLOCK_HEIGHT_TITLE_ONLY = 34;
/** ~padding + time + gap + title + gap + pill — 1h blocks (~56px) show time+title only */
const BLOCK_HEIGHT_WITH_PILL = 66;

const HOUR_LABELS = Array.from(
  { length: GRID_HOUR_COUNT + 1 },
  (_, i) => FIRST_HOUR + i,
);

const WEEKDAY_HEADERS_MOBILE = ["L", "M", "M", "J", "V", "S", "D"] as const;
const WEEKDAY_HEADERS_DESKTOP = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;
const WEEKDAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] as const;

const TYPE_COLORS: Record<EventType, { dot: string; chip: string; label: string }> = {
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

const TYPE_BAR: Record<EventType, { bg: string; text: string }> = {
  visite: { bg: "bg-[#2563eb]", text: "text-white" },
  tâche: { bg: "bg-[#2563eb]", text: "text-white" },
  urgent: { bg: "bg-[#feae2c]", text: "text-[#131b2e]" },
  mandat: { bg: "bg-[#007e37]", text: "text-white" },
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2";

const pressMotion =
  "cursor-pointer transition-all duration-200 ease-out motion-reduce:transition-none";

const DROP_HIGHLIGHT =
  "ring-2 ring-inset ring-[#004ac6]/25 bg-[#004ac6]/[0.06]";

type CalendarInteractionProps = {
  events: SampleEvent[];
  dragState: DragState;
  weekDays: WeekDayCell[];
  eventModalOpen: boolean;
  onDragPointerDown: (
    e: React.PointerEvent<HTMLElement>,
    context: DragContext,
  ) => void;
  onDragPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  onDragPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  onEventClick: (event: SampleEvent) => void;
};

function eventEndDay(event: SampleEvent): number {
  return event.endDay ?? event.day;
}

function eventSpansDay(event: SampleEvent, day: number): boolean {
  return day >= event.day && day <= eventEndDay(event);
}

function eventOnCalendarDay(event: SampleEvent, month: number, date: number): boolean {
  if (month !== REF_MONTH) return false;
  return eventSpansDay(event, date);
}

function timeToMinutes(hour: number, minute: number): number {
  return hour * 60 + minute;
}

function snapMinutesTo15(totalMinutes: number): number {
  return Math.round(totalMinutes / SNAP_MINUTES) * SNAP_MINUTES;
}

function eventTopPx(event: SampleEvent): number {
  const start = timeToMinutes(event.hour, event.minute);
  const first = timeToMinutes(FIRST_HOUR, 0);
  return ((start - first) / 60) * HOUR_HEIGHT;
}

function eventHeightPx(event: SampleEvent): number {
  const durationMinutes = eventDurationMinutes(event);
  const proportional = (durationMinutes / 60) * HOUR_HEIGHT;
  return Math.max(proportional, TIMELINE_BLOCK_MIN_HEIGHT);
}

function eventsOverlap(a: SampleEvent, b: SampleEvent): boolean {
  const aStart = timeToMinutes(a.hour, a.minute);
  const aEnd = timeToMinutes(a.endHour, a.endMinute);
  const bStart = timeToMinutes(b.hour, b.minute);
  const bEnd = timeToMinutes(b.endHour, b.endMinute);
  return aStart < bEnd && bStart < aEnd;
}

function overlapIndexFor(events: SampleEvent[], index: number): number {
  let count = 0;
  for (let j = 0; j < index; j++) {
    const prev = events[j];
    const curr = events[index];
    if (prev && curr && eventsOverlap(prev, curr)) count++;
  }
  return count;
}

function formatTimeRange(event: SampleEvent): string {
  return `${event.time} – ${event.endTime}`;
}

function formatTimeLabel(hour: number, minute: number): string {
  return `${hour.toString().padStart(2, "0")}h${minute.toString().padStart(2, "0")}`;
}

const MODAL_TIME_SLOTS = (() => {
  const slots: { hour: number; minute: number; value: string }[] = [];
  for (let hour = 6; hour <= 22; hour++) {
    for (const minute of [0, 15, 30, 45] as const) {
      if (hour === 22 && minute > 0) continue;
      slots.push({ hour, minute, value: toTimeInputValue(hour, minute) });
    }
  }
  return slots;
})();

function formatDurationFr(startMinutes: number, endMinutes: number): string {
  const diff = endMinutes - startMinutes;
  if (diff <= 0) return "";
  if (diff < 60) return `${diff} min`;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (mins === 0) return hours === 1 ? "1 h" : `${hours} h`;
  return `${hours} h ${mins} min`;
}

function snapTimeValueToQuarterHour(value: string): string {
  const parsed = parseTimeInput(value);
  if (!parsed) return MODAL_TIME_SLOTS[0]?.value ?? "08:00";
  const snapped = snapMinutesTo15(timeToMinutes(parsed.hour, parsed.minute));
  const hour = Math.floor(snapped / 60);
  const minute = snapped % 60;
  const candidate = toTimeInputValue(hour, minute);
  const match = MODAL_TIME_SLOTS.find((s) => s.value === candidate);
  if (match) return match.value;
  const firstAfter = MODAL_TIME_SLOTS.find(
    (s) => timeToMinutes(s.hour, s.minute) >= snapped,
  );
  return firstAfter?.value ?? MODAL_TIME_SLOTS[MODAL_TIME_SLOTS.length - 1]!.value;
}

function eventDurationMinutes(event: SampleEvent): number {
  return (
    timeToMinutes(event.endHour, event.endMinute) -
    timeToMinutes(event.hour, event.minute)
  );
}

function applyTimeAtMinutes(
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

function weekColumnKey(cell: WeekDayCell): string {
  return `${cell.month}-${cell.date}`;
}

function toDateInputValue(day: number): string {
  const month = (REF_MONTH + 1).toString().padStart(2, "0");
  const date = day.toString().padStart(2, "0");
  return `${REF_YEAR}-${month}-${date}`;
}

function toTimeInputValue(hour: number, minute: number): string {
  return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
}

function parseTimeInput(value: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

function parseDateInput(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (year !== REF_YEAR || month !== REF_MONTH || day < 1 || day > 31) return null;
  return day;
}

function buildMonthGrid(year: number, month: number): GridDay[][] {
  const firstDay = new Date(year, month, 1).getDay();
  const mondayOffset = firstDay === 0 ? 6 : firstDay - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthLastDay = new Date(year, month, 0).getDate();

  const cells: GridDay[] = [];

  for (let i = mondayOffset - 1; i >= 0; i--) {
    cells.push({ day: prevMonthLastDay - i, month: "prev" });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, month: "current" });
  }
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({ day: nextDay++, month: "next" });
  }

  const weeks: GridDay[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}

function getWeekAroundDate(anchor: Date): WeekDayCell[] {
  const dow = anchor.getDay();
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + mondayOffset);

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return {
      date: d.getDate(),
      month: d.getMonth(),
      label: WEEKDAY_LABELS[i] ?? "Lun",
    };
  });
}

function formatDayHeader(date: Date): string {
  const weekday = date.toLocaleDateString("fr-FR", { weekday: "long" });
  const month = date.toLocaleDateString("fr-FR", { month: "long" });
  const cap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${cap} ${date.getDate()} ${month}`;
}

function formatMonthLabel(date: Date): string {
  const month = date.toLocaleDateString("fr-FR", { month: "long" });
  const cap = month.charAt(0).toUpperCase() + month.slice(1);
  return `${cap} ${date.getFullYear()}`;
}

function formatWeekRangeLabel(weekDays: WeekDayCell[]): string {
  const first = weekDays[0];
  const last = weekDays[6];
  if (!first || !last) return "";
  const start = new Date(REF_YEAR, first.month, first.date);
  const end = new Date(REF_YEAR, last.month, last.date);
  const startMonth = start.toLocaleDateString("fr-FR", { month: "short" });
  const endMonth = end.toLocaleDateString("fr-FR", { month: "short" });
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} ${startMonth} ${start.getFullYear()}`;
  }
  return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function eventsForDay(events: SampleEvent[], day: number): SampleEvent[] {
  return events.filter((e) => eventSpansDay(e, day)).sort(
    (a, b) =>
      a.day - b.day ||
      a.hour * 60 + a.minute - (b.hour * 60 + b.minute),
  );
}

function eventsForWeekDayCell(
  events: SampleEvent[],
  cell: WeekDayCell,
): SampleEvent[] {
  return events.filter((e) => eventOnCalendarDay(e, cell.month, cell.date)).sort(
    (a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute),
  );
}

function getBarRounding(event: SampleEvent, day: number): string {
  const end = eventEndDay(event);
  if (end <= event.day) return "rounded";

  const isStart = day === event.day;
  const isEnd = day === end;

  if (isStart && isEnd) return "rounded";
  if (isStart) return "rounded-l-md rounded-r-none";
  if (isEnd) return "rounded-r-md rounded-l-none";
  return "rounded-none";
}

function isTodayCell(month: number, date: number): boolean {
  return month === REF_MONTH && date === TODAY_DAY;
}

function isSunday(date: Date): boolean {
  return date.getDay() === 0;
}

function gridDayToDate(anchorDate: Date, cell: GridDay): Date {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  if (cell.month === "current") return new Date(year, month, cell.day);
  if (cell.month === "prev") return new Date(year, month - 1, cell.day);
  return new Date(year, month + 1, cell.day);
}

function weekCellToDate(cell: WeekDayCell): Date {
  return new Date(REF_YEAR, cell.month, cell.date);
}

function clampTimelineMinutes(totalMinutes: number): number {
  const min = timeToMinutes(FIRST_HOUR, 0);
  const max = timeToMinutes(LAST_HOUR, 0) - SNAP_MINUTES;
  return Math.max(min, Math.min(max, totalMinutes));
}

function snapTimeFromClientY(
  clientY: number,
  gridTop: number,
): { hour: number; minute: number } {
  const y = clientY - gridTop;
  const rawMinutes = (y / HOUR_HEIGHT) * 60 + timeToMinutes(FIRST_HOUR, 0);
  const snapped = snapMinutesTo15(rawMinutes);
  const clamped = clampTimelineMinutes(snapped);
  return {
    hour: Math.floor(clamped / 60),
    minute: clamped % 60,
  };
}

function hitTestWeekColumn(clientX: number, clientY: number): number | undefined {
  const elements = document.elementsFromPoint(clientX, clientY);
  for (const el of elements) {
    const col = el.closest("[data-week-column]");
    if (!col) continue;
    const idx = Number(col.getAttribute("data-week-column"));
    if (Number.isFinite(idx)) return idx;
  }
  return undefined;
}

function TypeChip({ type }: { type: EventType }) {
  const style = TYPE_COLORS[type];
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold md:text-[11px]",
        style.chip,
      )}
    >
      {style.label}
    </span>
  );
}

function SnapGuideLine({ topPx }: { topPx: number }) {
  return (
    <div
      className="pointer-events-none absolute right-0 left-0 z-30 h-px bg-[#004ac6]/35"
      style={{ top: topPx }}
      aria-hidden
    />
  );
}

function dragPreviewTimeRange(
  event: SampleEvent,
  dragState: DragState,
): string | null {
  if (
    !dragState?.moved ||
    dragState.id !== event.id ||
    dragState.previewHour === undefined ||
    dragState.previewMinute === undefined
  ) {
    return null;
  }
  const startMinutes = timeToMinutes(
    dragState.previewHour,
    dragState.previewMinute,
  );
  const endMinutes = startMinutes + eventDurationMinutes(event);
  return `${formatTimeLabel(dragState.previewHour, dragState.previewMinute)} – ${formatTimeLabel(Math.floor(endMinutes / 60), endMinutes % 60)}`;
}

function TimelineEventBlock({
  event,
  variant,
  overlapIndex = 0,
  dragState,
  columnIndex,
  onDragPointerDown,
  onDragPointerMove,
  onDragPointerUp,
  onEventClick,
  eventModalOpen,
}: {
  event: SampleEvent;
  variant: "week" | "day";
  overlapIndex?: number;
  dragState: DragState;
  columnIndex?: number;
  eventModalOpen: boolean;
  onDragPointerDown: CalendarInteractionProps["onDragPointerDown"];
  onDragPointerMove: CalendarInteractionProps["onDragPointerMove"];
  onDragPointerUp: CalendarInteractionProps["onDragPointerUp"];
  onEventClick: (event: SampleEvent) => void;
}) {
  const bar = TYPE_BAR[event.type];
  const isDragging = dragState?.id === event.id && dragState.moved;
  const top = eventTopPx(event);
  const height = eventHeightPx(event);
  const inset = overlapIndex * 4;
  const showCompactLine = height < BLOCK_HEIGHT_TITLE_ONLY;
  const showTimeRow = !showCompactLine;
  const showPill = height >= BLOCK_HEIGHT_WITH_PILL;
  const displayTimeRange =
    dragPreviewTimeRange(event, dragState) ?? formatTimeRange(event);

  return (
    <div
      role="button"
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        const columnEl = e.currentTarget.parentElement;
        const columnWidth = columnEl?.getBoundingClientRect().width ?? 0;
        const gridTop = columnEl?.getBoundingClientRect().top ?? 0;
        e.currentTarget.setPointerCapture(e.pointerId);
        onDragPointerDown(e, {
          view: variant,
          event,
          columnWidth: variant === "week" ? columnWidth : undefined,
          columnIndex: variant === "week" ? columnIndex : undefined,
          gridTop,
        });
      }}
      onPointerMove={onDragPointerMove}
      onPointerUp={onDragPointerUp}
      onPointerCancel={onDragPointerUp}
      onKeyDown={(e) => {
        if (eventModalOpen) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onEventClick(event);
        }
      }}
      className={cn(
        "absolute z-10 box-border flex cursor-grab flex-col justify-start gap-0.5 overflow-hidden rounded-md border border-white/20 px-1.5 py-1 text-left shadow-sm select-none touch-none active:cursor-grabbing",
        bar.bg,
        bar.text,
        focusRing,
        "hover:brightness-110 active:brightness-95",
        isDragging && "z-50 cursor-grabbing opacity-95 shadow-lg",
        variant === "week" ? "left-0.5 right-0.5" : "left-1 right-2 md:left-2 md:right-3",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        marginLeft: inset > 0 ? `${inset}px` : undefined,
        WebkitUserSelect: "none",
        userSelect: "none",
      }}
      aria-label={`${event.title}, ${formatTimeRange(event)}`}
    >
      {showCompactLine ? (
        <span className="block shrink-0 truncate text-[10px] font-bold leading-4 md:text-xs">
          <span className="font-semibold tabular-nums opacity-90">
            {displayTimeRange}
          </span>
          <span className="opacity-75" aria-hidden>
            {" · "}
          </span>
          {event.title}
        </span>
      ) : (
        <>
          {showTimeRow && (
            <span
              className={cn(
                "block shrink-0 truncate text-[10px] font-semibold leading-4 tabular-nums md:text-xs",
                isDragging ? "opacity-100" : "opacity-90",
              )}
            >
              {displayTimeRange}
            </span>
          )}
          <span className="block shrink-0 truncate text-[10px] font-bold leading-4 md:text-xs">
            {event.title}
          </span>
        </>
      )}
      {showPill && (
        <span className="block shrink-0 pt-0.5">
          <span
            className={cn(
              "inline-block rounded-full px-1.5 py-px text-[9px] font-semibold leading-none md:text-[10px]",
              TYPE_COLORS[event.type].chip,
            )}
          >
            {TYPE_COLORS[event.type].label}
          </span>
        </span>
      )}
    </div>
  );
}

function HourGutter({ className }: { className?: string }) {
  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ height: TIMELINE_HEIGHT }}
      aria-hidden
    >
      {HOUR_LABELS.map((hour, i) => (
        <div
          key={hour}
          className="absolute right-1 left-0 flex items-start justify-end pr-1 md:pr-2"
          style={{ top: i * HOUR_HEIGHT, height: HOUR_HEIGHT }}
        >
          <span className="text-[10px] font-medium tabular-nums text-[#94a3b8] md:text-xs">
            {hour.toString().padStart(2, "0")}h
          </span>
        </div>
      ))}
    </div>
  );
}

function HourGridlines() {
  return (
    <>
      {Array.from({ length: GRID_HOUR_COUNT }, (_, i) => (
        <div
          key={i}
          className="pointer-events-none absolute right-0 left-0 border-b border-[#E2E8F0]"
          style={{ top: i * HOUR_HEIGHT, height: HOUR_HEIGHT }}
        />
      ))}
    </>
  );
}

function ViewToggle({
  view,
  onChange,
}: {
  view: CalendarView;
  onChange: (v: CalendarView) => void;
}) {
  const options: { id: CalendarView; label: string }[] = [
    { id: "month", label: "Mois" },
    { id: "week", label: "Semaine" },
    { id: "day", label: "Jour" },
  ];

  return (
    <div
      className="flex rounded-full border border-[#E2E8F0] bg-white p-0.5"
      role="tablist"
      aria-label="Vue du calendrier"
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={view === opt.id}
          onClick={() => onChange(opt.id)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-semibold md:px-4 md:py-2",
            pressMotion,
            focusRing,
            view === opt.id
              ? "bg-[#004ac6] text-white"
              : "bg-transparent text-[#434655] hover:bg-[#f2f3ff] hover:text-[#131b2e]",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function CalendarNav({
  view,
  label,
  onPrev,
  onNext,
}: {
  view: CalendarView;
  label: string;
  onPrev: () => void;
  onNext: () => void;
}) {
  const prevLabel =
    view === "day"
      ? "Jour précédent"
      : view === "week"
        ? "Semaine précédente"
        : "Mois précédent";
  const nextLabel =
    view === "day"
      ? "Jour suivant"
      : view === "week"
        ? "Semaine suivante"
        : "Mois suivant";

  return (
    <div className="flex items-center gap-1 md:gap-2">
      <button
        type="button"
        aria-label={prevLabel}
        onClick={onPrev}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white md:h-9 md:w-9",
          pressMotion,
          focusRing,
          "hover:border-[#004ac6] hover:bg-[#f2f3ff] active:bg-[#eaedff]",
        )}
      >
        <ChevronLeft className="h-4 w-4 text-[#434655]" strokeWidth={1.5} aria-hidden />
      </button>
      <span className="min-w-22 text-center text-sm font-bold tracking-[-0.02em] text-[#131b2e] md:min-w-26 md:text-base">
        {label}
      </span>
      <button
        type="button"
        aria-label={nextLabel}
        onClick={onNext}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white md:h-9 md:w-9",
          pressMotion,
          focusRing,
          "hover:border-[#004ac6] hover:bg-[#f2f3ff] active:bg-[#eaedff]",
        )}
      >
        <ChevronRight className="h-4 w-4 text-[#434655]" strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}

function MonthEventChip({
  event,
  dayNum,
  showLabel,
  dragState,
  onDragPointerDown,
  onDragPointerMove,
  onDragPointerUp,
  onEventClick,
  eventModalOpen,
}: {
  event: SampleEvent;
  dayNum: number;
  showLabel: boolean;
  dragState: DragState;
  eventModalOpen: boolean;
  onDragPointerDown: CalendarInteractionProps["onDragPointerDown"];
  onDragPointerMove: CalendarInteractionProps["onDragPointerMove"];
  onDragPointerUp: CalendarInteractionProps["onDragPointerUp"];
  onEventClick: (event: SampleEvent) => void;
}) {
  const barStyle = TYPE_BAR[event.type];
  const isDragging = dragState?.id === event.id && dragState.moved;

  return (
    <div
      role="button"
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        onDragPointerDown(e, { view: "month", event });
      }}
      onPointerMove={(e) => {
        e.stopPropagation();
        onDragPointerMove(e);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        onDragPointerUp(e);
      }}
      onPointerCancel={(e) => {
        e.stopPropagation();
        onDragPointerUp(e);
      }}
      onKeyDown={(e) => {
        if (eventModalOpen) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onEventClick(event);
        }
      }}
      className={cn(
        "block min-w-0 cursor-grab truncate px-1 py-0.5 text-[10px] font-medium leading-tight select-none touch-none active:cursor-grabbing md:text-xs",
        barStyle.bg,
        barStyle.text,
        getBarRounding(event, dayNum),
        isDragging && "relative z-50 cursor-grabbing opacity-95 shadow-lg pointer-events-none",
        focusRing,
      )}
      style={
        isDragging
          ? {
              transform: `translate(${dragState.dx}px, ${dragState.dy}px)`,
              WebkitUserSelect: "none",
              userSelect: "none",
            }
          : { WebkitUserSelect: "none", userSelect: "none" }
      }
    >
      {showLabel ? event.title : "\u00A0"}
    </div>
  );
}

function MonthDayCell({
  cell,
  events,
  dragState,
  anchorDate,
  eventModalOpen,
  onDragPointerDown,
  onDragPointerMove,
  onDragPointerUp,
  onEventClick,
}: {
  cell: GridDay;
  anchorDate: Date;
} & CalendarInteractionProps) {
  const isCurrentMonth = cell.month === "current";
  const dayNum = cell.day;
  const showEvents =
    isCurrentMonth &&
    anchorDate.getMonth() === REF_MONTH &&
    anchorDate.getFullYear() === REF_YEAR;
  const dayEvents = showEvents ? eventsForDay(events, dayNum) : [];
  const isToday = isCurrentMonth && dayNum === TODAY_DAY;
  const cellIsSunday = isSunday(gridDayToDate(anchorDate, cell));
  const visibleEvents = dayEvents.slice(0, 3);
  const overflowCount = dayEvents.length - visibleEvents.length;
  const isDropTarget =
    isCurrentMonth &&
    dragState?.view === "month" &&
    dragState.moved &&
    dragState.previewMonthDay === dayNum;

  return (
    <div
      data-day={isCurrentMonth ? dayNum : undefined}
      className={cn(
        "relative flex min-h-11 min-w-0 flex-col border-r border-b border-[#E2E8F0] p-0.5 text-left last:border-r-0 md:min-h-28 md:p-1.5 lg:min-h-32",
        isToday && "bg-[#004ac6] md:bg-[#f2f6ff] md:ring-1 md:ring-inset md:ring-[#004ac6]/30",
        !isToday && cellIsSunday && "bg-[#f5f6f8] md:bg-[#f6f7f9] md:hover:bg-[#f0f1f4]",
        !isToday && !cellIsSunday && "bg-white md:hover:bg-[#f8f9ff]",
        !isCurrentMonth && "bg-[#fafafa] md:bg-[#f9fafb]",
        isDropTarget && DROP_HIGHLIGHT,
      )}
      aria-label={
        isCurrentMonth
          ? `${dayNum} mai${dayEvents.length ? `, ${dayEvents.length} événement(s)` : ""}`
          : `${dayNum}`
      }
    >
      <span
        className={cn(
          "shrink-0 self-start px-0.5 pt-0.5 text-xs font-semibold tabular-nums md:px-1 md:pt-0 md:text-sm",
          isToday && "text-white md:text-[#131b2e]",
          !isToday && isCurrentMonth && !cellIsSunday && "text-[#131b2e]",
          !isToday && isCurrentMonth && cellIsSunday && "text-[#94a3b8]",
          !isCurrentMonth && "text-[#94a3b8]",
        )}
      >
        <span
          className={cn(
            "inline-flex h-5 w-5 items-center justify-center md:h-7 md:w-7",
            isToday && "md:rounded-full md:bg-[#004ac6] md:text-white",
          )}
        >
          {dayNum}
        </span>
      </span>

      {isCurrentMonth && dayEvents.length > 0 && (
        <span className="mt-auto flex w-full flex-col gap-px px-0.5 pb-0.5 md:hidden">
          {dayEvents.slice(0, 2).map((ev) => (
            <span
              key={ev.id}
              className={cn("h-1 w-full rounded-sm", TYPE_BAR[ev.type].bg)}
              aria-hidden
            />
          ))}
        </span>
      )}

      {isCurrentMonth && (
        <span className="mt-1 hidden min-w-0 flex-1 flex-col gap-0.5 md:flex">
          {visibleEvents.map((ev) => (
            <MonthEventChip
              key={`${ev.id}-${dayNum}`}
              event={ev}
              dayNum={dayNum}
              showLabel={dayNum === ev.day}
              dragState={dragState}
              eventModalOpen={eventModalOpen}
              onDragPointerDown={onDragPointerDown}
              onDragPointerMove={onDragPointerMove}
              onDragPointerUp={onDragPointerUp}
              onEventClick={onEventClick}
            />
          ))}
          {overflowCount > 0 && (
            <span className="px-0.5 text-[10px] font-medium text-[#94a3b8]">
              +{overflowCount}
            </span>
          )}
        </span>
      )}
    </div>
  );
}

function MonthView({
  anchorDate,
  ...props
}: { anchorDate: Date } & CalendarInteractionProps) {
  const weeks = useMemo(
    () => buildMonthGrid(anchorDate.getFullYear(), anchorDate.getMonth()),
    [anchorDate],
  );
  const isDraggingMonth = props.dragState?.view === "month" && props.dragState.moved;

  return (
    <div
      className={cn(
        "mt-4 w-full min-w-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white",
        isDraggingMonth && "select-none",
      )}
      style={isDraggingMonth ? { WebkitUserSelect: "none", userSelect: "none" } : undefined}
    >
      <div className="grid grid-cols-7 border-b border-[#E2E8F0]">
        {WEEKDAY_HEADERS_MOBILE.map((h, i) => (
          <div
            key={`m-${h}-${i}`}
            className="py-1 text-center text-[10px] font-semibold uppercase tracking-wide text-[#94a3b8] md:hidden"
          >
            {h}
          </div>
        ))}
        {WEEKDAY_HEADERS_DESKTOP.map((h) => (
          <div
            key={`d-${h}`}
            className="hidden py-2 text-center text-xs font-semibold uppercase tracking-wide text-[#434655] md:block"
          >
            {h}
          </div>
        ))}
      </div>

      {weeks.map((week, wi) => (
        <div key={wi} className="grid grid-cols-7">
          {week.map((cell, di) => (
            <MonthDayCell
              key={`${wi}-${di}-${cell.month}-${cell.day}`}
              cell={cell}
              anchorDate={anchorDate}
              {...props}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function WeekMobileList({
  weekDays,
  events,
  onEventClick,
}: {
  weekDays: WeekDayCell[];
  events: SampleEvent[];
  onEventClick: (event: SampleEvent) => void;
}) {
  const weekEvents = useMemo(() => {
    const daysInWeek = weekDays
      .filter((d) => d.month === REF_MONTH)
      .map((d) => d.date);
    return events.filter((e) =>
      daysInWeek.some((d) => eventSpansDay(e, d)),
    ).sort(
      (a, b) =>
        a.day - b.day || a.hour * 60 + a.minute - (b.hour * 60 + b.minute),
    );
  }, [weekDays, events]);

  const grouped = useMemo(() => {
    const map = new Map<number, SampleEvent[]>();
    for (const ev of weekEvents) {
      const end = eventEndDay(ev);
      for (let d = ev.day; d <= end; d++) {
        const list = map.get(d) ?? [];
        if (!list.some((e) => e.id === ev.id)) {
          list.push(ev);
        }
        map.set(d, list);
      }
    }
    return [...map.entries()].sort(([a], [b]) => a - b);
  }, [weekEvents]);

  return (
    <ul className="mt-4 flex flex-col gap-4">
      {grouped.map(([day, dayGroupedEvents]) => (
        <li key={day}>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#434655] md:text-xs">
            {formatDayHeader(new Date(REF_YEAR, REF_MONTH, day))}
          </p>
          <ul className="mt-2 flex flex-col gap-2">
            {dayGroupedEvents.map((ev) => (
              <li key={`${day}-${ev.id}`}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onEventClick(ev)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onEventClick(ev);
                    }
                  }}
                  className={cn(
                    "flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-left md:gap-3 md:px-3.5 md:py-3",
                    pressMotion,
                    focusRing,
                    "hover:border-[#004ac6] hover:bg-[#f2f3ff] active:border-[#003ea8] active:bg-[#eaedff]",
                  )}
                >
                  <span
                    className={cn(
                      "h-8 w-1 shrink-0 rounded-full md:h-9",
                      TYPE_COLORS[ev.type].dot,
                    )}
                    aria-hidden
                  />
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[#434655]">
                    {formatTimeRange(ev)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-snug tracking-[-0.01em] text-[#131b2e] md:text-base">
                    {ev.title}
                  </span>
                  <TypeChip type={ev.type} />
                </div>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function WeekDesktopGrid({
  weekDays,
  events,
  dragState,
  eventModalOpen,
  onDragPointerDown,
  onDragPointerMove,
  onDragPointerUp,
  onEventClick,
}: CalendarInteractionProps) {
  const activeWeekDrag =
    dragState?.moved &&
    dragState.view === "week" &&
    dragState.previewHour !== undefined &&
    dragState.previewMinute !== undefined
      ? dragState
      : null;

  const guideTopPx = activeWeekDrag
    ? ((timeToMinutes(activeWeekDrag.previewHour!, activeWeekDrag.previewMinute!) -
        timeToMinutes(FIRST_HOUR, 0)) /
        60) *
      HOUR_HEIGHT
    : null;

  return (
    <div className="mt-4 w-full min-w-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
      <div
        className="grid border-b border-[#E2E8F0]"
        style={{ gridTemplateColumns: "48px repeat(7, minmax(0, 1fr))" }}
      >
        <div className="border-r border-[#E2E8F0] bg-[#fafafa]" aria-hidden />
        {weekDays.map((d) => {
          const today = isTodayCell(d.month, d.date);
          const columnIsSunday = isSunday(weekCellToDate(d));

          return (
            <button
              key={`hdr-${d.label}-${d.date}-${d.month}`}
              type="button"
              className={cn(
                "flex min-w-0 flex-col items-center border-r border-[#E2E8F0] px-1 py-2 last:border-r-0",
                pressMotion,
                focusRing,
                "hover:bg-[#f2f3ff] active:bg-[#eaedff]",
                today && "bg-[#f2f6ff]",
                !today && columnIsSunday && "bg-[#f6f7f9]",
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-medium md:text-xs",
                  today
                    ? "font-semibold text-[#004ac6]"
                    : columnIsSunday
                      ? "text-[#94a3b8]"
                      : "text-[#434655]",
                )}
              >
                {d.label}
              </span>
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums md:h-8 md:w-8",
                  today
                    ? "bg-[#004ac6] text-white"
                    : columnIsSunday
                      ? "text-[#94a3b8]"
                      : "text-[#131b2e]",
                )}
              >
                {d.date}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="grid"
        style={{ gridTemplateColumns: "48px repeat(7, minmax(0, 1fr))" }}
      >
        <HourGutter className="w-12 border-r border-[#E2E8F0] bg-[#fafafa]" />

        {weekDays.map((d, columnIndex) => {
          const dayEvents = eventsForWeekDayCell(events, d);
          const today = isTodayCell(d.month, d.date);
          const columnIsSunday = isSunday(weekCellToDate(d));
          const showGuide =
            activeWeekDrag !== null &&
            activeWeekDrag.previewWeekColumnIndex === columnIndex &&
            guideTopPx !== null;

          return (
            <div
              key={`col-${weekColumnKey(d)}`}
              data-week-column={columnIndex}
              className={cn(
                "relative min-w-0 border-r border-[#E2E8F0] last:border-r-0",
                today && "bg-[#f2f6ff]/40",
                !today && columnIsSunday && "bg-[#f6f7f9]",
              )}
              style={{ height: TIMELINE_HEIGHT }}
            >
              <HourGridlines />
              {showGuide && guideTopPx !== null && (
                <SnapGuideLine topPx={guideTopPx} />
              )}
              {dayEvents.map((ev, i) => (
                <TimelineEventBlock
                  key={`${d.date}-${ev.id}`}
                  event={ev}
                  variant="week"
                  overlapIndex={overlapIndexFor(dayEvents, i)}
                  dragState={dragState}
                  columnIndex={columnIndex}
                  eventModalOpen={eventModalOpen}
                  onDragPointerDown={onDragPointerDown}
                  onDragPointerMove={onDragPointerMove}
                  onDragPointerUp={onDragPointerUp}
                  onEventClick={onEventClick}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeekView(props: CalendarInteractionProps) {
  return (
    <div className="mt-4 w-full min-w-0">
      <div className="md:hidden">
        <WeekMobileList
          weekDays={props.weekDays}
          events={props.events}
          onEventClick={props.onEventClick}
        />
      </div>
      <div className="hidden md:block">
        <WeekDesktopGrid {...props} />
      </div>
    </div>
  );
}

function DayView({
  anchorDate,
  ...props
}: { anchorDate: Date } & CalendarInteractionProps) {
  const anchorDay = anchorDate.getDate();
  const isToday = isSameCalendarDay(
    anchorDate,
    new Date(REF_YEAR, REF_MONTH, TODAY_DAY),
  );
  const dayIsSunday = isSunday(anchorDate);
  const dayEvents = useMemo(
    () =>
      anchorDate.getMonth() === REF_MONTH
        ? eventsForDay(props.events, anchorDay)
        : [],
    [props.events, anchorDay, anchorDate],
  );

  const activeDayDrag =
    props.dragState?.moved &&
    props.dragState.view === "day" &&
    props.dragState.previewHour !== undefined &&
    props.dragState.previewMinute !== undefined
      ? props.dragState
      : null;

  const guideTopPx = activeDayDrag
    ? ((timeToMinutes(activeDayDrag.previewHour!, activeDayDrag.previewMinute!) -
        timeToMinutes(FIRST_HOUR, 0)) /
        60) *
      HOUR_HEIGHT
    : null;

  return (
    <div className="mt-4 w-full min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            className={cn(
              "text-lg font-bold tracking-[-0.02em] md:text-2xl",
              isToday
                ? "text-[#131b2e]"
                : dayIsSunday
                  ? "text-[#94a3b8]"
                  : "text-[#131b2e]",
            )}
          >
            {isToday ? "Aujourd\u2019hui" : formatDayHeader(anchorDate)}
          </h2>
          {isToday && (
            <p className="mt-0.5 text-xs font-medium text-[#434655] md:text-sm">
              {formatDayHeader(anchorDate)}
            </p>
          )}
        </div>
        <p className="text-xs font-medium text-[#434655] md:text-sm">
          {dayEvents.length} événement{dayEvents.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="mt-4 w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="flex w-full">
          <HourGutter className="w-10 border-r border-[#E2E8F0] bg-[#fafafa] md:w-12" />
          <div
            className="relative min-w-0 flex-1"
            style={{ height: TIMELINE_HEIGHT }}
          >
            <HourGridlines />
            {activeDayDrag && guideTopPx !== null && (
              <SnapGuideLine topPx={guideTopPx} />
            )}
            {dayEvents.map((ev, i) => (
              <TimelineEventBlock
                key={ev.id}
                event={ev}
                variant="day"
                overlapIndex={overlapIndexFor(dayEvents, i)}
                dragState={props.dragState}
                eventModalOpen={props.eventModalOpen}
                onDragPointerDown={props.onDragPointerDown}
                onDragPointerMove={props.onDragPointerMove}
                onDragPointerUp={props.onDragPointerUp}
                onEventClick={props.onEventClick}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

type ModalTimeOption = {
  value: string;
  label: string;
  sublabel?: string;
};

function ModalTimeSelect({
  id,
  ariaLabel,
  value,
  options,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: {
  id: string;
  ariaLabel: string;
  value: string;
  options: ModalTimeOption[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (value: string) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const displayLabel = useMemo(() => {
    const parsed = parseTimeInput(value);
    return parsed ? formatTimeLabel(parsed.hour, parsed.minute) : value;
  }, [value]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (pointerEvent: PointerEvent) => {
      if (!rootRef.current?.contains(pointerEvent.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const selected = listRef.current.querySelector('[data-selected="true"]');
    selected?.scrollIntoView({ block: "nearest" });
  }, [isOpen, value]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={onToggle}
        className={cn(
          "rounded-lg px-2.5 py-1.5 text-sm font-medium tabular-nums transition-colors",
          pressMotion,
          focusRing,
          isOpen
            ? "bg-[#eaedff] text-[#004ac6] ring-1 ring-[#004ac6]/25"
            : "text-[#131b2e] hover:bg-[#f2f3ff]",
        )}
      >
        {displayLabel}
      </button>
      {isOpen && (
        <ul
          ref={listRef}
          role="listbox"
          aria-labelledby={id}
          className="absolute top-full left-0 z-50 mt-1 max-h-52 w-48 overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white py-1 shadow-lg"
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  data-selected={selected ? "true" : undefined}
                  onClick={() => {
                    onChange(opt.value);
                    onClose();
                  }}
                  className={cn(
                    "flex w-full items-baseline gap-1 px-3 py-2 text-left text-sm tabular-nums",
                    pressMotion,
                    focusRing,
                    selected
                      ? "bg-[#f2f3ff] font-semibold text-[#004ac6]"
                      : "text-[#131b2e] hover:bg-[#f8f9ff]",
                  )}
                >
                  <span>{opt.label}</span>
                  {opt.sublabel && (
                    <span className="text-xs font-normal text-[#94a3b8]">
                      ({opt.sublabel})
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function formatModalScheduleParts(
  dateValue: string,
  startTimeValue: string,
  endTimeValue: string,
): { datePart: string; timePart: string } {
  const parsedDay = parseDateInput(dateValue);
  const parsedStart = parseTimeInput(startTimeValue);
  const parsedEnd = parseTimeInput(endTimeValue);
  if (!parsedDay) return { datePart: "", timePart: "" };

  const d = new Date(REF_YEAR, REF_MONTH, parsedDay);
  const weekday = d.toLocaleDateString("fr-FR", { weekday: "long" });
  const month = d.toLocaleDateString("fr-FR", { month: "long" });
  const cap = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const datePart = `${cap} ${parsedDay} ${month}`;

  if (!parsedStart || !parsedEnd) return { datePart, timePart: "" };
  return {
    datePart,
    timePart: `${formatTimeLabel(parsedStart.hour, parsedStart.minute)} – ${formatTimeLabel(parsedEnd.hour, parsedEnd.minute)}`,
  };
}

function EventEditModal({
  event,
  onClose,
  onSave,
}: {
  event: SampleEvent;
  onClose: () => void;
  onSave: (patch: {
    title: string;
    day: number;
    hour: number;
    minute: number;
    endHour: number;
    endMinute: number;
    type: EventType;
    description: string;
  }) => void;
}) {
  const [titre, setTitre] = useState(event.title);
  const [dateValue, setDateValue] = useState(toDateInputValue(event.day));
  const [startTimeValue, setStartTimeValue] = useState(() =>
    snapTimeValueToQuarterHour(toTimeInputValue(event.hour, event.minute)),
  );
  const [endTimeValue, setEndTimeValue] = useState(() =>
    snapTimeValueToQuarterHour(toTimeInputValue(event.endHour, event.endMinute)),
  );
  const [type, setType] = useState<EventType>(event.type);
  const [description, setDescription] = useState(event.description ?? "");
  const [openTimePicker, setOpenTimePicker] = useState<"start" | "end" | null>(
    null,
  );

  const startTimeOptions = useMemo<ModalTimeOption[]>(
    () =>
      MODAL_TIME_SLOTS.map((slot) => ({
        value: slot.value,
        label: formatTimeLabel(slot.hour, slot.minute),
      })),
    [],
  );

  const endTimeOptions = useMemo<ModalTimeOption[]>(() => {
    const parsedStart = parseTimeInput(startTimeValue);
    if (!parsedStart) return [];
    const startMinutes = timeToMinutes(parsedStart.hour, parsedStart.minute);
    return MODAL_TIME_SLOTS.filter(
      (slot) => timeToMinutes(slot.hour, slot.minute) > startMinutes,
    ).map((slot) => {
      const endMinutes = timeToMinutes(slot.hour, slot.minute);
      return {
        value: slot.value,
        label: formatTimeLabel(slot.hour, slot.minute),
        sublabel: formatDurationFr(startMinutes, endMinutes),
      };
    });
  }, [startTimeValue]);

  const scheduleParts = useMemo(
    () => formatModalScheduleParts(dateValue, startTimeValue, endTimeValue),
    [dateValue, startTimeValue, endTimeValue],
  );

  const handleStartTimeChange = useCallback((value: string) => {
    const snapped = snapTimeValueToQuarterHour(value);
    setStartTimeValue(snapped);
    setEndTimeValue((prevEnd) => {
      const start = parseTimeInput(snapped);
      const end = parseTimeInput(prevEnd);
      if (!start || !end) return prevEnd;
      if (timeToMinutes(end.hour, end.minute) <= timeToMinutes(start.hour, start.minute)) {
        const bumped = timeToMinutes(start.hour, start.minute) + 30;
        return snapTimeValueToQuarterHour(
          toTimeInputValue(Math.floor(bumped / 60), bumped % 60),
        );
      }
      return prevEnd;
    });
  }, []);

  const handleEndTimeChange = useCallback((value: string) => {
    setEndTimeValue(snapTimeValueToQuarterHour(value));
  }, []);

  const fieldClass = cn(
    "w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#131b2e]",
    focusRing,
    "transition-colors hover:border-[#004ac6]",
  );

  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const handleSave = useCallback(() => {
    const parsedDay = parseDateInput(dateValue);
    const parsedStart = parseTimeInput(startTimeValue);
    const parsedEnd = parseTimeInput(endTimeValue);
    if (!parsedDay || !parsedStart || !parsedEnd) {
      return;
    }

    let endHour = parsedEnd.hour;
    let endMinute = parsedEnd.minute;
    if (
      timeToMinutes(endHour, endMinute) <=
      timeToMinutes(parsedStart.hour, parsedStart.minute)
    ) {
      const bumped = timeToMinutes(parsedStart.hour, parsedStart.minute) + 30;
      endHour = Math.floor(bumped / 60);
      endMinute = bumped % 60;
    }

    // in-session only — not persisted to backend
    onSave({
      title: titre.trim() || event.title,
      day: parsedDay,
      hour: parsedStart.hour,
      minute: parsedStart.minute,
      endHour,
      endMinute,
      type,
      description: description.trim(),
    });
    onClose();
  }, [
    dateValue,
    startTimeValue,
    endTimeValue,
    titre,
    type,
    description,
    event.title,
    onSave,
    onClose,
  ]);

  const handleFormKeyDown = (keyboardEvent: React.KeyboardEvent<HTMLFormElement>) => {
    if (keyboardEvent.key !== "Escape") return;
    keyboardEvent.preventDefault();
    if (openTimePicker) {
      setOpenTimePicker(null);
    } else {
      onClose();
    }
  };

  const handleFormSubmit = (submitEvent: React.FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    if (openTimePicker) return;
    handleSave();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="presentation"
    >
      <div
        role="button"
        tabIndex={-1}
        aria-label="Fermer la fenêtre"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Détail de l'événement"
        className="relative z-10 w-full max-w-[520px] rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl md:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleFormSubmit} onKeyDown={handleFormKeyDown}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <input
              ref={titleInputRef}
              type="text"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ajouter un titre"
              className={cn(
                "w-full border-0 border-b border-transparent bg-transparent pb-1 text-xl font-semibold tracking-[-0.02em] text-[#131b2e] placeholder:text-[#94a3b8]",
                focusRing,
                "hover:border-[#E2E8F0] focus:border-[#004ac6]",
              )}
            />
            {scheduleParts.datePart && (
              <p className="mt-1.5 text-sm text-[#434655]">
                <span className="font-medium text-[#131b2e]">
                  {scheduleParts.datePart}
                </span>
                {scheduleParts.timePart && (
                  <>
                    <span className="mx-1.5 text-[#94a3b8]" aria-hidden>
                      ·
                    </span>
                    <span className="font-medium tabular-nums text-[#131b2e]">
                      {scheduleParts.timePart}
                    </span>
                  </>
                )}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#434655]",
              focusRing,
              "transition-colors hover:bg-[#f2f3ff] hover:text-[#004ac6]",
            )}
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-5">
          <div className="flex gap-3">
            <Clock
              className="mt-1 h-5 w-5 shrink-0 text-[#94a3b8]"
              strokeWidth={1.5}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <label className="sr-only" htmlFor="event-date">
                  Date
                </label>
                <input
                  id="event-date"
                  type="date"
                  value={dateValue}
                  onChange={(e) => setDateValue(e.target.value)}
                  className={cn(fieldClass, "sm:max-w-46")}
                />
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
                  <ModalTimeSelect
                    id="event-start-time"
                    ariaLabel="Heure de début"
                    value={startTimeValue}
                    options={startTimeOptions}
                    isOpen={openTimePicker === "start"}
                    onToggle={() =>
                      setOpenTimePicker((prev) =>
                        prev === "start" ? null : "start",
                      )
                    }
                    onClose={() => setOpenTimePicker(null)}
                    onChange={handleStartTimeChange}
                  />
                  <span className="shrink-0 text-sm text-[#94a3b8]" aria-hidden>
                    –
                  </span>
                  <ModalTimeSelect
                    id="event-end-time"
                    ariaLabel="Heure de fin"
                    value={endTimeValue}
                    options={endTimeOptions}
                    isOpen={openTimePicker === "end"}
                    onToggle={() =>
                      setOpenTimePicker((prev) => (prev === "end" ? null : "end"))
                    }
                    onClose={() => setOpenTimePicker(null)}
                    onChange={handleEndTimeChange}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Tag
              className="mt-2 h-5 w-5 shrink-0 text-[#94a3b8]"
              strokeWidth={1.5}
              aria-hidden
            />
            <label className="min-w-0 flex-1">
              <span className="sr-only">Type</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as EventType)}
                className={fieldClass}
              >
                {(Object.keys(TYPE_COLORS) as EventType[]).map((eventType) => (
                  <option key={eventType} value={eventType}>
                    {TYPE_COLORS[eventType].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex gap-3">
            <AlignLeft
              className="mt-2 h-5 w-5 shrink-0 text-[#94a3b8]"
              strokeWidth={1.5}
              aria-hidden
            />
            <label className="min-w-0 flex-1">
              <span className="sr-only">Description</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ajouter une description"
                rows={3}
                className={cn(
                  fieldClass,
                  "resize-y min-h-18 leading-relaxed",
                )}
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold text-[#434655]",
              pressMotion,
              focusRing,
              "hover:bg-[#f2f3ff]",
            )}
          >
            Annuler
          </button>
          <button
            type="submit"
            className={cn(
              "rounded-full bg-[#004ac6] px-4 py-2 text-sm font-semibold text-white",
              pressMotion,
              focusRing,
              "hover:bg-[#003ea8]",
            )}
          >
            Enregistrer
          </button>
        </div>
        </form>
      </div>
    </div>
  );
}

function hitTestMonthDay(clientX: number, clientY: number): number | undefined {
  const elements = document.elementsFromPoint(clientX, clientY);
  for (const el of elements) {
    const cell = el.closest("[data-day]");
    if (!cell) continue;
    const day = Number(cell.getAttribute("data-day"));
    if (Number.isFinite(day)) return day;
  }
  return undefined;
}

export default function SandboxCalendarPage() {
  const [view, setView] = useState<CalendarView>("month");
  const [events, setEvents] = useState<SampleEvent[]>(INITIAL_EVENTS);
  const [anchorDate, setAnchorDate] = useState(
    () => new Date(REF_YEAR, REF_MONTH, TODAY_DAY),
  );
  const [dragState, setDragState] = useState<DragState>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const dragContextRef = useRef<DragContext | null>(null);
  const dragStateRef = useRef<DragState>(null);
  const draggingElementRef = useRef<HTMLElement | null>(null);
  const timelineRafRef = useRef<number | null>(null);
  const pendingTimelinePreviewRef = useRef<{
    previewHour: number;
    previewMinute: number;
    previewWeekColumnIndex?: number;
  } | null>(null);

  const weekDays = useMemo(() => getWeekAroundDate(anchorDate), [anchorDate]);

  const navLabel = useMemo(() => {
    if (view === "day") return formatDayHeader(anchorDate);
    if (view === "week") return formatWeekRangeLabel(weekDays);
    return formatMonthLabel(anchorDate);
  }, [view, anchorDate, weekDays]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId],
  );

  const scheduleTimelinePreview = useCallback(
    (preview: {
      previewHour: number;
      previewMinute: number;
      previewWeekColumnIndex?: number;
    }) => {
      pendingTimelinePreviewRef.current = preview;
      if (timelineRafRef.current !== null) return;

      timelineRafRef.current = requestAnimationFrame(() => {
        timelineRafRef.current = null;
        const pending = pendingTimelinePreviewRef.current;
        if (!pending) return;
        pendingTimelinePreviewRef.current = null;

        setDragState((current) => {
          if (!current) return current;
          const next: NonNullable<DragState> = {
            ...current,
            ...pending,
          };
          dragStateRef.current = next;
          return next;
        });
      });
    },
    [],
  );

  const clearTimelineDragVisual = useCallback(() => {
    if (timelineRafRef.current !== null) {
      cancelAnimationFrame(timelineRafRef.current);
      timelineRafRef.current = null;
    }
    pendingTimelinePreviewRef.current = null;
    if (draggingElementRef.current) {
      draggingElementRef.current.style.transform = "";
      draggingElementRef.current = null;
    }
  }, []);

  const handleNavPrev = useCallback(() => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (view === "day") next.setDate(next.getDate() - 1);
      else if (view === "week") next.setDate(next.getDate() - 7);
      else next.setMonth(next.getMonth() - 1);
      return next;
    });
  }, [view]);

  const handleNavNext = useCallback(() => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      if (view === "day") next.setDate(next.getDate() + 1);
      else if (view === "week") next.setDate(next.getDate() + 7);
      else next.setMonth(next.getMonth() + 1);
      return next;
    });
  }, [view]);

  const handleGoToday = useCallback(() => {
    setAnchorDate(new Date(REF_YEAR, REF_MONTH, TODAY_DAY));
    setView("day");
  }, []);

  const handleDragPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, context: DragContext) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const parentRect =
        e.currentTarget.parentElement?.getBoundingClientRect() ?? rect;

      dragContextRef.current = context;
      draggingElementRef.current = e.currentTarget;

      const next: NonNullable<DragState> = {
        id: context.event.id,
        pointerId: e.pointerId,
        view: context.view,
        startX: e.clientX,
        startY: e.clientY,
        originLeft: rect.left - parentRect.left,
        originTop: rect.top - parentRect.top,
        dx: 0,
        dy: 0,
        moved: false,
        columnWidth: context.columnWidth,
        originColumnIndex: context.columnIndex,
        originStartMinutes: timeToMinutes(
          context.event.hour,
          context.event.minute,
        ),
      };
      dragStateRef.current = next;
      setDragState(next);
    },
    [],
  );

  const handleDragPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const prev = dragStateRef.current;
      if (!prev || prev.pointerId !== e.pointerId) return;

      const dx = e.clientX - prev.startX;
      const dy = e.clientY - prev.startY;
      const dist = Math.hypot(dx, dy);
      const moved = prev.moved || dist >= DRAG_THRESHOLD;

      if (prev.view === "month") {
        setDragState((current) => {
          if (!current || current.pointerId !== e.pointerId) return current;
          const previewMonthDay = moved
            ? hitTestMonthDay(e.clientX, e.clientY)
            : current.previewMonthDay;
          const next: NonNullable<DragState> = {
            ...current,
            dx,
            dy,
            moved,
            previewMonthDay,
          };
          dragStateRef.current = next;
          return next;
        });
        return;
      }

      if (prev.view === "week" || prev.view === "day") {
        if (draggingElementRef.current) {
          draggingElementRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
        }

        if (!moved) return;

        if (!prev.moved) {
          const next: NonNullable<DragState> = { ...prev, moved: true };
          dragStateRef.current = next;
          setDragState(next);
        }

        const context = dragContextRef.current;
        const gridTop = context?.gridTop ?? 0;
        const snapped = snapTimeFromClientY(e.clientY, gridTop);

        let previewWeekColumnIndex = prev.originColumnIndex;
        if (prev.view === "week") {
          const col = hitTestWeekColumn(e.clientX, e.clientY);
          if (col !== undefined) previewWeekColumnIndex = col;
        }

        scheduleTimelinePreview({
          previewHour: snapped.hour,
          previewMinute: snapped.minute,
          previewWeekColumnIndex,
        });
      }
    },
    [scheduleTimelinePreview],
  );

  const handleDragPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const prev = dragStateRef.current;
      if (!prev || prev.pointerId !== e.pointerId) return;

      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // capture may already be released
      }

      const context = dragContextRef.current;
      const didDrag = prev.moved;

      if (prev.view === "week" || prev.view === "day") {
        clearTimelineDragVisual();
      } else {
        draggingElementRef.current = null;
      }

      dragContextRef.current = null;
      dragStateRef.current = null;
      setDragState(null);

      if (!didDrag) {
        if (context?.event) {
          setSelectedEventId(context.event.id);
        }
        return;
      }

      const eventId = prev.id;

      if (prev.view === "month" && prev.previewMonthDay !== undefined) {
        // Sandbox: in-session only. Real build → updateTask({ id, scheduledAt }).
        setEvents((eventsPrev) =>
          eventsPrev.map((ev) => {
            if (ev.id !== eventId) return ev;
            const dayDelta = prev.previewMonthDay! - ev.day;
            return {
              ...ev,
              day: prev.previewMonthDay!,
              endDay:
                ev.endDay !== undefined ? ev.endDay + dayDelta : ev.endDay,
            };
          }),
        );
        return;
      }

      if (prev.view === "week" || prev.view === "day") {
        const gridTop = context?.gridTop ?? 0;
        const snapped = snapTimeFromClientY(e.clientY, gridTop);
        let previewWeekColumnIndex = prev.previewWeekColumnIndex;

        if (prev.view === "week") {
          const col = hitTestWeekColumn(e.clientX, e.clientY);
          if (col !== undefined) previewWeekColumnIndex = col;
        }

        // Sandbox: in-session only. Real build → updateTask({ id, scheduledAt }).
        setEvents((eventsPrev) =>
          eventsPrev.map((ev) => {
            if (ev.id !== eventId) return ev;
            let updated = applyTimeAtMinutes(
              ev,
              snapped.hour,
              snapped.minute,
            );
            if (
              prev.view === "week" &&
              previewWeekColumnIndex !== undefined
            ) {
              const targetCell = weekDays[previewWeekColumnIndex];
              if (targetCell && targetCell.month === REF_MONTH) {
                updated = { ...updated, day: targetCell.date };
              }
            }
            return updated;
          }),
        );
      }
    },
    [clearTimelineDragVisual, weekDays],
  );

  const handleEventClick = useCallback((event: SampleEvent) => {
    setSelectedEventId(event.id);
  }, []);

  const handleModalSave = useCallback(
    (patch: {
      title: string;
      day: number;
      hour: number;
      minute: number;
      endHour: number;
      endMinute: number;
      type: EventType;
      description: string;
    }) => {
      setEvents((prev) =>
        prev.map((ev) => {
          if (ev.id !== selectedEventId) return ev;
          const dayDelta = patch.day - ev.day;
          return {
            ...ev,
            title: patch.title,
            day: patch.day,
            endDay:
              ev.endDay !== undefined ? ev.endDay + dayDelta : ev.endDay,
            hour: patch.hour,
            minute: patch.minute,
            time: formatTimeLabel(patch.hour, patch.minute),
            endHour: patch.endHour,
            endMinute: patch.endMinute,
            endTime: formatTimeLabel(patch.endHour, patch.endMinute),
            type: patch.type,
            description: patch.description || undefined,
          };
        }),
      );
    },
    [selectedEventId],
  );

  const interactionProps: CalendarInteractionProps = {
    events,
    dragState,
    weekDays,
    eventModalOpen: selectedEventId !== null,
    onDragPointerDown: handleDragPointerDown,
    onDragPointerMove: handleDragPointerMove,
    onDragPointerUp: handleDragPointerUp,
    onEventClick: handleEventClick,
  };

  return (
    <div
      className="min-h-full bg-[#faf8ff] pb-8 text-[13px] leading-snug text-[#434655] md:text-sm"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="mx-auto w-full max-w-[1280px] px-3 pt-4 md:px-6 md:pt-6 lg:px-8 lg:pt-8">
        <header className="flex flex-col gap-3 md:gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-lg font-extrabold leading-tight tracking-[-0.03em] text-[#131b2e] md:text-2xl">
              Mon Agenda
            </h1>
            <ViewToggle view={view} onChange={setView} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <CalendarNav
              view={view}
              label={navLabel}
              onPrev={handleNavPrev}
              onNext={handleNavNext}
            />
            <button
              type="button"
              onClick={handleGoToday}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold text-[#004ac6] md:px-4 md:py-2 md:text-sm",
                pressMotion,
                focusRing,
                "hover:bg-[#eaedff] active:bg-[#dce3ff]",
              )}
            >
              Aujourd&apos;hui
            </button>
          </div>
        </header>

        <main className="min-w-0 pb-4">
          {view === "month" && (
            <MonthView anchorDate={anchorDate} {...interactionProps} />
          )}
          {view === "week" && <WeekView {...interactionProps} />}
          {view === "day" && (
            <DayView anchorDate={anchorDate} {...interactionProps} />
          )}
        </main>
      </div>

      {selectedEvent && (
        <EventEditModal
          event={selectedEvent}
          onClose={() => setSelectedEventId(null)}
          onSave={handleModalSave}
        />
      )}
    </div>
  );
}
