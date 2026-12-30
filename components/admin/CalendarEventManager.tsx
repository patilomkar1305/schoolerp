"use client";

import { useState, useEffect } from "react";
import { apiFetch, getStoredAcademicYear } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils";
import { Loader2, Plus, Trash2 } from "lucide-react";

interface CalendarEventRow {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  isHoliday: boolean;
}

export function CalendarEventManager({ initialEvents }: { initialEvents: CalendarEventRow[] }) {
  const [events, setEvents] = useState(initialEvents);
  useEffect(() => setEvents(initialEvents), [initialEvents]);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isHoliday, setIsHoliday] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const sDate = new Date(startDate).toISOString();
      const eDate = new Date(endDate || startDate).toISOString();
      const academicYear = getStoredAcademicYear(academicYearOf());
      const event = await apiFetch<{ id: string }>("/api/admin/calendar", {
        method: "POST",
        body: JSON.stringify({
          academicYear,
          title,
          startDate: sDate,
          endDate: eDate,
          isHoliday,
        }),
      });
      setEvents((prev) =>
        [...prev, { id: event.id, title, startDate: sDate, endDate: eDate, isHoliday }].sort(
          (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        )
      );
      setTitle("");
      setStartDate("");
      setEndDate("");
      setIsHoliday(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await apiFetch(`/api/admin/calendar/${id}`, { method: "DELETE" });
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="grid gap-3 rounded-lg border border-dashed border-border p-4 sm:grid-cols-5">
        <div className="sm:col-span-2">
          <Label htmlFor="event-title">Title</Label>
          <Input id="event-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Winter Break" />
        </div>
        <div>
          <Label htmlFor="event-start">Start Date</Label>
          <Input id="event-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="event-end">End Date</Label>
          <Input id="event-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="flex items-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isHoliday} onChange={(e) => setIsHoliday(e.target.checked)} />
            Holiday
          </label>
        </div>
        {error && <p className="text-sm text-destructive sm:col-span-5">{error}</p>}
        <div className="sm:col-span-5">
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-2 h-3.5 w-3.5" />}
            Add Event
          </Button>
        </div>
      </form>

      <div className="space-y-2">
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">No calendar events added yet.</p>
        ) : (
          events.map((event) => (
            <div key={event.id} className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p className="text-sm font-medium text-primary">
                  {event.title} {event.isHoliday && <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs">Holiday</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(event.startDate)} – {formatDate(event.endDate)}
                </p>
              </div>
              <button onClick={() => handleDelete(event.id)} title="Delete">
                <Trash2 className="h-4 w-4 text-destructive" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
