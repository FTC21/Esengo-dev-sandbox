"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { MobileSubPage } from "../_components/mobile-sub-page";
import { ToggleSwitch } from "../_components/toggle-switch";
import { rowInteractive } from "../_components/styles";

type NotificationRow = {
  id: string;
  label: string;
  description?: string;
  defaultOn: boolean;
};

const NOTIFICATION_ROWS: NotificationRow[] = [
  { id: "brief", label: "Brief matinal", defaultOn: true },
  { id: "signaux", label: "Alertes signaux", defaultOn: true },
  { id: "rappels", label: "Rappels de tâches", defaultOn: true },
  { id: "email", label: "Notifications par email", defaultOn: false },
  { id: "push", label: "Notifications push", defaultOn: true },
];

export default function NotificationsPage() {
  const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      NOTIFICATION_ROWS.map((row) => [row.id, row.defaultOn]),
    ),
  );

  const setToggle = (id: string, value: boolean) => {
    setToggles((prev) => ({ ...prev, [id]: value }));
  };

  return (
    <MobileSubPage title="Notifications">
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <ul>
          {NOTIFICATION_ROWS.map((row, index) => (
            <li
              key={row.id}
              className={cn(
                "flex min-h-[52px] items-center justify-between gap-4 px-4",
                rowInteractive,
                index < NOTIFICATION_ROWS.length - 1 &&
                  "border-b border-[#E2E8F0]",
              )}
            >
              <span className="text-sm font-medium text-[#131b2e]">
                {row.label}
              </span>
              <ToggleSwitch
                label={row.label}
                checked={toggles[row.id] ?? false}
                onChange={(checked) => setToggle(row.id, checked)}
              />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        <div className="flex min-h-[52px] items-center justify-between gap-4 px-4">
          <div>
            <p className="text-sm font-medium text-[#131b2e]">Heures calmes</p>
            <p className="mt-0.5 text-xs text-[#434655]">22h00 – 07h00</p>
          </div>
          <ToggleSwitch
            label="Heures calmes"
            checked={toggles.heuresCalmes ?? true}
            onChange={(checked) => setToggle("heuresCalmes", checked)}
          />
        </div>
      </div>
    </MobileSubPage>
  );
}
