"use client";

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── BIS design tokens (sandbox) ─────────────────────────────────────────────
const COLORS = {
  primary: "#004ac6",
  accent: "#2563eb",
  amber: "#feae2c",
  amberTint: "#fff4e0",
  green: "#007e37",
  softGreen: "#e8f5ec",
  pageBg: "#faf8ff",
  surface: "#ffffff",
  textPrimary: "#131b2e",
  textSecondary: "#434655",
  border: "#E2E8F0",
  muted: "#64748b",
  primaryTint: "#eaedff",
  hoverTint: "#f2f3ff",
} as const;

const PAGE_FONT = { fontFamily: "Inter, system-ui, sans-serif" } as const;

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004ac6] focus-visible:ring-offset-2";

// ─── Hardcoded sample data (sandbox only) ────────────────────────────────────
type MetricDirection = "higherIsBetter" | "lowerIsBetter";

type ObjectiveRow = {
  label: string;
  current: number;
  goal: number;
  unit?: string;
  isPercent?: boolean;
};

const OBJECTIVES: ObjectiveRow[] = [
  { label: "Visites", current: 8, goal: 10 },
  { label: "Tâches", current: 12, goal: 15 },
  { label: "Conversion", current: 34, goal: 40, isPercent: true },
];

type RailMetric = {
  label: string;
  value: string;
  delta: string;
  direction: MetricDirection;
  isPositive: boolean;
  extraCaption?: string;
};

const RAIL_METRICS: RailMetric[] = [
  {
    label: "Taux de conversion",
    value: "34%",
    delta: "↑ 5 pts",
    direction: "higherIsBetter",
    isPositive: true,
  },
  {
    label: "Valeur du pipeline",
    value: "18 500 000 F CFA",
    delta: "↑",
    direction: "higherIsBetter",
    isPositive: true,
  },
  {
    label: "Temps de réponse",
    value: "2h 15min",
    delta: "↓ plus rapide",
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

const TAKEAWAYS = [
  { text: "Meilleur taux de conversion ce mois", tone: "win" as const },
  { text: "Plus que 2 visites pour ton objectif", tone: "next-step" as const },
  { text: "Pipeline en croissance", tone: "win" as const },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function formatFCFA(amount: number): string {
  const formatted = amount
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${formatted} F CFA`;
}

function formatObjectiveValue(row: ObjectiveRow): string {
  if (row.isPercent) return `${row.current}%`;
  return String(row.current);
}

function formatObjectiveGoal(row: ObjectiveRow): string {
  if (row.isPercent) return `${row.goal}%`;
  return String(row.goal);
}

function objectiveProgress(row: ObjectiveRow): number {
  return Math.min(row.current / row.goal, 1);
}

function progressBarColor(progress: number): string {
  return progress >= 0.9 ? COLORS.green : COLORS.primary;
}

function trendColor(metric: RailMetric): string {
  return metric.isPositive ? COLORS.green : COLORS.amber;
}

// ─── Shell ───────────────────────────────────────────────────────────────────
function CardShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E2E8F0] bg-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

// ─── Main column components ──────────────────────────────────────────────────
function StatusHeadline() {
  return (
    <p className="text-xl font-semibold leading-snug text-[#131b2e] lg:text-2xl">
      Ta performance est{" "}
      <span className="text-[#007e37]">en hausse cette semaine</span> ✨
    </p>
  );
}

function StatCardA() {
  return (
    <CardShell className="flex flex-col p-5">
      <p className="text-sm font-medium text-[#434655]">
        Tâches terminées · cette semaine
      </p>
      <p className="mt-2 text-4xl font-bold tabular-nums text-[#131b2e]">12</p>
      <p className="mt-2 text-sm font-semibold text-[#007e37]">↑ 20% vs S-1</p>
    </CardShell>
  );
}

function StatCardB() {
  return (
    <CardShell className="flex flex-col p-5">
      <p className="text-sm font-medium text-[#434655]">Statut</p>
      <div className="mt-3 flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#007e37]"
          aria-hidden
        />
        <span className="text-lg font-semibold text-[#131b2e]">En bonne voie</span>
      </div>
      <p className="mt-2 text-sm text-[#434655]">Objectif visites : 8/10</p>
    </CardShell>
  );
}

type TrendTooltipProps = {
  active?: boolean;
  payload?: { value: number; payload: { week: string } }[];
};

function TrendTooltip({ active, payload }: TrendTooltipProps) {
  if (!active || !payload?.length) return null;

  const item = payload[0];
  return (
    <div
      className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm shadow-sm"
      style={PAGE_FONT}
    >
      <span className="font-semibold text-[#131b2e]">{item.value}</span>
      <span className="ml-1 text-[#434655]">tâches · {item.payload.week}</span>
    </div>
  );
}

type PinnedBarLabelProps = {
  x?: number;
  y?: number;
  width?: number;
  value?: number;
  index?: number;
};

function PinnedBarLabel({
  x = 0,
  y = 0,
  width = 0,
  value = 0,
  index = 0,
}: PinnedBarLabelProps) {
  if (index !== TREND_WEEKS.length - 1 || value !== LATEST_TREND_VALUE) {
    return null;
  }

  const centerX = x + width / 2;
  const pillWidth = 32;
  const pillHeight = 20;

  return (
    <g>
      <rect
        x={centerX - pillWidth / 2}
        y={y - 28}
        width={pillWidth}
        height={pillHeight}
        rx={10}
        fill={COLORS.softGreen}
      />
      <text
        x={centerX}
        y={y - 14}
        textAnchor="middle"
        fill={COLORS.green}
        fontSize={12}
        fontWeight={600}
        style={PAGE_FONT}
      >
        {value}
      </text>
    </g>
  );
}

function TrendChartCard() {
  return (
    <CardShell className="flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-base font-semibold text-[#131b2e]">
          Évolution — tâches terminées
        </h2>
        <span className="shrink-0 rounded-full bg-[#e8f5ec] px-2.5 py-1 text-xs font-semibold text-[#007e37]">
          ↑ 20% vs S-1
        </span>
      </div>

      <div className="mt-6 h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[...TREND_WEEKS]}
            margin={{ top: 32, right: 12, left: -8, bottom: 4 }}
            barCategoryGap="20%"
          >
            <XAxis
              dataKey="week"
              tick={{ fontSize: 12, fill: COLORS.textSecondary }}
              axisLine={{ stroke: COLORS.border }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 14]}
              tick={{ fontSize: 11, fill: COLORS.muted }}
              axisLine={false}
              tickLine={false}
              width={28}
            />
            <Tooltip content={<TrendTooltip />} cursor={{ fill: "transparent" }} />
            <Bar
              dataKey="value"
              fill={COLORS.primary}
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
              label={<PinnedBarLabel />}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-4 rounded-xl bg-[#e8f5ec] px-4 py-3 text-center text-sm text-[#007e37]">
        Tu progresses régulièrement — continue sur cette lancée.
      </p>
    </CardShell>
  );
}

function PipelineDonutSection() {
  const dominant = PIPELINE_STAGES.reduce((max, stage) =>
    stage.amount > max.amount ? stage : max,
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
      <CardShell className="p-6">
        <h2 className="text-base font-semibold text-[#131b2e]">
          Pipeline par étape
        </h2>
        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={[...PIPELINE_STAGES]}
                dataKey="amount"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={88}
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
                  borderRadius: 12,
                  border: `1px solid ${COLORS.border}`,
                  fontSize: 12,
                  fontFamily: "Inter, system-ui, sans-serif",
                  boxShadow: "none",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 space-y-2">
          {PIPELINE_STAGES.map((stage) => (
            <li
              key={stage.name}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: stage.color }}
                  aria-hidden
                />
                <span className="text-[#434655]">{stage.name}</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums text-[#131b2e]">
                {formatFCFA(stage.amount)}
              </span>
            </li>
          ))}
        </ul>
      </CardShell>

      <div className="flex flex-col justify-center px-2 lg:px-4">
        <p className="text-base leading-relaxed text-[#131b2e]">
          La majorité de ta valeur est en{" "}
          <span className="font-semibold text-[#007e37]">
            {dominant.name.toLowerCase()}
          </span>
          .
        </p>
        <p className="mt-2 text-sm text-[#434655]">
          {formatFCFA(
            PIPELINE_STAGES.reduce((sum, stage) => sum + stage.amount, 0),
          )}{" "}
          au total dans ton pipeline actif.
        </p>
      </div>
    </div>
  );
}

// ─── Right rail components ───────────────────────────────────────────────────
function ObjectivesCard() {
  return (
    <CardShell className="p-5">
      <h2 className="text-sm font-semibold text-[#131b2e]">Objectif du mois</h2>
      <ul className="mt-4 space-y-5">
        {OBJECTIVES.map((row) => {
          const progress = objectiveProgress(row);
          const remaining = row.goal - row.current;
          const barColor = progressBarColor(progress);

          return (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-[#434655]">
                  {row.label}
                </span>
                <span className="text-sm font-semibold tabular-nums text-[#131b2e]">
                  {formatObjectiveValue(row)} / {formatObjectiveGoal(row)}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${progress * 100}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
              {row.label === "Visites" && remaining > 0 ? (
                <p className="mt-1.5 text-xs font-medium text-[#feae2c]">
                  Plus que {remaining} pour ton objectif
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </CardShell>
  );
}

function RailMetricsStack() {
  return (
    <div className="space-y-5 px-1">
      {RAIL_METRICS.map((metric) => (
        <div key={metric.label}>
          <p className="text-xs font-medium text-[#434655]">{metric.label}</p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span
              className={cn(
                "font-bold text-[#131b2e]",
                metric.label === "Valeur du pipeline"
                  ? "text-base"
                  : "text-xl",
              )}
            >
              {metric.value}
            </span>
            <span
              className="text-sm font-semibold"
              style={{ color: trendColor(metric) }}
            >
              {metric.delta}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function TakeawaysCard() {
  return (
    <CardShell className="p-5">
      <h2 className="text-sm font-semibold text-[#131b2e]">À retenir</h2>
      <ul className="mt-4 space-y-3">
        {TAKEAWAYS.map((item) => (
          <li key={item.text} className="flex items-start gap-2.5">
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
                "text-sm leading-relaxed",
                item.tone === "win" ? "text-[#131b2e]" : "text-[#434655]",
              )}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </CardShell>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default function DesktopPerformanceSandboxPage() {
  return (
    <div
      className="min-h-full bg-[#faf8ff] text-sm text-[#434655]"
      style={PAGE_FONT}
    >
      <div className="mx-auto w-full max-w-[1280px] px-6 py-8 lg:px-8 lg:py-10">
        <header className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#131b2e]">
            Ma performance
          </h1>
          <p className="mt-1 text-sm text-[#434655]">Cette semaine</p>
        </header>

        <div className="flex flex-col gap-8 lg:flex-row lg:gap-10">
          <div className="min-w-0 flex-[7] space-y-6">
            <StatusHeadline />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <StatCardA />
              <StatCardB />
            </div>

            <TrendChartCard />

            <PipelineDonutSection />
          </div>

          <aside className="min-w-0 flex-[3] space-y-6">
            <ObjectivesCard />
            <RailMetricsStack />
            <TakeawaysCard />
          </aside>
        </div>
      </div>
    </div>
  );
}
