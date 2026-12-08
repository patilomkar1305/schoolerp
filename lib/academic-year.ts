export const ACADEMIC_YEAR_COOKIE = "academicYear";

const yearLabel = (startYear: number) => `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;

/** Academic year a date falls in. The year starts in June, so Oct 2026 → "2026-27" and Mar 2027 → "2026-27". */
export function academicYearOf(date: Date = new Date()): string {
  return yearLabel(date.getMonth() >= 5 ? date.getFullYear() : date.getFullYear() - 1);
}

/** Years offered in the sidebar switcher: two back, the current one, and next year. */
export function academicYearOptions(): string[] {
  const current = Number(academicYearOf().slice(0, 4));
  return [current - 2, current - 1, current, current + 1].map(yearLabel);
}

export const isAcademicYear = (value: string | undefined): value is string => !!value && /^\d{4}-\d{2}$/.test(value);