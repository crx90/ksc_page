'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import {
  Trophy,
  Calendar,
  Swords,
  Shield,
  ExternalLink,
  Send,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

const CLASS_COLORS: Record<string, string> = {
  Todesritter: 'text-[#C41E3A] border-[#C41E3A]/40 bg-[#C41E3A]/10',
  Dämonenjäger: 'text-[#A330C9] border-[#A330C9]/40 bg-[#A330C9]/10',
  Druide: 'text-[#FF7C0A] border-[#FF7C0A]/40 bg-[#FF7C0A]/10',
  Rufer: 'text-[#33937F] border-[#33937F]/40 bg-[#33937F]/10',
  Jäger: 'text-[#AAD372] border-[#AAD372]/40 bg-[#AAD372]/10',
  Magier: 'text-[#3FC7EB] border-[#3FC7EB]/40 bg-[#3FC7EB]/10',
  Mönch: 'text-[#00FF98] border-[#00FF98]/40 bg-[#00FF98]/10',
  Paladin: 'text-[#F48CBA] border-[#F48CBA]/40 bg-[#F48CBA]/10',
  Priester: 'text-[#FFFFFF] border-white/40 bg-white/10',
  Schurke: 'text-[#FFF468] border-[#FFF468]/40 bg-[#FFF468]/10',
  Schamane: 'text-[#0070DD] border-[#0070DD]/40 bg-[#0070DD]/10',
  Hexenmeister: 'text-[#8788EE] border-[#8788EE]/40 bg-[#8788EE]/10',
  Krieger: 'text-[#C69B6D] border-[#C69B6D]/40 bg-[#C69B6D]/10',
};

const RAID_PROGRESS = [
  { exp: 'Midnight', raid: 'The Venomous Abyss', status: '8/8 M', badge: 'CE', rank: 'DE #81' },
  { exp: 'Midnight', raid: 'MN Tier 1 (VS / DR / MQD)', status: '9/9 M', badge: 'CE', rank: 'DE #90' },
  { exp: 'Midnight', raid: 'The Tidebound Grotto', status: '1/1 M', badge: 'CE', rank: 'DE #70' },
  { exp: 'The War Within', raid: 'Manaforge Omega', status: '8/8 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'The War Within', raid: 'Liberation of Undermine', status: '8/8 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'The War Within', raid: 'Nerub-ar Palace', status: '8/8 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Dragonflight', raid: 'Amirdrassil', status: '9/9 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Dragonflight', raid: 'Aberrus', status: '9/9 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Dragonflight', raid: 'Vault of the Incarnates', status: '8/8 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Shadowlands', raid: 'Sepulcher of the First Ones', status: '11/11 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Shadowlands', raid: 'Sanctum of Domination', status: '10/10 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'Shadowlands', raid: 'Castle Nathria', status: '10/10 M', badge: 'CE', rank: 'Cutting Edge' },
  { exp: 'BFA', raid: "Ny'alotha, the Waking City", status: '12/12 M', badge: 'CE', rank: 'Erster CE' },
];

export default function HomePage() {
  const [cms, setCms] = useState<Record<string, string>>({});
  const [roster, setRoster] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [expFilter, setExpFilter] = useState<string>('Alle');
  const [rosterFilter, setRosterFilter] = useState<string>('Alle');
  const [form, setForm] = useState({
    applicant_name: '',
    battletag: '',
    wow_class: 'Magier',
    spec_role: 'Ranged DPS',
    experience: '',
  });
  const [sent, setSent] = useState(false);

  useEffect(() => {
    supabase
      .from('guild_cms')
      .select('*')
      .then(({ data }) => {
        if (data) setCms(Object.fromEntries(data.map((row) => [row.key, row.value])));
      });

    supabase
      .from('characters')
      .select('*, profiles(username)')
      .order('is_main', { ascending: false })
      .then(({ data }) => {
        if (data) setRoster(data);
      });

    supabase
      .from('raid_events')
      .select('*')
      .order('raid_date', { ascending: true })
      .then(({ data }) => {
        if (data) setEvents(data);
      });
  }, []);

  async function submitApplication(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('applications').insert([form]);
    if (!error) setSent(true);
  }

  const filteredRaids =
    expFilter === 'Alle' ? RAID_PROGRESS : RAID_PROGRESS.filter((r) => r.exp === expFilter);
  const filteredRoster =
    rosterFilter === 'Alle' ? roster : roster.filter((c) => c.version === rosterFilter);

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 font-sans relative overflow-x-hidden">
      {/* Hintergrund-Grid & Glow */}
      <div className="fixed inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-cyan-500/10 blur-[120px] pointer-events-none" />

      {/* Navigation */}
      <header className="border-b border-cyan-500/20 bg-[#070b16]/85 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center font-black text-slate-950 text-lg shadow-[0_0_15px_rgba(34,211,238,0.4)]">
              ♞
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-wider text-white">KARAZHAN SCHACH CLUB</h1>
              <p className="text-[11px] font-mono text-cyan-400 tracking-widest">
                EU-BLACKMOORE • CUTTING EDGE
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <a href="#progress" className="hover:text-cyan-400 transition">
              Progress
            </a>
            <a href="#schedule" className="hover:text-cyan-400 transition">
              Raidzeiten
            </a>
            <a href="#roster" className="hover:text-cyan-400 transition">
              Roster
            </a>
            <a href="#apply" className="hover:text-cyan-400 transition">
              Bewerbung
            </a>
          </nav>

          <Link
            href="/dashboard"
            className="px-4 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition text-xs font-bold uppercase tracking-wider shadow-[0_0_15px_rgba(6,182,212,0.15)]"
          >
            Mitglieder Login / CMS
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 space-y-20 relative z-10">
        {/* Hero Section */}
        <section className="relative p-8 md:p-12 rounded-2xl bg-gradient-to-br from-[#0d1528] via-[#090f1d] to-[#060913] border border-cyan-500/30 shadow-[0_0_50px_rgba(6,182,212,0.12)]">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-mono mb-6">
            <Trophy className="w-3.5 h-3.5" /> 11x CUTTING EDGE IN FOLGE
          </div>
          <h2 className="text-4xl md:text-5xl font-black tracking-tight text-white max-w-3xl leading-tight">
            Strategie. Präzision.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
              Cutting Edge.
            </span>
          </h2>
          <p className="text-slate-300 leading-relaxed max-w-2xl mt-5 text-base">
            {cms.about_text ||
              'Gegründet zu Beginn von Battle for Azeroth (BFA). Vom ersten HC-Raid zu einer konstanten Cutting Edge Mythic-Gilde. Unser Ziel in Midnight: Cutting Edge in jedem Raid!'}
          </p>

          <div className="flex flex-wrap gap-3 mt-8">
            <a
              href="https://raider.io"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-cyan-400/60 text-xs font-semibold transition"
            >
              Raider.IO <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
            </a>
            <a
              href="https://warcraftlogs.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-cyan-400/60 text-xs font-semibold transition"
            >
              WarcraftLogs <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-red-400/60 text-xs font-semibold transition"
            >
              YouTube Killvideos <ExternalLink className="w-3.5 h-3.5 text-red-400" />
            </a>
          </div>
        </section>

        {/* Progress Section */}
        <section id="progress" className="space-y-6">
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div>
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                01 // Raid History
              </span>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
                Mythic Progress & Erfolge
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {['Alle', 'Midnight', 'The War Within', 'Dragonflight', 'Shadowlands', 'BFA'].map(
                (exp) => (
                  <button
                    key={exp}
                    onClick={() => setExpFilter(exp)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      expFilter === exp
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {exp}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredRaids.map((r, i) => (
              <div
                key={i}
                className="p-5 rounded-xl bg-[#0b1121] border border-slate-800/90 hover:border-cyan-500/40 transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 mb-2">
                    <span>{r.exp}</span>
                    <span className="text-cyan-400 font-semibold">{r.rank}</span>
                  </div>
                  <h3 className="text-base font-bold text-white">{r.raid}</h3>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                  <span className="text-sm font-mono font-bold text-slate-200">{r.status}</span>
                  <span className="px-2.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-mono font-bold">
                    {r.badge}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Raidzeiten, Aktivitäten & Leadership */}
        <section id="schedule" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Raidzeiten */}
          <div className="p-6 rounded-2xl bg-[#0b1121] border border-slate-800/90 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-widest">
              <Calendar className="w-4 h-4" /> 02 // Raidzeiten
            </div>
            <h3 className="text-xl font-extrabold text-white">Wöchentlicher Plan</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {cms.raid_times ||
                'Mittwoch: 20:00 – 23:00 Uhr | Sonntag: 19:00 – 23:00 Uhr | Donnerstag: 20:00 Uhr (Freiwilliger HC-Run)'}
            </p>

            {events.length > 0 && (
              <div className="pt-4 border-t border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                  Nächste Termine:
                </p>
                <div className="space-y-2">
                  {events.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex justify-between items-center text-xs p-2.5 rounded-lg bg-[#060913] border border-slate-800"
                    >
                      <span className="font-semibold text-slate-200">{ev.title}</span>
                      <span className="font-mono text-cyan-400">
                        {new Date(ev.raid_date).toLocaleDateString('de-DE')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Gilden-Aktivitäten */}
          <div className="p-6 rounded-2xl bg-[#0b1121] border border-slate-800/90 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-widest">
              <Swords className="w-4 h-4" /> 03 // Fokus
            </div>
            <h3 className="text-xl font-extrabold text-white">Gilden-Aktivitäten</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
                Mythic-Progress & Reclears
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
                Mythic+ (Lowkeys bis 15+ Keys)
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
                PvP Arena & gelegentlich RBG
              </li>
              <li className="flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
                Aktive Community auch abseits der Raids
              </li>
            </ul>
          </div>

          {/* Leadership */}
          <div className="p-6 rounded-2xl bg-[#0b1121] border border-slate-800/90 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-widest">
              <Shield className="w-4 h-4" /> 04 // Leadership
            </div>
            <h3 className="text-xl font-extrabold text-white">Gildenleitung & Kontakt</h3>
            <div className="space-y-2.5 text-sm text-slate-300">
              <p>
                <span className="text-slate-400">Guild Master:</span>{' '}
                <strong className="text-white">Extremgut</strong>
              </p>
              <p>
                <span className="text-slate-400">Offiziere:</span>{' '}
                <strong className="text-white">Schwabbeldk, Tîz, Vulgarâ, Zevlor</strong>
              </p>
              <div className="pt-2 border-t border-slate-800 space-y-1 font-mono text-xs text-cyan-300">
                <p>BattleTag: C0r4x#2139</p>
                <p>BattleTag: STARplow#2753</p>
              </div>
            </div>
          </div>
        </section>

        {/* Roster Section */}
        <section id="roster" className="space-y-6">
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div>
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
                05 // Guild Roster
              </span>
              <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
                Verknüpfte Charaktere
              </h2>
            </div>

            <div className="flex gap-2">
              {['Alle', 'Retail', 'Forever'].map((ver) => (
                <button
                  key={ver}
                  onClick={() => setRosterFilter(ver)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    rosterFilter === ver
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {ver}
                </button>
              ))}
            </div>
          </div>

          {filteredRoster.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#0b1121] border border-slate-800 text-center text-sm text-slate-400">
              Noch keine Charaktere eingetragen. Logge dich oben über{' '}
              <span className="text-cyan-400 font-semibold">Mitglieder Login / CMS</span> ein, um
              deinen ersten Retail- oder Forever-Charakter anzulegen!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {filteredRoster.map((char) => {
                const colorClass =
                  CLASS_COLORS[char.wow_class] ||
                  'text-cyan-300 border-slate-700 bg-slate-800/40';
                return (
                  <div
                    key={char.id}
                    className="p-5 rounded-xl bg-[#0b1121] border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-base">{char.name}</span>
                        {char.is_main && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-mono font-bold">
                            MAIN
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className={`text-[11px] px-2 py-0.5 rounded border font-medium ${colorClass}`}>
                          {char.wow_class}
                        </span>
                        <span>
                          {char.spec_role} • {char.realm}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] px-2.5 py-1 rounded font-mono font-bold shrink-0 ${
                        char.version === 'Retail'
                          ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                          : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {char.version}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bewerbungsformular */}
        <section
          id="apply"
          className="p-8 md:p-10 rounded-2xl bg-gradient-to-br from-[#0b1121] to-[#070b16] border border-cyan-500/30 space-y-6"
        >
          <div>
            <span className="text-xs font-mono text-cyan-400 uppercase tracking-widest">
              06 // Recruitment
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white mt-1">
              Zieh deinen nächsten Zug – Bewirb dich!
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Jede außergewöhnliche Bewerbung ist willkommen. Deine Nachricht landet direkt im
              Offiziers-Postfach.
            </p>
          </div>

          {sent ? (
            <div className="p-6 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-base">Bewerbung erfolgreich übermittelt!</p>
                <p className="text-sm text-emerald-200/80 mt-1">
                  Die Gildenleitung meldet sich in Kürze über deinen BattleTag bei dir.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={submitApplication} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                placeholder="Charaktername"
                className="p-3.5 rounded-lg bg-[#060913] border border-slate-700 focus:border-cyan-400 outline-none text-sm"
                value={form.applicant_name}
                onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
              />
              <input
                required
                placeholder="BattleTag (z.B. Name#1234)"
                className="p-3.5 rounded-lg bg-[#060913] border border-slate-700 focus:border-cyan-400 outline-none text-sm"
                value={form.battletag}
                onChange={(e) => setForm({ ...form, battletag: e.target.value })}
              />
              <select
                className="p-3.5 rounded-lg bg-[#060913] border border-slate-700 focus:border-cyan-400 outline-none text-sm"
                value={form.wow_class}
                onChange={(e) => setForm({ ...form, wow_class: e.target.value })}
              >
                {Object.keys(CLASS_COLORS).map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
              <select
                className="p-3.5 rounded-lg bg-[#060913] border border-slate-700 focus:border-cyan-400 outline-none text-sm"
                value={form.spec_role}
                onChange={(e) => setForm({ ...form, spec_role: e.target.value })}
              >
                <option value="Tank">Tank</option>
                <option value="Healer">Healer</option>
                <option value="Melee DPS">Melee DPS</option>
                <option value="Ranged DPS">Ranged DPS</option>
              </select>
              <textarea
                rows={3}
                placeholder="Kurze Info zu deiner Mythic-Erfahrung, Logs (WarcraftLogs / Raider.IO) & Motivation"
                className="p-3.5 rounded-lg bg-[#060913] border border-slate-700 focus:border-cyan-400 outline-none text-sm md:col-span-2"
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
              />
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
                >
                  <Send className="w-4 h-4" /> Bewerbung absenden
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
