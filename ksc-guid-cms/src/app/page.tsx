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

const DEFAULT_LINKS = {
  youtube_url: 'https://www.youtube.com',
  warcraftlogs_url: 'https://www.warcraftlogs.com',
  raiderio_url: 'https://raider.io',
};

export default function HomePage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<any>(null);

  const [aboutText, setAboutText] = useState(
    'Progress- & Community-Gilde mit Struktur, Fokus und Spaß am gemeinsamen Erfolg.'
  );
  const [raidTimes, setRaidTimes] = useState('Mi & So 19:30 – 22:30 Uhr');
  const [links, setLinks] = useState(DEFAULT_LINKS);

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

  const filteredCharacters =
    versionFilter === 'ALL'
      ? characters
      : characters.filter((c) => c.version === versionFilter);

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

        <section id="roster" className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" /> Gilden-Roster ({filteredCharacters.length})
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
            {filteredCharacters.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-[#0b1121] border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white text-sm">{c.name}</span>
                  {c.is_main && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-mono font-bold">
                      MAIN
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {c.version} • {c.wow_class} • {c.spec_role} – {c.realm}
                </p>
                {c.profiles?.username && (
                  <p className="text-[11px] text-slate-500">
                    Spieler: {c.profiles.username}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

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
