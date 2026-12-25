"use client";

import React from "react";
import { OperatingHours } from "@/lib/mock-data";
import { Checkbox, Input } from "./primitives";

const DAY_GROUPS: { key: keyof OperatingHours; label: string }[] = [
  { key: "weekday", label: "Weekday (Mon–Fri)" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
  { key: "holiday", label: "Public Holiday" },
];

export function OperatingHoursEditor({
  value,
  onChange,
}: {
  value: OperatingHours;
  onChange: (next: OperatingHours) => void;
}) {
  return (
    <div className="space-y-3">
      {DAY_GROUPS.map(({ key, label }) => {
        const slot = value[key];
        return (
          <div
            key={key}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 px-4 py-3"
          >
            <Checkbox
              checked={slot.open}
              onChange={(open) => onChange({ ...value, [key]: { ...slot, open } })}
              label={label}
              className="min-w-[180px]"
            />
            {slot.open ? (
              <div className="flex items-center gap-2.5">
                <Input
                  type="time"
                  value={slot.start}
                  onChange={(e) =>
                    onChange({ ...value, [key]: { ...slot, start: e.target.value } })
                  }
                  className="w-36 tabular-nums"
                />
                <span className="text-sm text-[var(--fg-subtle)]">to</span>
                <Input
                  type="time"
                  value={slot.end}
                  onChange={(e) =>
                    onChange({ ...value, [key]: { ...slot, end: e.target.value } })
                  }
                  className="w-36 tabular-nums"
                />
              </div>
            ) : (
              <span className="text-sm font-medium text-[var(--fg-subtle)]">Closed</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
