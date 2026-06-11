"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  INITIAL_EVENTS,
  REF_MONTH,
  REF_YEAR,
  TODAY_DAY,
  TYPE_BAR,
  TYPE_COLORS,
  applyTimeAtMinutes,
  dateToDayNumber,
  eventDurationMinutes,
  eventsForDay,
  formatDayHeader,
  formatShortDayLabel,
  formatThreeDayRange,
  formatTimeLabel,
  formatTimeRange,
  isTodayDate,
  snapMinutesTo15,
  timeToMinutes,
  type SampleEvent,
} from "@/app/sandbox/calendar/calendar-sample-data";

type MobileView = "jour" | "3jours";

const FIRST_HOUR = 7;
const LAST_HOUR = 19;
const HOUR_HEIGHT = 48;
const GRID_HOUR_COUNT = LAST_HOUR - FIRST_HOUR;
const TIMELINE_HEIGHT = GRID_HOUR_COUNT * HOUR_HEIGHT;

const DRAG_THRESHOLD = 5;
const SWIPE_THRESHOLD = 48;
const LONG_PRESS_MS = 325;
const BLOCK_MIN_HEIGHT = 36;
const BLOCK_HEIGHT_TITLE_ONLY = 36;
const BLOCK_HEIGHT_WITH_PILL = 64;

const HOUR_LABELS = Array.from(
  { length: GRID_HOUR_COUNT + 1 },
  (_, i) => FIRST_HOUR + i,
);

const PAGE_FONT = { fontFamily: "Inter, system-ui, sans-serif" } as const;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2";

const pressMotion =
  "cursor-pointer transition-all duration-200 ease-out motion-reduce:transition-none";

type EventDragState = {
  eventId: string;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  pickedUp: boolean;
  previewHour?: number;
  previewMinute?: number;
} | null;

function eventTopPx(event: SampleEvent): number {
  const start = timeToMinutes(event.hour, event.minute);
  const first = timeToMinutes(FIRST_HOUR, 0);
  return ((start - first) / 60) * HOUR_HEIGHT;
}

function eventHeightPx(event: SampleEvent): number {
  const durationMinutes = eventDurationMinutes(event);
  const proportional = (durationMinutes / 60) * HOUR_HEIGHT;
  return Math.max(proportional, BLOCK_MIN_HEIGHT);
}

function clampTimelineMinutes(totalMinutes: number): number {
  const min = timeToMinutes(FIRST_HOUR, 0);
  const max = timeToMinutes(LAST_HOUR, 0) - 15;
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

function dragPreviewTimeRange(
  event: SampleEvent,
  previewHour: number,
  previewMinute: number,
): string {
  const startMinutes = timeToMinutes(previewHour, previewMinute);
  const endMinutes = startMinutes + eventDurationMinutes(event);
  return `${formatTimeLabel(previewHour, previewMinute)} – ${formatTimeLabel(Math.floor(endMinutes / 60), endMinutes % 60)}`;
}

function ViewPills({
  view,
  onChange,
}: {
  view: MobileView;
  onChange: (v: MobileView) => void;
}) {
  const options: { id: MobileView; label: string }[] = [
    { id: "jour", label: "Jour" },
    { id: "3jours", label: "3 jours" },
  ];

  return (
    <div
      className="flex rounded-full border border-[#E2E8F0] bg-white p-0.5"
      role="tablist"
      aria-label="Vue de l'agenda"
    >
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="tab"
          aria-selected={view === opt.id}
          onClick={() => onChange(opt.id)}
          className={cn(
            "min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold",
            pressMotion,
            focusRing,
            view === opt.id
              ? "bg-[#004ac6] text-white"
              : "bg-transparent text-[#434655] hover:bg-[#f2f3ff]",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function EventDetailModal({
  event,
  onClose,
}: {
  event: SampleEvent;
  onClose: () => void;
}) {
  const typeStyle = TYPE_COLORS[event.type];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Fermer"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Détail de l'événement"
        className="relative z-10 w-full max-w-[430px] rounded-t-2xl border border-[#E2E8F0] bg-white p-5 shadow-xl sm:mx-4 sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold tracking-tight text-[#131b2e]">
              {event.title}
            </h2>
            <p className="mt-1 text-sm font-medium tabular-nums text-[#434655]">
              {formatTimeRange(event)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#434655]",
              focusRing,
              "hover:bg-[#f2f3ff]",
            )}
          >
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <div className="mt-4">
          <span
            className={cn(
              "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
              typeStyle.chip,
            )}
          >
            {typeStyle.label}
          </span>
        </div>
        {event.description && (
          <p className="mt-4 text-sm leading-relaxed text-[#434655]">
            {event.description}
          </p>
        )}
      </div>
    </div>
  );
}

function MobileEventBlock({
  event,
  gridTopRef,
  onOpen,
  onReschedule,
  onDragVisualChange,
  onDragPreview,
}: {
  event: SampleEvent;
  gridTopRef: React.MutableRefObject<number>;
  onOpen: (event: SampleEvent) => void;
  onReschedule: (eventId: string, hour: number, minute: number) => void;
  onDragVisualChange: (active: boolean) => void;
  onDragPreview: (preview: EventDragState) => void;
}) {
  const bar = TYPE_BAR[event.type];
  const blockRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragRef = useRef<EventDragState>(null);

  const [localPreview, setLocalPreview] = useState<{
    hour: number;
    minute: number;
  } | null>(null);
  const isPickedUp = localPreview !== null;

  const top = eventTopPx(event);
  const height = eventHeightPx(event);
  const showTitleOnly = height < BLOCK_HEIGHT_TITLE_ONLY;
  const showPill = height >= BLOCK_HEIGHT_WITH_PILL;
  const displayTimeRange = localPreview
    ? dragPreviewTimeRange(event, localPreview.hour, localPreview.minute)
    : formatTimeRange(event);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;

    dragRef.current = {
      eventId: event.id,
      pointerId: e.pointerId,
      startX,
      startY,
      moved: false,
      pickedUp: false,
    };

    clearLongPressTimer();
    longPressTimerRef.current = setTimeout(() => {
      const current = dragRef.current;
      if (!current || current.moved) return;

      current.pickedUp = true;
      onDragVisualChange(true);
      blockRef.current?.setPointerCapture(e.pointerId);
      blockRef.current?.classList.add("scale-[1.03]", "shadow-lg", "z-50");
      const col = blockRef.current?.parentElement;
      if (col) gridTopRef.current = col.getBoundingClientRect().top;
      const snapped = snapTimeFromClientY(e.clientY, gridTopRef.current);
      current.previewHour = snapped.hour;
      current.previewMinute = snapped.minute;
      setLocalPreview({ hour: snapped.hour, minute: snapped.minute });
      onDragPreview({
        eventId: event.id,
        pointerId: e.pointerId,
        startX: current.startX,
        startY: current.startY,
        moved: true,
        pickedUp: true,
        previewHour: snapped.hour,
        previewMinute: snapped.minute,
      });
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = dragRef.current;
    if (!current || current.pointerId !== e.pointerId) return;

    const dx = e.clientX - current.startX;
    const dy = e.clientY - current.startY;
    const dist = Math.hypot(dx, dy);

    if (!current.pickedUp && dist >= DRAG_THRESHOLD) {
      clearLongPressTimer();
      current.moved = true;
      return;
    }

    if (!current.pickedUp) return;

    current.moved = true;
    if (blockRef.current) {
      blockRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    }

    const col = blockRef.current?.parentElement;
    if (col) gridTopRef.current = col.getBoundingClientRect().top;
    const snapped = snapTimeFromClientY(e.clientY, gridTopRef.current);
    current.previewHour = snapped.hour;
    current.previewMinute = snapped.minute;
    setLocalPreview({ hour: snapped.hour, minute: snapped.minute });
    onDragPreview({
      eventId: event.id,
      pointerId: e.pointerId,
      startX: current.startX,
      startY: current.startY,
      moved: true,
      pickedUp: true,
      previewHour: snapped.hour,
      previewMinute: snapped.minute,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const current = dragRef.current;
    clearLongPressTimer();

    if (!current || current.pointerId !== e.pointerId) return;

    if (current.pickedUp) {
      try {
        blockRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // already released
      }
      if (blockRef.current) {
        blockRef.current.style.transform = "";
        blockRef.current.classList.remove("scale-[1.03]", "shadow-lg", "z-50");
      }

      if (
        current.moved &&
        current.previewHour !== undefined &&
        current.previewMinute !== undefined
      ) {
        onReschedule(event.id, current.previewHour, current.previewMinute);
      }
      onDragVisualChange(false);
      onDragPreview(null);
      setLocalPreview(null);
    } else if (!current.moved) {
      onOpen(event);
    }

    dragRef.current = null;
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    handlePointerUp(e);
  };

  return (
    <div
      ref={blockRef}
      role="button"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(event);
        }
      }}
      className={cn(
        "absolute left-1 right-1 z-10 box-border flex cursor-grab flex-col justify-start gap-0.5 overflow-hidden rounded-md border border-white/20 px-1.5 py-1 text-left shadow-sm select-none touch-none",
        bar.bg,
        bar.text,
        focusRing,
        isPickedUp && "cursor-grabbing opacity-95",
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        WebkitUserSelect: "none",
        userSelect: "none",
      }}
      aria-label={`${event.title}, ${formatTimeRange(event)}`}
    >
      {showTitleOnly ? (
        <span className="block shrink-0 truncate text-[10px] font-bold leading-4">
          {event.title}
        </span>
      ) : (
        <>
          <span className="block shrink-0 truncate text-[10px] font-semibold leading-4 tabular-nums opacity-90">
            {displayTimeRange}
          </span>
          <span className="block shrink-0 truncate text-[10px] font-bold leading-4">
            {event.title}
          </span>
        </>
      )}
      {showPill && (
        <span className="block shrink-0 pt-0.5">
          <span
            className={cn(
              "inline-block rounded-full px-1.5 py-px text-[9px] font-semibold leading-none",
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

function ThreeDayEventBlock({
  event,
  onOpen,
}: {
  event: SampleEvent;
  onOpen: (event: SampleEvent) => void;
}) {
  const bar = TYPE_BAR[event.type];
  const height = eventHeightPx(event);
  const top = eventTopPx(event);
  const showTitleOnly = height < BLOCK_HEIGHT_TITLE_ONLY;
  const showPill = height >= BLOCK_HEIGHT_WITH_PILL;

  return (
    <button
      type="button"
      onClick={() => onOpen(event)}
      className={cn(
        "absolute left-0.5 right-0.5 z-10 box-border flex flex-col justify-start gap-0.5 overflow-hidden rounded px-1 py-0.5 text-left shadow-sm select-none",
        bar.bg,
        bar.text,
        focusRing,
      )}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        WebkitUserSelect: "none",
        userSelect: "none",
      }}
    >
      {showTitleOnly ? (
        <span className="block shrink-0 truncate text-[8px] font-bold leading-3">
          {event.title}
        </span>
      ) : (
        <>
          <span className="block shrink-0 truncate text-[8px] font-semibold leading-3 tabular-nums opacity-90">
            {formatTimeRange(event)}
          </span>
          <span className="block shrink-0 truncate text-[8px] font-bold leading-3">
            {event.title}
          </span>
        </>
      )}
      {showPill && (
        <span
          className={cn(
            "inline-block shrink-0 truncate rounded-full px-1 text-[7px] font-semibold",
            TYPE_COLORS[event.type].chip,
          )}
        >
          {TYPE_COLORS[event.type].label}
        </span>
      )}
    </button>
  );
}

function HourGutter({ narrow }: { narrow?: boolean }) {
  return (
    <div
      className={cn("relative shrink-0 bg-[#fafafa]", narrow ? "w-8" : "w-10")}
      style={{ height: TIMELINE_HEIGHT }}
      aria-hidden
    >
      {HOUR_LABELS.map((hour, i) => (
        <div
          key={hour}
          className="absolute right-0 left-0 flex items-start justify-end pr-1"
          style={{ top: i * HOUR_HEIGHT, height: HOUR_HEIGHT }}
        >
          <span className="text-[9px] font-medium tabular-nums text-[#94a3b8]">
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

function SnapGuideLine({ topPx }: { topPx: number }) {
  return (
    <div
      className="pointer-events-none absolute right-0 left-0 z-30 h-px bg-[#004ac6]/35"
      style={{ top: topPx }}
      aria-hidden
    />
  );
}

export default function MobileCalendarPage() {
  const [view, setView] = useState<MobileView>("jour");
  const [events, setEvents] = useState<SampleEvent[]>(INITIAL_EVENTS);
  const [anchorDate, setAnchorDate] = useState(
    () => new Date(REF_YEAR, REF_MONTH, TODAY_DAY),
  );
  const [selectedEvent, setSelectedEvent] = useState<SampleEvent | null>(null);
  const [dragPreview, setDragPreview] = useState<EventDragState>(null);
  const [isEventDragging, setIsEventDragging] = useState(false);

  const gridTopRef = useRef(0);
  const swipeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
  } | null>(null);

  const stepDays = view === "jour" ? 1 : 3;

  const navLabel = useMemo(() => {
    if (view === "jour") return formatDayHeader(anchorDate);
    return formatThreeDayRange(anchorDate);
  }, [view, anchorDate]);

  const threeDays = useMemo(() => {
    return Array.from({ length: 3 }, (_, i) => {
      const d = new Date(anchorDate);
      d.setDate(anchorDate.getDate() + i);
      return d;
    });
  }, [anchorDate]);

  const jourDayNumber = dateToDayNumber(anchorDate);
  const jourEvents = useMemo(
    () => (jourDayNumber !== null ? eventsForDay(events, jourDayNumber) : []),
    [events, jourDayNumber],
  );

  const handlePrev = useCallback(() => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() - stepDays);
      return next;
    });
  }, [stepDays]);

  const handleNext = useCallback(() => {
    setAnchorDate((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + stepDays);
      return next;
    });
  }, [stepDays]);

  const handleToday = useCallback(() => {
    setAnchorDate(new Date(REF_YEAR, REF_MONTH, TODAY_DAY));
  }, []);

  const handleReschedule = useCallback(
    (eventId: string, hour: number, minute: number) => {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? applyTimeAtMinutes(ev, hour, minute) : ev,
        ),
      );
    },
    [],
  );

  const handleSwipePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (isEventDragging || e.button !== 0) return;
    swipeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      active: true,
    };
  };

  const handleSwipePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current;
    if (!swipe || swipe.pointerId !== e.pointerId || !swipe.active) return;

    const dx = e.clientX - swipe.startX;
    const dy = e.clientY - swipe.startY;

    if (
      Math.abs(dx) > Math.abs(dy) &&
      Math.abs(dx) >= SWIPE_THRESHOLD &&
      !isEventDragging
    ) {
      if (dx < 0) handleNext();
      else handlePrev();
    }

    swipeRef.current = null;
  };

  const guideTopPx =
    dragPreview?.previewHour !== undefined &&
    dragPreview.previewMinute !== undefined
      ? ((timeToMinutes(dragPreview.previewHour, dragPreview.previewMinute) -
          timeToMinutes(FIRST_HOUR, 0)) /
          60) *
        HOUR_HEIGHT
      : null;

  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-10 text-sm text-[#434655]"
      style={PAGE_FONT}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 pt-4">
        <header className="mb-4 space-y-3">
          <h1 className="text-base font-bold tracking-tight text-[#131b2e]">
            Mon Agenda
          </h1>

          <ViewPills view={view} onChange={setView} />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Période précédente"
                onClick={handlePrev}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white",
                  pressMotion,
                  focusRing,
                  "hover:border-[#004ac6] hover:bg-[#f2f3ff]",
                )}
              >
                <ChevronLeft
                  className="h-5 w-5 text-[#434655]"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </button>
              <span className="min-w-30 text-center text-sm font-bold text-[#131b2e]">
                {navLabel}
              </span>
              <button
                type="button"
                aria-label="Période suivante"
                onClick={handleNext}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-full border border-[#E2E8F0] bg-white",
                  pressMotion,
                  focusRing,
                  "hover:border-[#004ac6] hover:bg-[#f2f3ff]",
                )}
              >
                <ChevronRight
                  className="h-5 w-5 text-[#434655]"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </button>
            </div>
            <button
              type="button"
              onClick={handleToday}
              className={cn(
                "min-h-[44px] rounded-full px-3 py-2 text-xs font-semibold text-[#004ac6]",
                pressMotion,
                focusRing,
                "hover:bg-[#eaedff] active:bg-[#dce3ff]",
              )}
            >
              Aujourd&apos;hui
            </button>
          </div>
        </header>

        {view === "jour" && (
          <section
            onPointerDown={handleSwipePointerDown}
            onPointerUp={handleSwipePointerUp}
            onPointerCancel={handleSwipePointerUp}
            className="select-none"
            style={{ WebkitUserSelect: "none", userSelect: "none" }}
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-bold text-[#131b2e]">
                {formatDayHeader(anchorDate)}
              </h2>
              <p className="text-xs font-medium text-[#434655]">
                {jourEvents.length} événement
                {jourEvents.length !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <div
                className="max-h-[calc(100vh-220px)] overflow-y-auto overscroll-contain"
                style={{ touchAction: "pan-y" }}
              >
                <div className="flex w-full">
                  <HourGutter />
                  <div
                    className="relative min-w-0 flex-1 border-l border-[#E2E8F0]"
                    style={{ height: TIMELINE_HEIGHT }}
                    ref={(el) => {
                      if (el) {
                        gridTopRef.current = el.getBoundingClientRect().top;
                      }
                    }}
                  >
                    <HourGridlines />
                    {guideTopPx !== null && <SnapGuideLine topPx={guideTopPx} />}
                    {jourEvents.map((ev) => (
                      <MobileEventBlock
                        key={ev.id}
                        event={ev}
                        gridTopRef={gridTopRef}
                        onOpen={setSelectedEvent}
                        onReschedule={handleReschedule}
                        onDragVisualChange={setIsEventDragging}
                        onDragPreview={setDragPreview}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {view === "3jours" && (
          <section
            onPointerDown={handleSwipePointerDown}
            onPointerUp={handleSwipePointerUp}
            onPointerCancel={handleSwipePointerUp}
            className="select-none"
            style={{ WebkitUserSelect: "none", userSelect: "none" }}
          >
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
              <div
                className="grid border-b border-[#E2E8F0]"
                style={{ gridTemplateColumns: "32px repeat(3, minmax(0, 1fr))" }}
              >
                <div className="border-r border-[#E2E8F0] bg-[#fafafa]" />
                {threeDays.map((day) => {
                  const today = isTodayDate(day);
                  return (
                    <div
                      key={day.toISOString()}
                      className={cn(
                        "flex flex-col items-center border-r border-[#E2E8F0] px-0.5 py-2 last:border-r-0",
                        today && "bg-[#f2f6ff]",
                      )}
                    >
                      <span
                        className={cn(
                          "text-[9px] font-medium",
                          today ? "text-[#004ac6]" : "text-[#434655]",
                        )}
                      >
                        {formatShortDayLabel(day)}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold tabular-nums",
                          today
                            ? "bg-[#004ac6] text-white"
                            : "text-[#131b2e]",
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div
                className="max-h-[calc(100vh-240px)] overflow-y-auto overscroll-contain"
                style={{ touchAction: "pan-y" }}
              >
                <div
                  className="grid"
                  style={{
                    gridTemplateColumns: "32px repeat(3, minmax(0, 1fr))",
                  }}
                >
                  <HourGutter narrow />
                  {threeDays.map((day) => {
                    const dayNum = dateToDayNumber(day);
                    const dayEvents =
                      dayNum !== null ? eventsForDay(events, dayNum) : [];
                    const today = isTodayDate(day);

                    return (
                      <div
                        key={`col-${day.toISOString()}`}
                        className={cn(
                          "relative min-w-0 border-r border-[#E2E8F0] last:border-r-0",
                          today && "bg-[#f2f6ff]/40",
                        )}
                        style={{ height: TIMELINE_HEIGHT }}
                      >
                        <HourGridlines />
                        {dayEvents.map((ev) => (
                          <ThreeDayEventBlock
                            key={ev.id}
                            event={ev}
                            onOpen={setSelectedEvent}
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {selectedEvent && (
        <EventDetailModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  );
}
