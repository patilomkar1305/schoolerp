"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, Loader2 } from "lucide-react";

const schema = z.object({
  studentName: z.string().min(2, "Enter the student's full name"),
  parentName: z.string().min(2, "Enter parent/guardian name"),
  phone: z.string().min(10, "Enter a valid phone number"),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  appliedClass: z.string().min(1, "Select the class applying for"),
  message: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const FALLBACK_CLASSES = Array.from({ length: 10 }, (_, i) => String(i + 1));

export function AdmissionEnquiryForm() {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [classOptions, setClassOptions] = useState<string[]>(FALLBACK_CLASSES);

  useEffect(() => {
    apiFetch<{ items: { className: string }[] }>("/api/public/classes")
      .then((res) => {
        const names = Array.from(new Set(res.items.map((c) => c.className)));
        if (names.length > 0) setClassOptions(names);
      })
      .catch(() => {});
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    setServerError(null);
    try {
      await apiFetch("/api/public/admissions", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setSubmitted(true);
      reset();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  if (submitted) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <CardContent className="flex flex-col items-center gap-3 p-10">
          <CheckCircle2 className="h-12 w-12 text-accent" />
          <h3 className="text-lg font-semibold text-primary">Enquiry Submitted</h3>
          <p className="text-sm text-muted-foreground">
            Thank you for your interest. Our admissions team will contact you shortly.
          </p>
          <Button variant="outline" onClick={() => setSubmitted(false)}>
            Submit Another Enquiry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader>
        <CardTitle>Admission Enquiry</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="studentName">Student Name</Label>
            <Input id="studentName" {...register("studentName")} />
            {errors.studentName && <p className="mt-1 text-xs text-destructive">{errors.studentName.message}</p>}
          </div>

          <div>
            <Label htmlFor="parentName">Parent / Guardian Name</Label>
            <Input id="parentName" {...register("parentName")} />
            {errors.parentName && <p className="mt-1 text-xs text-destructive">{errors.parentName.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" type="tel" {...register("phone")} />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div>
              <Label htmlFor="email">Email (optional)</Label>
              <Input id="email" type="email" {...register("email")} />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="appliedClass">Class Applying For</Label>
            <select
              id="appliedClass"
              {...register("appliedClass")}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select a class</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.appliedClass && <p className="mt-1 text-xs text-destructive">{errors.appliedClass.message}</p>}
          </div>

          <div>
            <Label htmlFor="message">Message (optional)</Label>
            <Textarea id="message" {...register("message")} rows={3} />
          </div>

          {serverError && <p className="text-sm text-destructive">{serverError}</p>}

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Submit Enquiry
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}