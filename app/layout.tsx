import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { dmSans, dmMono } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "ContractOS",
  description: "Programmable infrastructure for direct contractor hiring",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${dmMono.variable} font-sans antialiased`}>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
