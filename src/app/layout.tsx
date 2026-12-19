import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/context/ToastContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import { Navbar } from '@/components/layout/Navbar';
import { DemoBanner } from '@/components/layout/DemoBanner';
import { Footer } from '@/components/layout/Footer';

const inter = Inter({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-inter',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: 'CoreLoop Project Hub — Kolaboracyjny Gamedev w Krótkich Cyklach',
  description:
    'Centralny hub organizacyjny i portal społecznościowy inicjatywy CoreLoop Project. Otwarty gamedev, krótkie cykle, atomowe zadania 2–4h i dowolny silnik.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className={`${inter.variable} ${jetbrainsMono.variable} dark`}>
      <body className="flex min-h-screen flex-col bg-[var(--cl-bg-base)] text-slate-200 antialiased">
        <ToastProvider>
          <ThemeProvider>
            <AuthProvider>
              <DataProvider>
                <Navbar />
                <DemoBanner />
                <main className="flex-1">{children}</main>
                <Footer />
              </DataProvider>
            </AuthProvider>
          </ThemeProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
