"use client";

import { useState, useEffect, useRef } from "react";
import { pdf } from "@react-pdf/renderer";
import { CertificateType } from "@/lib/enums";
import { apiFetch, getStoredAcademicYear, resolveAssetUrl } from "@/lib/api";
import { academicYearOf } from "@/lib/academic-year";
import { formatDate } from "@/lib/utils";
import { CertificateDocument, type CertificateData } from "@/components/certificates/CertificateTemplates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Search, FileDown, Printer } from "lucide-react";

interface StudentResult {
  id: string;
  firstName: string;
  lastName: string;
  admissionNo: string;
  className: string;
  section: string;
}

const CERT_TYPE_LABELS: Record<CertificateType, string> = {
  BONAFIDE: "Bonafide Certificate",
  TRANSFER: "Transfer / Leaving Certificate",
  CHARACTER: "Character / Conduct Certificate",
};

export function CertificateGeneratorForm() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StudentResult[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<StudentResult | null>(null);
  const [certType, setCertType] = useState<CertificateType>(CertificateType.BONAFIDE);

  // TC / Character specific fields
  const [dateOfLeaving, setDateOfLeaving] = useState("");
  const [reasonForLeaving, setReasonForLeaving] = useState("");
  const [conductRemark, setConductRemark] = useState("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [finalPdfUrl, setFinalPdfUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length < 2) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const year = getStoredAcademicYear(academicYearOf());
        const res = await apiFetch<{ items: StudentResult[] }>(
          `/api/admin/students/search?q=${encodeURIComponent(query)}&year=${encodeURIComponent(year)}`
        );
        setResults(res.items);
      } catch {
        setResults([]);
      }
    }, 300);
  }, [query]);

  async function buildPdfBlob(certificateNo: string): Promise<{ blob: Blob; data: CertificateData }> {
    if (!selectedStudent) throw new Error("Select a student first.");
    const year = getStoredAcademicYear(academicYearOf());
    const ctx = await apiFetch<{
      student: {
        firstName: string;
        lastName: string;
        admissionNo: string;
        rollNo: string | null;
        className: string;
        section: string;
        guardianName: string;
        dateOfBirth: string;
      };
      schoolName: string;
      schoolAddress: string;
      templateUrl: string | null;
    }>(`/api/admin/certificates/context/${selectedStudent.id}?type=${certType}&year=${encodeURIComponent(year)}`);

    let templateDataUrl: string | null = null;
    const resolvedTemplate = resolveAssetUrl(ctx.templateUrl);
    if (resolvedTemplate) {
      const imgRes = await fetch(resolvedTemplate);
      if (imgRes.ok) {
        const imgBlob = await imgRes.blob();
        templateDataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Failed to read template image"));
          reader.readAsDataURL(imgBlob);
        });
      }
    }

    const data: CertificateData = {
      certificateNo,
      studentName: `${ctx.student.firstName} ${ctx.student.lastName}`,
      admissionNo: ctx.student.admissionNo,
      rollNo: ctx.student.rollNo,
      className: ctx.student.className,
      section: ctx.student.section,
      guardianName: ctx.student.guardianName,
      dateOfBirth: formatDate(ctx.student.dateOfBirth),
      issuedDate: formatDate(new Date()),
      schoolName: ctx.schoolName,
      schoolAddress: ctx.schoolAddress,
      dateOfLeaving: dateOfLeaving ? formatDate(new Date(dateOfLeaving)) : undefined,
      reasonForLeaving: reasonForLeaving || undefined,
      conductRemark: conductRemark || undefined,
    };

    const blob = await pdf(
      <CertificateDocument type={certType} data={data} template={templateDataUrl} />
    ).toBlob();
    return { blob, data };
  }

  async function handlePreview() {
    if (!selectedStudent) return;
    setLoadingPreview(true);
    setError(null);
    try {
      const { blob } = await buildPdfBlob("PREVIEW");
      setPreviewUrl(URL.createObjectURL(blob));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Preview failed.");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleGenerate() {
    if (!selectedStudent) return;
    setGenerating(true);
    setError(null);
    try {
      const uniqueSuffix = Math.random().toString(36).slice(2, 7).toUpperCase();
      const certificateNo = `CERT-${certType}-${Date.now()}-${uniqueSuffix}`;
      const { blob, data } = await buildPdfBlob(certificateNo);

      const formData = new FormData();
      formData.append("studentId", selectedStudent.id);
      formData.append("type", certType);
      formData.append("certificateNo", certificateNo);
      formData.append("dataSnapshot", JSON.stringify(data));
      formData.append("file", new File([blob], `${certificateNo}.pdf`, { type: "application/pdf" }));

      const result = await apiFetch<{ pdfUrl: string }>("/api/admin/certificates/issue", {
        method: "POST",
        body: formData,
      });
      setFinalPdfUrl(resolveAssetUrl(result.pdfUrl));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate certificate.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* -------------------------------------------------------------- */}
      {/* LEFT: Form                                                     */}
      {/* -------------------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle>Certificate Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <Label htmlFor="student-search">Search Student</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="student-search"
                placeholder="Name or admission number"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSelectedStudent(null);
                }}
                className="pl-9"
              />
            </div>
            {results.length > 0 && !selectedStudent && (
              <div className="mt-1 max-h-48 overflow-y-auto rounded-md border border-border bg-background shadow-sm">
                {results.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedStudent(s);
                      setQuery(`${s.firstName} ${s.lastName}`);
                      setResults([]);
                    }}
                    className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-secondary"
                  >
                    <span className="font-medium">
                      {s.firstName} {s.lastName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Adm# {s.admissionNo} · Class {s.className}-{s.section}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="cert-type">Certificate Type</Label>
            <select
              id="cert-type"
              value={certType}
              onChange={(e) => setCertType(e.target.value as CertificateType)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {Object.values(CertificateType).map((t) => (
                <option key={t} value={t}>
                  {CERT_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {certType === CertificateType.TRANSFER && (
            <>
              <div>
                <Label htmlFor="date-leaving">Date of Leaving</Label>
                <Input id="date-leaving" type="date" value={dateOfLeaving} onChange={(e) => setDateOfLeaving(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="reason-leaving">Reason for Leaving</Label>
                <Textarea id="reason-leaving" rows={2} value={reasonForLeaving} onChange={(e) => setReasonForLeaving(e.target.value)} />
              </div>
            </>
          )}

          {certType === CertificateType.CHARACTER && (
            <div>
              <Label htmlFor="conduct-remark">Conduct Remark</Label>
              <Input
                id="conduct-remark"
                placeholder="e.g. exemplary, satisfactory"
                value={conductRemark}
                onChange={(e) => setConductRemark(e.target.value)}
              />
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex gap-3 pt-2">
            <Button variant="outline" disabled={!selectedStudent || loadingPreview} onClick={handlePreview}>
              {loadingPreview ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Preview PDF
            </Button>
            <Button disabled={!selectedStudent || generating} onClick={handleGenerate}>
              {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
              Generate & Save
            </Button>
          </div>

          {finalPdfUrl && (
            <div className="rounded-md border border-accent/40 bg-accent/10 p-3 text-sm">
              <p className="font-medium text-primary">Certificate generated successfully.</p>
              <div className="mt-2 flex gap-3">
                <a href={finalPdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent underline underline-offset-2">
                  <FileDown className="h-3.5 w-3.5" /> Download
                </a>
                <a href={finalPdfUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-accent underline underline-offset-2">
                  <Printer className="h-3.5 w-3.5" /> Print
                </a>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* -------------------------------------------------------------- */}
      {/* RIGHT: PDF Preview                                             */}
      {/* -------------------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle>PDF Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="img-frame aspect-[210/297] w-full">
            {previewUrl ? (
              <iframe src={previewUrl} className="h-full w-full border-0" title="Certificate preview" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                Select a student and click "Preview PDF" to see the certificate here.
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
