// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/Providers";

// CFG-03 fix: `next/font/google` required network access at build time
// (air-gapped/CI builds failed). We now use a self-contained system font
// stack defined in globals.css — no external font fetches, CSP-friendly.

export const metadata: Metadata = {
  applicationName: "Numera Calculator",
  title: "Numera Calculator — Standard, Scientific & Advanced",
  description:
    "Numera: a professional multi-mode calculator platform with exact Decimal.js arithmetic, scientific, programmer, statistics and unit-conversion modes, 10 themes, persistent history and crash recovery.",
  keywords: ["numera", "calculator", "scientific", "programmer", "statistics", "unit conversion", "Next.js", "TypeScript", "Prisma"],
  authors: [{ name: "Numera" }],
  icons: {
    icon: [
      { url: "/numera-icon-16.png", sizes: "16x16", type: "image/png" },
      { url: "/numera-icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/numera-icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/numera-icon-256.png", sizes: "256x256", type: "image/png" },
    ],
    apple: [{ url: "/numera-icon-256.png", sizes: "256x256", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* INT-03 fix: re-apply the cached theme CSS variables before
            hydration so there is no flash of the default theme on reload.
            The vars are written by useThemes (calc.theme.vars in localStorage). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var v=localStorage.getItem("calc.theme.vars");if(v){var o=JSON.parse(v),r=document.documentElement;for(var k in o){r.style.setProperty(k,o[k]);}}var t=localStorage.getItem("calc.theme");if(t){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased bg-background text-foreground">
        {/* UI-07 fix: dead Radix <Toaster /> removed — sonner's <ToastHost /> inside
            Providers is the single, actually-used notification system. */}
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
