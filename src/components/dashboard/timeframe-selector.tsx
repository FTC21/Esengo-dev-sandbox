"use client";

import { useRouter, useSearchParams } from "next/navigation";

const timeframes = [
  { value: "day", label: "Jour" },
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
  { value: "quarter", label: "Trimestre" },
] as const;

export function TimeframeSelector() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = searchParams.get("timeframe") ?? "week";

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("timeframe", value);
    router.push(`?${params.toString()}`);
  }

  return (
    <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
      {timeframes.map((tf) => (
        <button
          key={tf.value}
          onClick={() => handleChange(tf.value)}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            current === tf.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
          }`}
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}
