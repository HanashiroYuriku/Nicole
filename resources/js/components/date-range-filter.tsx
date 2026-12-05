import { useId, useState } from "react";
import { CalendarRangeIcon, XIcon } from "lucide-react";

import type { DateRange } from "@/components/data-table/use-table-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { cn, formatDate, toIsoDate } from "@/lib/utils";

export interface DateRangePreset {
  label: string;
  range: () => Required<DateRange>;
}

/** Adds days to a `YYYY-MM-DD` date (calendar arithmetic, no time zone drift). */
function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function startOfMonth(isoDate: string, monthOffset = 0): string {
  const [year, month] = isoDate.split("-").map(Number) as [number, number];
  const date = new Date(Date.UTC(year, month - 1 + monthOffset, 1, 12));
  return date.toISOString().slice(0, 10);
}

export const DEFAULT_DATE_PRESETS: readonly DateRangePreset[] = [
  {
    label: "Hari ini",
    range: () => {
      const today = toIsoDate();
      return { from: today, to: today };
    },
  },
  {
    label: "7 hari terakhir",
    range: () => {
      const today = toIsoDate();
      return { from: addDays(today, -6), to: today };
    },
  },
  {
    label: "30 hari terakhir",
    range: () => {
      const today = toIsoDate();
      return { from: addDays(today, -29), to: today };
    },
  },
  {
    label: "Bulan ini",
    range: () => {
      const today = toIsoDate();
      return { from: startOfMonth(today), to: today };
    },
  },
  {
    label: "Bulan lalu",
    range: () => {
      const today = toIsoDate();
      const thisMonth = startOfMonth(today);
      return { from: startOfMonth(today, -1), to: addDays(thisMonth, -1) };
    },
  },
];

function describe({ from, to }: DateRange): string | null {
  const format = (value: string) => formatDate(`${value}T12:00:00Z`, { dateStyle: "medium" });
  if (from && to) return from === to ? format(from) : `${format(from)} – ${format(to)}`;
  if (from) return `Sejak ${format(from)}`;
  if (to) return `Sampai ${format(to)}`;
  return null;
}

interface DateRangeFilterProps {
  value: DateRange;
  /** Called with the applied range; `{}` when cleared. */
  onChange: (range: DateRange) => void;
  /** Button text when no range is set. */
  label?: string;
  presets?: readonly DateRangePreset[];
  className?: string;
}

/**
 * Date range filter for lists and reports: presets plus two native date inputs (no date
 * picker library). The range is applied with one request when the user presses "Terapkan"
 * or picks a preset, never on every keystroke. Dates are `YYYY-MM-DD`, inclusive.
 *
 *   <DateRangeFilter value={state.dateRange} onChange={state.setDateRange} />
 */
export function DateRangeFilter({
  value,
  onChange,
  label = "Tanggal",
  presets = DEFAULT_DATE_PRESETS,
  className,
}: DateRangeFilterProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const summary = describe(value);
  const active = Boolean(value.from || value.to);

  function apply(range: DateRange) {
    // A reversed range is almost always a typo: swap instead of returning nothing.
    const next =
      range.from && range.to && range.from > range.to ? { from: range.to, to: range.from } : range;
    onChange({ from: next.from || undefined, to: next.to || undefined });
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(value);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(!active && "border-dashed", className)}
        >
          <CalendarRangeIcon aria-hidden />
          {summary ?? label}
          {active ? <span className="sr-only"> (filter tanggal aktif)</span> : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="ghost"
                size="sm"
                className="justify-start"
                onClick={() => apply(preset.range())}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <Separator />
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              apply(draft);
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}-from`}>Dari</Label>
                <Input
                  id={`${id}-from`}
                  type="date"
                  value={draft.from ?? ""}
                  max={draft.to || undefined}
                  onChange={(event) => setDraft((range) => ({ ...range, from: event.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`${id}-to`}>Sampai</Label>
                <Input
                  id={`${id}-to`}
                  type="date"
                  value={draft.to ?? ""}
                  min={draft.from || undefined}
                  onChange={(event) => setDraft((range) => ({ ...range, to: event.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!active && !draft.from && !draft.to}
                onClick={() => apply({})}
              >
                <XIcon aria-hidden />
                Hapus
              </Button>
              <Button type="submit" size="sm">
                Terapkan
              </Button>
            </div>
          </form>
        </div>
      </PopoverContent>
    </Popover>
  );
}
