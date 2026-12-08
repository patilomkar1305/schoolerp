  "use client";

  import { useRouter } from "next/navigation";

  /** Selects navigate immediately on change — picking a class used to leave
   *  the division dropdown looking frozen/empty until a separate "Load"
   *  submit happened. Picking a new class also drops any previously
   *  selected division, since it may not exist for the new class. */
  export function TimetableFilterForm({
    classes,
    sections,
    className,
    section,
  }: {
    classes: string[];
    sections: string[];
    className: string;
    section: string;
  }) {
    const router = useRouter();

    function navigate(params: { className?: string; section?: string }) {
      const sp = new URLSearchParams();
      if (params.className) sp.set("className", params.className);
      if (params.section) sp.set("section", params.section);
      router.push(`/admin/timetable?${sp.toString()}`);
    }

    return (
      <div className="mt-6 flex gap-3">
        <select
          value={className}
          onChange={(e) => navigate({ className: e.target.value })}
          className="h-10 w-40 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Select class</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={section}
          disabled={!className}
          onChange={(e) => navigate({ className, section: e.target.value })}
          className="h-10 w-40 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
        >
          <option value="">Select division</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    );
  }