"use client";

import { AuthProvider } from "@/lib/client-auth";

export function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
