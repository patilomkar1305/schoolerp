"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export interface MarksFilterOption {
  className: string;
  section: string;
  subjects: { id: string; subjectName: string; maxMarks: number }[];
}

interface Props {
  examinations: { id: string; name: string }[];
  /** Class/division/subject choices for the currently loaded examination (already limited to what this user may enter). */
  initialOptions: MarksFilterOption[];
  examinationId: string;
  className: string;
  section: string;
  examSubjectId: string;
}

/** Cascading selects (examination → class → division → subject) plus an explicit "Load" button.
 *  Picking an examination fetches the choices this user is allowed to use, so Teaching Staff only
 *  ever see their own classes/divisions/subjects. Nothing below changes until Load is clicked. */
export function MarksEntryFilterForm({
  examinations,
  initialOptions,
  examinationId,
  className,
  section,
  examSubjectId,
}: Props) {
  const router = useRouter();
  const [options, setOptions] = useState(initialOptions);
  useEffect(() => setOptions(initialOptions), [initialOptions]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [examinationIdSel, setExaminationIdSel] = useState(examinationId);
  const [classNameSel, setClassNameSel] = useState(className);
  const [sectionSel, setSectionSel] = useState(section);
  const [examSubjectIdSel, setExamSubjectIdSel] = useState(examSubjectId);

  const classes = Array.from(new Set(options.map((o) => o.className)));
  const sections = options.filter((o) => o.className === classNameSel).map((o) => o.section);
  const subjects = options.find((o) => o.className === classNameSel && o.section === sectionSel)?.subjects ?? [];

  async function handleExaminationChange(id: string) {
    setExaminationIdSel(id);
    setClassNameSel("");
    setSectionSel("");
    setExamSubjectIdSel("");
    setOptions([]);
    if (!id) return;
    setLoadingOptions(true);
    try {
      const res = await apiFetch<{ options: MarksFilterOption[] }>(
        `/api/admin/marks?examinationId=${encodeURIComponent(id)}`
      );
      setOptions(res.options);
    } finally {
      setLoadingOptions(false);
    }
  }

  function handleLoad() {
    const sp = new URLSearchParams({
      examinationId: examinationIdSel,
      className: classNameSel,
      section: sectionSel,
      examSubjectId: examSubjectIdSel,
    });
    router.push(`/admin/marks?${sp.toString()}`);
  }

  const canLoad = Boolean(examinationIdSel && classNameSel && sectionSel && examSubjectIdSel);
  const selectClass = "h-10 rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50";

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-end gap-3">
        <select
          value={examinationIdSel}
          onChange={(e) => handleExaminationChange(e.target.value)}
          className={`${selectClass} w-56`}
        >
          <option value="">Select examination</option>
          {examinations.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>

        <select
          value={classNameSel}
          onChange={(e) => {
            setClassNameSel(e.target.value);
            setSectionSel("");
            setExamSubjectIdSel("");
          }}
          disabled={!examinationIdSel || loadingOptions}
          className={`${selectClass} w-32`}
        >
          <option value="">Select class</option>
          {classes.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={sectionSel}
          onChange={(e) => {
            setSectionSel(e.target.value);
            setExamSubjectIdSel("");
          }}
          disabled={!classNameSel}
          className={`${selectClass} w-32`}
        >
          <option value="">Select division</option>
          {sections.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={examSubjectIdSel}
          onChange={(e) => setExamSubjectIdSel(e.target.value)}
          disabled={!sectionSel}
          className={`${selectClass} w-56`}
        >
          <option value="">Select subject</option>
          {subjects.map((row) => (
            <option key={row.id} value={row.id}>
              {row.subjectName} (max {row.maxMarks})
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleLoad}
          disabled={!canLoad}
          className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          Load
        </button>
      </div>

      {examinationIdSel && !loadingOptions && options.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing to enter for this examination yet — no subjects are set up for the classes you can enter marks for.
        </p>
      )}
    </div>
  );
}