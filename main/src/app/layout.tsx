import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Sidebar } from "@/components/sidebar";
import { SidebarProvider } from "@/context/sidebar-context";
import { HamburgerMenu } from "@/components/hamburger-menu";
import { SidebarOverlay } from "@/components/sidebar-overlay";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Changelog DX",
  description: "Developer experience dashboard for the Changelog pipeline",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SidebarProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
            disableTransitionOnChange
          >
            <div className="flex min-h-screen">
              <Sidebar />
              <SidebarOverlay />
              <main className="flex-1 md:pl-64">
                <div className="flex items-center border-b border-border px-6 py-2.5 md:hidden">
                  <HamburgerMenu />
                </div>
                <div className="container mx-auto px-6 py-8">{children}</div>
              </main>
            </div>
          </ThemeProvider>
        </SidebarProvider>
      </body>
    </html>
  );
}
