"use client";

import { useState } from "react";
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── BIS design tokens (sandbox) ───────────────────────────────────────────────
const COLORS = {
  primary: "#004ac6",
  accent: "#2563eb",
  amber: "#feae2c",
  green: "#007e37",
  softGreen: "#e8f5ec",
  pageBg: "#faf8ff",
  textPrimary: "#131b2e",
  textSecondary: "#434655",
  border: "#E2E8F0",
  muted: "#64748b",
} as const;

const PAGE_FONT = { fontFamily: "Inter, system-ui, sans-serif" } as const;

// ─── Hardcoded sample data (sandbox only) ────────────────────────────────────
const VISITS_CURRENT = 8;
const VISITS_GOAL = 10;
const VISITS_REMAINING = 2;
const VISITS_PROGRESS = VISITS_CURRENT / VISITS_GOAL;

const STREAK_DAYS = 5;
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"] as const;
/** Mon–Fri completed; index 4 = today (Vendredi) */
const STREAK_COMPLETED = [true, true, true, true, true, false, false];
const TODAY_INDEX = 4;

type MetricDirection = "higherIsBetter" | "lowerIsBetter";

type HeadlineMetric = {
  label: string;
  value: string;
  delta: string;
  caption: string;
  direction: MetricDirection;
  /** Whether the delta direction is favorable for this metric */
  isPositive: boolean;
};

const HEADLINE_METRICS: HeadlineMetric[] = [
  {
    label: "Tâches terminées",
    value: "12",
    delta: "↑ 20%",
    caption: "en hausse cette semaine",
    direction: "higherIsBetter",
    isPositive: true,
  },
  {
    label: "Taux de conversion",
    value: "34%",
    delta: "↑ 5 pts",
    caption: "ton meilleur taux ce mois",
    direction: "higherIsBetter",
    isPositive: true,
  },
  {
    label: "Valeur du pipeline",
    value: "18 500 000 F CFA",
    delta: "↑",
    caption: "+2 nouvelles opportunités",
    direction: "higherIsBetter",
    isPositive: true,
  },
  {
    label: "Temps de réponse moyen",
    value: "2h 15min",
    delta: "↓",
    caption: "plus rapide que la semaine dernière",
    direction: "lowerIsBetter",
    isPositive: true,
  },
];

const TREND_WEEKS = [
  { week: "S1", value: 6 },
  { week: "S2", value: 8 },
  { week: "S3", value: 7 },
  { week: "S4", value: 9 },
  { week: "S5", value: 10 },
  { week: "S6", value: 9 },
  { week: "S7", value: 11 },
  { week: "S8", value: 12 },
] as const;

const LATEST_TREND_VALUE = TREND_WEEKS[TREND_WEEKS.length - 1].value;

const PIPELINE_STAGES = [
  { name: "Prospection", amount: 2_500_000, color: COLORS.primary },
  { name: "Qualification", amount: 3_000_000, color: COLORS.accent },
  { name: "Proposition", amount: 4_000_000, color: COLORS.amber },
  { name: "Négociation", amount: 9_000_000, color: COLORS.green },
] as const;

const PERIOD_OPTIONS = ["Cette semaine", "Ce mois", "Cette année"] as const;

type TakeawayTone = "win" | "next-step";

const TAKEAWAYS: { text: string; tone: TakeawayTone }[] = [
  { text: "Tu as terminé 12 tâches cette semaine, +20%", tone: "win" },
  {
    text: "Plus que 2 visites pour atteindre ton objectif du mois",
    tone: "next-step",
  },
  {
    text: "Ton taux de conversion est à son meilleur niveau ce mois",
    tone: "win",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatFCFA(amount: number): string {
  const formatted = amount
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formatted} F CFA`;
}

function progressBarColor(progress: number): string {
  return progress >= 0.9 ? COLORS.green : COLORS.primary;
}

function formatWeekTick(index: number): string {
  if (index === 0) return "S-7";
  if (index === TREND_WEEKS.length - 1) return "cette sem.";
  return "";
}

// ─── Sub-components ──────────────────────────────────────────────────────────
function ObjectiveCard() {
  const barColor = progressBarColor(VISITS_PROGRESS);

  return (
    <div className="flex min-h-[140px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <p className="text-[10px] font-medium leading-tight text-[#434655]">
        Objectif du mois · Visites
      </p>
      <p className="mt-1 text-3xl font-bold leading-none text-[#131b2e]">
        {VISITS_CURRENT}
      </p>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${VISITS_PROGRESS * 100}%`,
            backgroundColor: barColor,
          }}
        />
      </div>
      <p className="mt-1 text-[10px] text-[#434655]">Objectif {VISITS_GOAL}</p>
      <p className="mt-auto pt-2 text-[10px] font-medium text-[#feae2c]">
        Plus que {VISITS_REMAINING} pour ton objectif
      </p>
    </div>
  );
}

function StreakCard() {
  return (
    <div className="flex min-h-[140px] flex-col rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <p className="text-xs font-medium text-[#131b2e]">
        <span aria-hidden>🔥</span> {STREAK_DAYS} jours
      </p>
      <div className="mt-3 flex justify-between gap-0.5">
        {WEEKDAYS.map((day, index) => {
          const completed = STREAK_COMPLETED[index];
          const isToday = index === TODAY_INDEX;

          return (
            <div key={`${day}-${index}`} className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-medium text-[#434655]">{day}</span>
              <span
                className={cn(
                  "h-3 w-3 rounded-full",
                  completed
                    ? "bg-[#007e37]"
                    : "border border-[#E2E8F0] bg-white",
                  isToday && "ring-2 ring-[#004ac6] ring-offset-1",
                )}
                aria-label={
                  completed
                    ? `${day} complété`
                    : isToday
                      ? `${day}, aujourd'hui`
                      : `${day}, non complété`
                }
              />
            </div>
          );
        })}
      </div>
      <p className="mt-auto pt-3 text-[10px] text-[#434655]">
        Série active cette semaine
      </p>
    </div>
  );
}

function PeriodPills({
  selected,
  onSelect,
}: {
  selected: (typeof PERIOD_OPTIONS)[number];
  onSelect: (period: (typeof PERIOD_OPTIONS)[number]) => void;
}) {
  return (
    <div className="flex gap-2" role="group" aria-label="Période">
      {PERIOD_OPTIONS.map((period) => {
        const isSelected = period === selected;
        return (
          <button
            key={period}
            type="button"
            onClick={() => onSelect(period)}
            className={cn(
              "min-h-[44px] flex-1 rounded-full px-2 text-xs font-medium transition-colors",
              isSelected
                ? "bg-[#004ac6] text-white"
                : "border border-[#E2E8F0] bg-white text-[#434655]",
            )}
          >
            {period}
          </button>
        );
      })}
    </div>
  );
}

function HeadlineCard({ metric }: { metric: HeadlineMetric }) {
  const trendColor = metric.isPositive ? COLORS.green : COLORS.amber;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <p className="text-[10px] font-medium text-[#434655]">{metric.label}</p>
      <div className="mt-1 flex items-baseline gap-2">
        <span
          className={cn(
            "font-bold leading-none text-[#131b2e]",
            metric.label === "Valeur du pipeline"
              ? "text-lg"
              : "text-2xl",
          )}
        >
          {metric.value}
        </span>
        <span
          className="text-xs font-semibold"
          style={{ color: trendColor }}
          aria-label={
            metric.direction === "lowerIsBetter" && metric.isPositive
              ? "amélioration — plus rapide"
              : "tendance positive"
          }
        >
          {metric.delta}
        </span>
      </div>
      <p className="mt-1.5 text-[10px] text-[#434655]">{metric.caption}</p>
    </div>
  );
}

type PinnedDotProps = {
  cx?: number;
  cy?: number;
  index?: number;
};

function PinnedValueDot({ cx = 0, cy = 0, index = 0 }: PinnedDotProps) {
  if (index !== TREND_WEEKS.length - 1) {
    return <circle cx={cx} cy={cy} r={0} fill="none" />;
  }

  const pillWidth = 28;
  const pillHeight = 18;

  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={4}
        fill={COLORS.green}
        stroke="#fff"
        strokeWidth={2}
      />
      <rect
        x={cx - pillWidth / 2}
        y={cy - 30}
        width={pillWidth}
        height={pillHeight}
        rx={9}
        fill={COLORS.softGreen}
      />
      <text
        x={cx}
        y={cy - 17}
        textAnchor="middle"
        fill={COLORS.green}
        fontSize={11}
        fontWeight={600}
        style={PAGE_FONT}
      >
        {LATEST_TREND_VALUE}
      </text>
    </g>
  );
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { value: number; payload: { week: string } }[];
}) {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  return (
    <div
      className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs shadow-sm"
      style={PAGE_FONT}
    >
      <span className="font-semibold text-[#131b2e]">{item.value}</span>
      <span className="ml-1 text-[#434655]">tâches</span>
    </div>
  );
}

function TrendChart() {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <h2 className="text-sm font-semibold text-[#131b2e]">
        Évolution — tâches terminées
      </h2>
      <div className="mt-3 h-[180px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={[...TREND_WEEKS]}
            margin={{ top: 24, right: 8, left: -20, bottom: 0 }}
          >
            <XAxis
              dataKey="week"
              tickFormatter={(_, index) => formatWeekTick(index)}
              tick={{ fontSize: 10, fill: COLORS.textSecondary }}
              axisLine={{ stroke: COLORS.border }}
              tickLine={false}
              interval={0}
            />
            <YAxis
              domain={[4, 14]}
              tick={{ fontSize: 10, fill: COLORS.muted }}
              axisLine={false}
              tickLine={false}
              width={24}
            />
            <Tooltip content={<TrendTooltip />} />
            <Line
              type="monotone"
              dataKey="value"
              stroke={COLORS.primary}
              strokeWidth={2}
              dot={<PinnedValueDot />}
              activeDot={{ r: 4, fill: COLORS.primary }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TakeawaysList() {
  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <h2 className="text-sm font-semibold text-[#131b2e]">À retenir</h2>
      <ul className="mt-3 space-y-2.5">
        {TAKEAWAYS.map((item) => (
          <li key={item.text} className="flex items-start gap-2">
            {item.tone === "win" ? (
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-[#007e37]"
                strokeWidth={2.5}
                aria-hidden
              />
            ) : (
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#feae2c]"
                aria-hidden
              />
            )}
            <span
              className={cn(
                "text-xs leading-relaxed",
                item.tone === "win"
                  ? "text-[#131b2e]"
                  : "text-[#434655]",
              )}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PipelineDonut() {
  const total = PIPELINE_STAGES.reduce((sum, s) => sum + s.amount, 0);
  const dominant = PIPELINE_STAGES.reduce((max, s) =>
    s.amount > max.amount ? s : max,
  );

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3">
      <h2 className="text-sm font-semibold text-[#131b2e]">Répartition</h2>
      <div className="mt-2 h-[160px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={[...PIPELINE_STAGES]}
              dataKey="amount"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={42}
              outerRadius={68}
              paddingAngle={2}
              stroke="none"
            >
              {PIPELINE_STAGES.map((stage) => (
                <Cell key={stage.name} fill={stage.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => formatFCFA(Number(value))}
              contentStyle={{
                borderRadius: 8,
                border: `1px solid ${COLORS.border}`,
                fontSize: 11,
                fontFamily: "Inter, system-ui, sans-serif",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-1 space-y-1">
        {PIPELINE_STAGES.map((stage) => (
          <li
            key={stage.name}
            className="flex items-center justify-between gap-2 text-[10px]"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: stage.color }}
                aria-hidden
              />
              <span className="truncate text-[#434655]">{stage.name}</span>
            </span>
            <span className="shrink-0 font-medium text-[#131b2e]">
              {formatFCFA(stage.amount)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] text-[#434655]">
        La majorité de ta valeur est en{" "}
        {dominant.name.toLowerCase()} ({formatFCFA(total)} au total)
      </p>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function AgentPerformanceSandboxPage() {
  // sandbox: visual only — toggles sample set or no-op
  const [period, setPeriod] =
    useState<(typeof PERIOD_OPTIONS)[number]>("Cette semaine");

  return (
    <div
      className="min-h-screen bg-[#faf8ff] pb-24 text-sm text-[#434655]"
      style={PAGE_FONT}
    >
      <div className="mx-auto w-full max-w-[430px] px-4 py-6">
        <header>
          <h1 className="text-xl font-bold tracking-tight text-[#131b2e]">
            Ma performance
          </h1>
          <p className="mt-1 text-xs text-[#434655]">Cette semaine</p>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <ObjectiveCard />
          <StreakCard />
        </div>

        <div className="mt-4">
          <PeriodPills selected={period} onSelect={setPeriod} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {HEADLINE_METRICS.map((metric) => (
            <HeadlineCard key={metric.label} metric={metric} />
          ))}
        </div>

        <div className="mt-4 space-y-3">
          <TrendChart />
          <TakeawaysList />
          <PipelineDonut />
        </div>

        <p className="mt-4 rounded-xl bg-[#e8f5ec] px-3 py-2 text-center text-[10px] leading-relaxed text-[#007e37]">
          Tu progresses régulièrement — continue sur cette lancée.
        </p>
      </div>
    </div>
  );
}
