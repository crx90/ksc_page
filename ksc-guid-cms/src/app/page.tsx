'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function HomePage() {
  const [cms, setCms] = useState<Record<string, string>>({});
  const [roster, setRoster] = useState<any[]>([]);
  const [form, setForm] = useState({ applicant_name: '', battletag: '', wow_class: 'Krieger', spec_role: 'Melee DPS', experience: '' });
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase.from('guild_cms').select('*').then(({ data }) => {
      if (data) setCms(Object.fromEntries(data.map((row) => [row.key, row.value])));
    });
    supabase.from('characters').select('*, profiles(username)').order('is_main', { ascending: false }).then(({ data }) => {
      if (data) setRoster(data);
    });
  }, []);

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('applications').insert([form]);
    setSent(true);
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 font-sans">
      {/* Header */}
      <header className="border-b border-cyan-500/20 bg-[#0b1120]/90 backdrop-blur sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold tracking-wider text-cyan-400">KARAZHAN SCHACH CLUB</h1>
            <p className="text-xs text-slate-400">EU-BLACKMOORE • CUTTING EDGE RAIDGILDE</p>
          </div>
          <Link href="/dashboard" className="px-4 py-2 rounded bg-cyan-500/10 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500/20 text-sm font-medium">
            Mitglieder Login / CMS
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-16">
        {/* Hero & Über Uns */}
        <section className="p-8 rounded-xl bg-gradient-to-br from-[#0f172a] to-[#090e1a] border border-cyan-500/30 shadow-[0_0_30px_rgba(6,182,212,0.1)]">
          <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">01 // Overview</span>
          <h2 className="text-3xl font-extrabold mt-2 mb-4">11x Cutting Edge in Folge</h2>
          <p className="text-slate-300 leading-relaxed max-w-3xl">
            {cms.about_text || 'Gegründet zu Beginn von BFA. Unser Ziel in Midnight: Cutting Edge in jedem Raid!'}
          </p>
          <div className="mt-6 pt-6 border-t border-slate-800 text-sm text-cyan-300 font-medium">
            Raidzeiten: {cms.raid_times || 'Mi 20:00–23:00 | So 19:00–23:00 | Do 20:00 (HC)'}
          </div>
        </section>

        {/* Kader (Retail & Forever) */}
        <section>
          <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">02 // Roster</span>
          <h2 className="text-2xl font-bold mt-1 mb-6">Aktive Charaktere (Retail & Forever)</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roster.map((char) => (
              <div key={char.id} className="p-4 rounded-lg bg-[#0d1424] border border-slate-800 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{char.name}</span>
                    {char.is_main && <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300">MAIN</span>}
                  </div>
                  <p className="text-xs text-slate-400">{char.wow_class} • {char.spec_role} ({char.realm})</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded font-mono ${char.version === 'Retail' ? 'bg-blue-500/20 text-blue-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  {char.version}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Bewerbungsformular */}
        <section className="p-8 rounded-xl bg-[#0d1424] border border-cyan-500/20">
          <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">03 // Recruitment</span>
          <h2 className="text-2xl font-bold mt-1 mb-4">Zieh deinen nächsten Zug – Bewirb dich!</h2>
          {sent ? (
            <div className="p-4 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
              Deine Bewerbung ist im Offiziers-Postfach eingegangen! Wir melden uns per BattleTag bei dir.
            </div>
          ) : (
            <form onSubmit={submitApplication} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input required placeholder="Charaktername" className="p-3 rounded bg-slate-900 border border-slate-700"
                onChange={(e) => setForm({ ...form, applicant_name: e.target.value })} />
              <input required placeholder="BattleTag (z.B. Name#1234)" className="p-3 rounded bg-slate-900 border border-slate-700"
                onChange={(e) => setForm({ ...form, battletag: e.target.value })} />
              <input required placeholder="Klasse (z.B. Magier, Todesritter)" className="p-3 rounded bg-slate-900 border border-slate-700"
                onChange={(e) => setForm({ ...form, wow_class: e.target.value })} />
              <select className="p-3 rounded bg-slate-900 border border-slate-700"
                onChange={(e) => setForm({ ...form, spec_role: e.target.value })}>
                <option>Tank</option>
                <option>Healer</option>
                <option>Melee DPS</option>
                <option>Ranged DPS</option>
              </select>
              <textarea placeholder="Kurze Info zu deiner Raid-Erfahrung / Logs" className="p-3 rounded bg-slate-900 border border-slate-700 md:col-span-2"
                onChange={(e) => setForm({ ...form, experience: e.target.value })} />
              <button type="submit" className="md:col-span-2 py-3 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold">
                Bewerbung absenden
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
