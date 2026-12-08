"use client";

import { useState, useTransition } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Division {
  id: string;
  className: string;
  section: string;
}

interface Props {
  divisions: Division[];
  onRefresh?: () => void;
}

export function ClassesManager({ divisions, onRefresh }: Props) {
  const [className, setClassName] = useState("");
  const [section, setSection] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleAdd() {
    setError("");
    startTransition(async () => {
      try {
        await apiFetch("/api/admin/classes", {
          method: "POST",
          body: JSON.stringify({ className: className.trim(), section: section.trim() }),
        });
        setClassName("");
        setSection("");
        onRefresh?.();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to add class.");
      }
    });
  }

  function handleRemove(id: string) {
    setError("");
    startTransition(async () => {
      try {
        await apiFetch(`/api/admin/classes/${id}`, { method: "DELETE" });
        onRefresh?.();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to remove class.");
      }
    });
  }

  const grouped = new Map<string, Division[]>();
  for (const d of divisions) {
    if (!grouped.has(d.className)) grouped.set(d.className, []);
    grouped.get(d.className)!.push(d);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Class</label>
          <Input
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g. 10"
            className="w-28"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Division</label>
          <Input
            value={section}
            onChange={(e) => setSection(e.target.value)}
            placeholder="e.g. B"
            className="w-28"
          />
        </div>
        <Button onClick={handleAdd} disabled={isPending || !className.trim() || !section.trim()}>
          Add Class
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {grouped.size === 0 ? (
        <p className="text-sm text-muted-foreground">
          No classes yet — add one above (e.g. Class 10, Division B). Students, class teachers, timetables and
          exams can only be attached to a class once it exists here.
        </p>
      ) : (
        <div className="space-y-4">
          {[...grouped.entries()].map(([cls, rows]) => (
            <div key={cls} className="rounded-lg border border-border p-4">
              <h3 className="font-semibold text-primary">Class {cls}</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {rows.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground"
                  >
                    Division {d.section}
                    <button
                      onClick={() => handleRemove(d.id)}
                      disabled={isPending}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${cls} ${d.section}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}