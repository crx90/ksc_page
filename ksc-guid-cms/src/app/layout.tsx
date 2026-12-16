import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Karazhan Schach Club | EU-Blackmoore',
  description: 'Cutting Edge Mythic Raidgilde auf EU-Blackmoore – Roster, Progress & Bewerbung.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de" className="dark">
      <body className="min-h-screen bg-[#070b14] text-slate-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        {children}
      </body>
    </html>
  );
}
