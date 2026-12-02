// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Roboto, Almendra, Roboto_Mono, JetBrains_Mono, Merriweather } from "next/font/google";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import Header from "@/components/layout/header";
import { ConvexClientProvider } from "@/components/convex-provider";
import { getToken } from "@/lib/auth-server";
const merriweatherHeading = Merriweather({ subsets: ['latin'], variable: '--font-heading' });

const fontSans = Roboto({
  subsets: ["latin"],
  variable: "--font-sans",
});

const fontSerif = Almendra({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-serif",
});

const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: "Smart Ngara",
  description: "Smart Ngara is a platform for managing your business",
};


export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const token = await getToken();
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-mono", jetbrainsMono.variable, merriweatherHeading.variable)}>
      <body
        className={`${fontSans.variable} ${fontSerif.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          enableColorScheme
        >
          <ConvexClientProvider initialToken={token}>
            <div className="flex min-h-dvh flex-col">
              <div className="w-full shrink-0">
                <Header />
              </div>
              <main className="min-h-0 flex-1 pt-(--app-header-space) pb-(--app-footer-space)">
                {children}
              </main>
            </div>
            <Toaster position="top-center" richColors closeButton />
          </ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
