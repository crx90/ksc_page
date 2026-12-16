'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import {
  Swords,
  Users,
  Calendar,
  Send,
  ExternalLink,
  Trophy,
} from 'lucide-react';

interface CharacterItem {
  id: string;
  name: string;
  realm: string;
  version: string;
  wow_class: string;
  spec_role: string;
  is_main: boolean;
  profiles?: { username?: string | null } | null;
}

interface RaidEventItem {
  id: string;
  title: string;
  raid_date: string;
  difficulty: string;
}

interface AchievementKillItem {
  title: string;
  tier: string;
  badge: string;
}

const DEFAULT_LINKS = {
  youtube_url: 'https://www.youtube.com',
  warcraftlogs_url: 'https://www.warcraftlogs.com',
  raiderio_url: 'https://raider.io',
};

const DEFAULT_CE_KILLS: AchievementKillItem[] = [
  {
    title: "Mythic: Ula'tek (The Venomous Abyss)",
    tier: 'Midnight • Season 2',
    badge: 'Cutting Edge',
  },
  {
    title: 'Mythic: Midnight Season 1 Endboss',
    tier: 'Midnight • Season 1',
    badge: 'Cutting Edge',
  },
];

const WOW_CLASS_COLORS: Record<string, { text: string; border: string; bg: string }> = {
  todesritter: {
    text: 'text-[#C41E3A]',
    border: 'border-[#C41E3A]/40',
    bg: 'bg-[#C41E3A]/10',
  },
  'death knight': {
    text: 'text-[#C41E3A]',
    border: 'border-[#C41E3A]/40',
    bg: 'bg-[#C41E3A]/10',
  },
  dämonenjäger: {
    text: 'text-[#A330C9]',
    border: 'border-[#A330C9]/40',
    bg: 'bg-[#A330C9]/10',
  },
  'demon hunter': {
    text: 'text-[#A330C9]',
    border: 'border-[#A330C9]/40',
    bg: 'bg-[#A330C9]/10',
  },
  druide: {
    text: 'text-[#FF7C0A]',
    border: 'border-[#FF7C0A]/40',
    bg: 'bg-[#FF7C0A]/10',
  },
  druid: {
    text: 'text-[#FF7C0A]',
    border: 'border-[#FF7C0A]/40',
    bg: 'bg-[#FF7C0A]/10',
  },
  rufer: {
    text: 'text-[#33937F]',
    border: 'border-[#33937F]/40',
    bg: 'bg-[#33937F]/10',
  },
  evoker: {
    text: 'text-[#33937F]',
    border: 'border-[#33937F]/40',
    bg: 'bg-[#33937F]/10',
  },
  jäger: {
    text: 'text-[#AAD372]',
    border: 'border-[#AAD372]/40',
    bg: 'bg-[#AAD372]/10',
  },
  hunter: {
    text: 'text-[#AAD372]',
    border: 'border-[#AAD372]/40',
    bg: 'bg-[#AAD372]/10',
  },
  magier: {
    text: 'text-[#3FC7EB]',
    border: 'border-[#3FC7EB]/40',
    bg: 'bg-[#3FC7EB]/10',
  },
  mage: {
    text: 'text-[#3FC7EB]',
    border: 'border-[#3FC7EB]/40',
    bg: 'bg-[#3FC7EB]/10',
  },
  mönch: {
    text: 'text-[#00FF98]',
    border: 'border-[#00FF98]/40',
    bg: 'bg-[#00FF98]/10',
  },
  monk: {
    text: 'text-[#00FF98]',
    border: 'border-[#00FF98]/40',
    bg: 'bg-[#00FF98]/10',
  },
  paladin: {
    text: 'text-[#F48CBA]',
    border: 'border-[#F48CBA]/40',
    bg: 'bg-[#F48CBA]/10',
  },
  priester: {
    text: 'text-[#FFFFFF]',
    border: 'border-slate-400/40',
    bg: 'bg-white/10',
  },
  priest: {
    text: 'text-[#FFFFFF]',
    border: 'border-slate-400/40',
    bg: 'bg-white/10',
  },
  schurke: {
    text: 'text-[#FFF468]',
    border: 'border-[#FFF468]/40',
    bg: 'bg-[#FFF468]/10',
  },
  rogue: {
    text: 'text-[#FFF468]',
    border: 'border-[#FFF468]/40',
    bg: 'bg-[#FFF468]/10',
  },
  schamane: {
    text: 'text-[#0070DD]',
    border: 'border-[#0070DD]/40',
    bg: 'bg-[#0070DD]/10',
  },
  shaman: {
    text: 'text-[#0070DD]',
    border: 'border-[#0070DD]/40',
    bg: 'bg-[#0070DD]/10',
  },
  hexenmeister: {
    text: 'text-[#8788EE]',
    border: 'border-[#8788EE]/40',
    bg: 'bg-[#8788EE]/10',
  },
  warlock: {
    text: 'text-[#8788EE]',
    border: 'border-[#8788EE]/40',
    bg: 'bg-[#8788EE]/10',
  },
  krieger: {
    text: 'text-[#C69B6D]',
    border: 'border-[#C69B6D]/40',
    bg: 'bg-[#C69B6D]/10',
  },
  warrior: {
    text: 'text-[#C69B6D]',
    border: 'border-[#C69B6D]/40',
    bg: 'bg-[#C69B6D]/10',
  },
};

function getClassStyle(wowClass?: string) {
  const key = String(wowClass || '').trim().toLowerCase();
  return (
    WOW_CLASS_COLORS[key] || {
      text: 'text-slate-200',
      border: 'border-slate-700',
      bg: 'bg-slate-800/40',
    }
  );
}

function getVersionBadgeStyle(version?: string) {
  const normalized = String(version || '').trim().toLowerCase();
  if (normalized === 'retail') {
    return 'bg-sky-500/20 text-sky-300 border-sky-400/40';
  }
  if (normalized === 'forever') {
    return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
  }
  return 'bg-slate-700/40 text-slate-300 border-slate-600';
}

function getVersionOrder(version?: string): number {
  const normalized = String(version || '').trim().toLowerCase();
  if (normalized === 'retail') return 0;
  if (normalized === 'forever') return 1;
  return 2;
}

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<any>(null);

  const [aboutText, setAboutText] = useState(
    'Progress- & Community-Gilde mit Struktur, Fokus und Spaß am gemeinsamen Erfolg.'
  );
  const [raidTimes, setRaidTimes] = useState('Mi & So 19:30 – 22:30 Uhr');
  const [links, setLinks] = useState(DEFAULT_LINKS);
  const [ceKills, setCeKills] = useState<AchievementKillItem[]>(DEFAULT_CE_KILLS);

  const [characters, setCharacters] = useState<CharacterItem[]>([]);
  const [events, setEvents] = useState<RaidEventItem[]>([]);
  const [versionFilter, setVersionFilter] = useState<'ALL' | 'Retail' | 'Forever'>('ALL');
  const [statusMsg, setStatusMsg] = useState('');

  const [appForm, setAppForm] = useState({
    applicant_name: '',
    battletag: '',
    wow_class: 'Todesritter',
    spec_role: 'Melee DPS',
    experience: '',
  });
  const [submittingApp, setSubmittingApp] = useState(false);

  function notify(text: string) {
    setStatusMsg(text);
    setTimeout(() => setStatusMsg(''), 4000);
  }

  async function loadPublicData() {
    const [{ data: cmsRows }, { data: charRows }, { data: eventRows }] =
      await Promise.all([
        supabase.from('guild_cms').select('key, value'),
        supabase
          .from('characters')
          .select('*, profiles(username)')
          .order('is_main', { ascending: false })
          .order('name', { ascending: true }),
        supabase
          .from('raid_events')
          .select('*')
          .order('raid_date', { ascending: true }),
      ]);

    if (cmsRows && cmsRows.length > 0) {
      const map = Object.fromEntries(cmsRows.map((r) => [r.key, r.value]));
      if (map.about_text) setAboutText(map.about_text);
      if (map.raid_times) setRaidTimes(map.raid_times);
      setLinks({
        youtube_url: map.youtube_url || DEFAULT_LINKS.youtube_url,
        warcraftlogs_url: map.warcraftlogs_url || DEFAULT_LINKS.warcraftlogs_url,
        raiderio_url: map.raiderio_url || DEFAULT_LINKS.raiderio_url,
      });

      if (map.ce_kills) {
        try {
          const parsed = JSON.parse(map.ce_kills);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCeKills(parsed);
          }
        } catch {
          // Fallback auf DEFAULT_CE_KILLS behalten
        }
      }
    }

    setCharacters(charRows || []);
    setEvents(eventRows || []);
  }

  async function syncUser(uid?: string) {
    if (!uid) {
      setCurrentUser(null);
      setCurrentProfile(null);
      return;
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('id, username, battletag, role')
      .eq('id', uid)
      .maybeSingle();

    setCurrentProfile(prof || null);
  }

  useEffect(() => {
    loadPublicData();

    supabase.auth.getUser().then(({ data }) => {
      setCurrentUser(data.user || null);
      syncUser(data.user?.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
      syncUser(session?.user?.id);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function handleApplicationSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingApp(true);
    const { error } = await supabase.from('applications').insert([appForm]);
    setSubmittingApp(false);

    if (error) {
      notify(`Bewerbung fehlgeschlagen: ${error.message}`);
      return;
    }

    setAppForm({
      applicant_name: '',
      battletag: '',
      wow_class: 'Todesritter',
      spec_role: 'Melee DPS',
      experience: '',
    });
    notify('Bewerbung erfolgreich abgesendet!');
  }

  const sortedAndFilteredCharacters = [...characters]
    .filter((c) => (versionFilter === 'ALL' ? true : c.version === versionFilter))
    .sort((a, b) => {
      const vDiff = getVersionOrder(a.version) - getVersionOrder(b.version);
      if (vDiff !== 0) return vDiff;
      if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
      return a.name.localeCompare(b.name, 'de');
    });

  const headerLabel = currentUser
    ? currentProfile?.username ||
      currentUser.user_metadata?.username ||
      currentUser.email ||
      'Mitglied'
    : 'Mitglieder Login / CMS';

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100">
      <header className="sticky top-0 z-30 backdrop-blur bg-[#060913]/85 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
              <Swords className="w-5 h-5" />
            </div>
            <span className="font-extrabold tracking-tight text-white text-base">
              Karazhan Schach Club
            </span>
          </div>

          <nav className="flex items-center gap-3">
            <a
              href="#achievements"
              className="text-xs text-slate-300 hover:text-cyan-300 px-2.5 py-1.5"
            >
              Erfolge
            </a>
            <a
              href="#roster"
              className="text-xs text-slate-300 hover:text-cyan-300 px-2.5 py-1.5"
            >
              Roster
            </a>
            <a
              href="#apply"
              className="text-xs text-slate-300 hover:text-cyan-300 px-2.5 py-1.5"
            >
              Bewerben
            </a>
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25 text-xs font-bold transition"
            >
              {headerLabel}
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-12">
        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-sm font-semibold">
            {statusMsg}
          </div>
        )}

        {/* Hero & Quick Links */}
        <section className="p-8 rounded-2xl bg-[#0b1121] border border-slate-800 space-y-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-cyan-400 font-mono">
              World of Warcraft Gilde
            </p>
            <h1 className="text-3xl md:text-4xl font-black text-white">
              Karazhan Schach Club
            </h1>
            <p className="text-slate-300 max-w-2xl text-sm md:text-base leading-relaxed">
              {aboutText}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Calendar className="w-4 h-4 text-cyan-400" />
              <span>Raidzeiten: {raidTimes}</span>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={links.youtube_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                YouTube <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              </a>
              <a
                href={links.warcraftlogs_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                Warcraft Logs <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              </a>
              <a
                href={links.raiderio_url}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-cyan-400/50 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 transition"
              >
                Raider.IO <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              </a>
            </div>
          </div>
        </section>

        {/* Erfolgte Kills / Cutting Edge */}
        <section id="achievements" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" /> Erreichte Raid-Erfolge & Kills
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ceKills.map((kill, idx) => (
              <div
                key={`${kill.title}-${idx}`}
                className="p-5 rounded-xl bg-[#0b1121] border border-amber-500/30 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-mono text-amber-300/90 uppercase tracking-wider">
                    {kill.tier}
                  </p>
                  <h3 className="text-base font-bold text-white">{kill.title}</h3>
                </div>
                <span className="shrink-0 text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 font-mono font-bold">
                  {kill.badge}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Gilden-Roster (sortiert nach Retail -> Forever, farbig markiert + Klassenfarben) */}
        <section id="roster" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" /> Gilden-Roster (
              {sortedAndFilteredCharacters.length})
            </h2>

            <div className="flex gap-2">
              {(['ALL', 'Retail', 'Forever'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setVersionFilter(tab)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    versionFilter === tab
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-[#0b1121] text-slate-300 border-slate-700 hover:border-cyan-400/40'
                  }`}
                >
                  {tab === 'ALL' ? 'Alle' : tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedAndFilteredCharacters.map((c) => {
              const clsStyle = getClassStyle(c.wow_class);
              const verStyle = getVersionBadgeStyle(c.version);

              return (
                <div
                  key={c.id}
                  className={`p-4 rounded-xl bg-[#0b1121] border ${clsStyle.border} space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-extrabold text-sm ${clsStyle.text}`}>
                      {c.name}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border font-mono font-bold ${verStyle}`}
                      >
                        {c.version}
                      </span>
                      {c.is_main && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-mono font-bold">
                          MAIN
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${clsStyle.bg} ${clsStyle.text}`}
                    >
                      {c.wow_class}
                    </span>
                    <span className="text-slate-400">
                      • {c.spec_role} – {c.realm}
                    </span>
                  </div>

                  {c.profiles?.username && (
                    <p className="text-[11px] text-slate-500">
                      Spieler: {c.profiles.username}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Bewerbungsformular */}
        <section
          id="apply"
          className="p-6 md:p-8 rounded-2xl bg-[#0b1121] border border-slate-800 space-y-4"
        >
          <h2 className="text-xl font-extrabold text-white">Bei KSC bewerben</h2>
          <form onSubmit={handleApplicationSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                placeholder="Dein Name / Charaktername"
                value={appForm.applicant_name}
                onChange={(e) =>
                  setAppForm({ ...appForm, applicant_name: e.target.value })
                }
                className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              />
              <input
                required
                placeholder="BattleTag (z.B. Name#1234)"
                value={appForm.battletag}
                onChange={(e) => setAppForm({ ...appForm, battletag: e.target.value })}
                className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                required
                placeholder="Klasse (z.B. Todesritter)"
                value={appForm.wow_class}
                onChange={(e) => setAppForm({ ...appForm, wow_class: e.target.value })}
                className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              />
              <select
                value={appForm.spec_role}
                onChange={(e) => setAppForm({ ...appForm, spec_role: e.target.value })}
                className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              >
                <option value="Tank">Tank</option>
                <option value="Healer">Healer</option>
                <option value="Melee DPS">Melee DPS</option>
                <option value="Ranged DPS">Ranged DPS</option>
              </select>
            </div>

            <textarea
              required
              rows={3}
              placeholder="Raid-Erfahrung, Logs/Links, was du suchst..."
              value={appForm.experience}
              onChange={(e) => setAppForm({ ...appForm, experience: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
            />

            <button
              type="submit"
              disabled={submittingApp}
              className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submittingApp ? 'Wird gesendet...' : 'Bewerbung absenden'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
