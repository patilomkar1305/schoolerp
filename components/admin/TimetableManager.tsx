"use client";

import { useState, useEffect } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { formatTime12 } from "@/lib/utils";
import { Loader2, Plus, Trash2, Minus } from "lucide-react";

// Monday first, like a real school timetable. Sunday removed — not a school day.
const DAY_COLUMNS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

const HOURS_12 = Array.from({ length: 12 }, (_, i) => i + 1); // 1..12
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5); // 0,5,...,55

/** "HH:MM" (24h) -> { hour12, minute, period } for the AM/PM picker. */
function to12Hour(time24: string) {
  const [h, m] = time24.split(":").map(Number);
  const period: "AM" | "PM" = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { hour12, minute: m, period };
}

/** { hour12, minute, period } -> "HH:MM" (24h) for storage. */
function to24Hour(hour12: number, minute: number, period: "AM" | "PM") {
  let h = hour12 % 12;
  if (period === "PM") h += 12;
  return `${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

interface TimetableSlot {
  id: string;
  dayOfWeek: number;
  periodNumber: number;
  subjectName: string;
  startTime: string;
  endTime: string;
}

export function TimetableManager({
  className,
  section,
  initialSlots,
}: {
  className: string;
  section: string;
  initialSlots: TimetableSlot[];
}) {
  const [slots, setSlots] = useState(initialSlots);
  useEffect(() => setSlots(initialSlots), [initialSlots]);
  const [periodCount, setPeriodCount] = useState(() =>
    Math.max(8, ...initialSlots.map((s) => s.periodNumber))
  );
  const [addingCell, setAddingCell] = useState<{ dayOfWeek: number; periodNumber: number } | null>(null);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);

  const periodRows = Array.from({ length: periodCount }, (_, i) => i + 1);

  function slotFor(dayOfWeek: number, periodNumber: number) {
    return slots.find((s) => s.dayOfWeek === dayOfWeek && s.periodNumber === periodNumber);
  }

  async function handleDelete(id: string) {
    setSlots((prev) => prev.filter((s) => s.id !== id));
    await apiFetch(`/api/admin/timetable/${id}`, { method: "DELETE" });
  }

  function handleAdded(slot: TimetableSlot) {
    setSlots((prev) => [...prev, slot]);
    setAddingCell(null);
  }

  function handleUpdated(slot: TimetableSlot) {
    setSlots((prev) => prev.map((s) => (s.id === slot.id ? slot : s)));
    setEditingSlot(null);
  }

  function removeLastRow() {
    const last = periodCount;
    if (slots.some((s) => s.periodNumber === last)) {
      if (!confirm(`Period ${last} has periods filled in. Remove it and its periods anyway?`)) return;
    }
    setPeriodCount((n) => Math.max(1, n - 1));
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Periods per day:</span>
        <Button type="button" size="sm" variant="outline" onClick={removeLastRow} disabled={periodCount <= 1}>
          <Minus className="h-3.5 w-3.5" />
        </Button>
        <span className="w-6 text-center text-sm font-medium">{periodCount}</span>
        <Button type="button" size="sm" variant="outline" onClick={() => setPeriodCount((n) => n + 1)}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50 text-xs uppercase text-muted-foreground">
              <th className="w-16 border-r border-border px-3 py-3 text-left">Period</th>
              {DAY_COLUMNS.map((d) => (
                <th key={d.value} className="border-r border-border px-3 py-3 text-left last:border-r-0">
                  {d.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {periodRows.map((period) => (
              <tr key={period} className="border-b border-border last:border-0">
                <td className="border-r border-border px-3 py-3 font-medium text-muted-foreground">{period}</td>
                {DAY_COLUMNS.map((d) => {
                  const slot = slotFor(d.value, period);
                  return (
                    <td key={d.value} className="group relative border-r border-border px-3 py-3 last:border-r-0">
                      {slot ? (
                        <div className="flex items-start justify-between gap-1">
                          <button className="text-left" onClick={() => setEditingSlot(slot)} title="Edit">
                            <p className="font-medium text-primary">{slot.subjectName}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatTime12(slot.startTime)}–{formatTime12(slot.endTime)}
                            </p>
                          </button>
                          <button
                            onClick={() => handleDelete(slot.id)}
                            title="Delete"
                            className="opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAddingCell({ dayOfWeek: d.value, periodNumber: period })}
                          className="flex h-8 w-full items-center justify-center rounded text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100"
                          title="Add period"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {addingCell && (
        <Modal
          open
          onClose={() => setAddingCell(null)}
          title={`Add Period ${addingCell.periodNumber} — ${DAY_COLUMNS.find((d) => d.value === addingCell.dayOfWeek)?.label}`}
        >
          <SlotForm
            className={className}
            section={section}
            dayOfWeek={addingCell.dayOfWeek}
            periodNumber={addingCell.periodNumber}
            onSaved={handleAdded}
          />
        </Modal>
      )}

      {editingSlot && (
        <Modal
          open
          onClose={() => setEditingSlot(null)}
          title={`Edit Period ${editingSlot.periodNumber} — ${DAY_COLUMNS.find((d) => d.value === editingSlot.dayOfWeek)?.label}`}
        >
          <SlotForm
            className={className}
            section={section}
            dayOfWeek={editingSlot.dayOfWeek}
            periodNumber={editingSlot.periodNumber}
            existing={editingSlot}
            onSaved={handleUpdated}
          />
        </Modal>
      )}
    </div>
  );
}

function SlotForm({
  className,
  section,
  dayOfWeek,
  periodNumber,
  existing,
  onSaved,
}: {
  className: string;
  section: string;
  dayOfWeek: number;
  periodNumber: number;
  existing?: TimetableSlot;
  onSaved: (slot: TimetableSlot) => void;
}) {
  const startDefault = existing ? to12Hour(existing.startTime) : { hour12: 9, minute: 0, period: "AM" as const };
  const endDefault = existing ? to12Hour(existing.endTime) : { hour12: 9, minute: 45, period: "AM" as const };

  const [subjectName, setSubjectName] = useState(existing?.subjectName ?? "");
  const [startHour, setStartHour] = useState(startDefault.hour12);
  const [startMinute, setStartMinute] = useState(startDefault.minute);
  const [startPeriod, setStartPeriod] = useState<"AM" | "PM">(startDefault.period);
  const [endHour, setEndHour] = useState(endDefault.hour12);
  const [endMinute, setEndMinute] = useState(endDefault.minute);
  const [endPeriod, setEndPeriod] = useState<"AM" | "PM">(endDefault.period);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const academicYear = getStoredAcademicYear(academicYearOf());
      const input = {
        className,
        section,
        academicYear,
        dayOfWeek,
        periodNumber,
        subjectName,
        startTime: to24Hour(startHour, startMinute, startPeriod),
        endTime: to24Hour(endHour, endMinute, endPeriod),
      };
      if (existing) {
        await apiFetch(`/api/admin/timetable/${existing.id}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        onSaved({ id: existing.id, ...input });
      } else {
        const res = await apiFetch<{ id: string }>("/api/admin/timetable", {
          method: "POST",
          body: JSON.stringify(input),
        });
        onSaved({ id: res.id, ...input });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save period.");
    } finally {
      setSaving(false);
    }
  }

  function TimePicker({
    hour,
    setHour,
    minute,
    setMinute,
    period,
    setPeriod,
    label,
  }: {
    hour: number;
    setHour: (h: number) => void;
    minute: number;
    setMinute: (m: number) => void;
    period: "AM" | "PM";
    setPeriod: (p: "AM" | "PM") => void;
    label: string;
  }) {
    return (
      <div className="flex-1">
        <Label>{label}</Label>
        <div className="flex gap-1">
          <select value={hour} onChange={(e) => setHour(Number(e.target.value))} className="h-10 flex-1 rounded-md border border-input bg-background px-1 text-sm">
            {HOURS_12.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
          <select value={minute} onChange={(e) => setMinute(Number(e.target.value))} className="h-10 flex-1 rounded-md border border-input bg-background px-1 text-sm">
            {MINUTES.map((m) => (
              <option key={m} value={m}>
                {String(m).padStart(2, "0")}
              </option>
            ))}
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value as "AM" | "PM")} className="h-10 flex-1 rounded-md border border-input bg-background px-1 text-sm">
            <option value="AM">AM</option>
            <option value="PM">PM</option>
          </select>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <Label htmlFor="tt-subject">Subject</Label>
        <Input id="tt-subject" required value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
      </div>
      <div className="flex gap-3">
        <TimePicker hour={startHour} setHour={setStartHour} minute={startMinute} setMinute={setStartMinute} period={startPeriod} setPeriod={setStartPeriod} label="Start" />
        <TimePicker hour={endHour} setHour={setEndHour} minute={endMinute} setMinute={setEndMinute} period={endPeriod} setPeriod={setEndPeriod} label="End" />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={saving}>
        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {existing ? "Save Changes" : "Add Period"}
      </Button>
    </form>
  );
}