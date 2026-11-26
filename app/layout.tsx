import type { Metadata } from 'next';
import { Geist_Mono, Inter, Noto_Sans_Thai } from 'next/font/google';
import { Toaster } from 'sonner';
import AmbientBackground from '@/components/layout/AmbientBackground';
import AppShell from '@/components/layout/AppShell';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
const mono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const thai = Noto_Sans_Thai({ variable: '--font-thai', subsets: ['thai', 'latin'] });

export const metadata: Metadata = {
  title: { default: 'TradeSystem', template: '%s · TradeSystem' },
  description: 'คู่มือทบทวนการเทรดทองคำ/Forex สำหรับมือใหม่',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`dark ${inter.variable} ${mono.variable} ${thai.variable} h-full antialiased`}>
      <body className="min-h-full">
        <AmbientBackground />
        <TooltipProvider>
          <AppShell>{children}</AppShell>
        </TooltipProvider>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{ classNames: { toast: '!rounded-xl !border !border-white/15 !bg-zinc-900/80 !backdrop-blur-xl !text-sm' } }}
        />
      </body>
    </html>
  );
}
