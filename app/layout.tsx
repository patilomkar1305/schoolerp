import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

// paste dynamic site title/description here, sourced from CmsContent key "org.seoTitle" / "org.seoDescription"
export const metadata: Metadata = {
  title: "School ERP",
  description: "School Management & ERP System",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
