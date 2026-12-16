'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Plus,
  Trash2,
  Save,
  CalendarPlus,
  Inbox,
  Gamepad2,
  Users,
} from 'lucide-react';

const WOW_CLASSES = [
  'Todesritter',
  'Dämonenjäger',
  'Druide',
  'Rufer',
  'Jäger',
  'Magier',
  'Mönch',
  'Paladin',
  'Priester',
  'Schurke',
  'Schamane',
  'Hexenmeister',
  'Krieger',
];

interface BnetCharOption {
  n: string;
  r: string;
  c: string;
  l?: number;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  if (!match) return null;
  const raw = match.split('=').slice(1).join('=');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [chars, setChars] = useState<any[]>([]);
  const [allRosterChars, setAllRosterChars] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);

  const [cmsAbout, setCmsAbout] = useState('');
  const [cmsRaidTimes, setCmsRaidTimes] = useState('');
  const [cmsLinks, setCmsLinks] = useState({
    youtube_url: 'https://www.youtube.com',
    warcraftlogs_url: 'https://www.warcraftlogs.com',
    raiderio_url: 'https://raider.io',
  });

  const [newEvent, setNewEvent] = useState({
    title: 'Mythic Progress Raid',
    raid_date: '',
    difficulty: 'Mythic',
  });

  const [newChar, setNewChar] = useState({
    name: '',
    realm: 'Blackmoore',
    version: 'Retail',
    wow_class: 'Magier',
    spec_role: 'Ranged DPS',
    is_main: false,
  });
  const [bnetChars, setBnetChars] = useState<BnetCharOption[]>([]);
  const [msg, setMsg] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(true);

  function flash(text: string) {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bnetErr = params.get('bnet_error');
    if (bnetErr) {
      flash(`Battle.net: ${bnetErr}`);
    }

    const rawChars = readCookie('bnet_chars');
    if (rawChars) {
      try {
        const once = JSON.parse(rawChars);
        const parsed = typeof once === 'string' ? JSON.parse(once) : once;
        if (Array.isArray(parsed)) {
          setBnetChars(parsed);
        }
      } catch {
        // ungültiges Cookie ignorieren
      }
    }

    const bnetEmail = params.get('bnet_email');
    const bnetOtp = params.get('bnet_otp');

    async function initSession() {
      try {
        if (bnetEmail && bnetOtp) {
          const { data, error } = await supabase.auth.verifyOtp({
            email: bnetEmail,
            token: bnetOtp,
            type: 'magiclink',
          });
          window.history.replaceState({}, '', '/dashboard');
          if (error) {
            flash(`Session-Login fehlgeschlagen: ${error.message}`);
          } else if (data.user) {
            setUser(data.user);
            await loadDashboard(data.user.id);
            return;
          }
        }

        const { data } = await supabase.auth.getUser();
        if (data.user) {
          setUser(data.user);
          await loadDashboard(data.user.id);
        }
      } finally {
        setLoadingAuth(false);
      }
    }

    initSession();
  }, []);

  async function loadDashboard(uid: string) {
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .single();

    const cookieTag = readCookie('bnet_battletag');
    if (prof && cookieTag && prof.battletag !== cookieTag) {
      await supabase
        .from('profiles')
        .update({ battletag: cookieTag })
        .eq('id', uid);
      prof.battletag = cookieTag;
    }
    setProfile(prof);

    const { data: c } = await supabase
      .from('characters')
      .select('*')
      .eq('user_id', uid)
      .order('is_main', { ascending: false });
    setChars(c || []);

    if (prof?.role === 'officer' || prof?.role === 'admin') {
      const [{ data: a }, { data: cmsData }, { data: rosterData }] =
        await Promise.all([
          supabase.from('applications').select('*').order('created_at', { ascending: false }),
          supabase.from('guild_cms').select('*'),
          supabase
            .from('characters')
            .select('*, profiles(username)')
            .order('is_main', { ascending: false })
            .order('name', { ascending: true }),
        ]);

      setApps(a || []);
      setAllRosterChars(rosterData || []);

      if (cmsData) {
        const map = Object.fromEntries(cmsData.map((r) => [r.key, r.value]));
        setCmsAbout(map.about_text || '');
        setCmsRaidTimes(map.raid_times || '');
        setCmsLinks({
          youtube_url: map.youtube_url || 'https://www.youtube.com',
          warcraftlogs_url: map.warcraftlogs_url || 'https://www.warcraftlogs.com',
          raiderio_url: map.raiderio_url || 'https://raider.io',
        });
      }
    } else {
      setApps([]);
      setAllRosterChars([]);
    }
  }

  function startBattleNetLogin() {
    window.location.assign('/api/auth/bnet/login');
  }

  function applyBnetCharacter(selectedKey: string) {
    const found = bnetChars.find((c) => `${c.n}|${c.r}` === selectedKey);
    if (!found) return;
    const matchedClass = WOW_CLASSES.find(
      (cls) => cls.toLowerCase() === found.c.toLowerCase()
    );
    setNewChar((prev) => ({
      ...prev,
      name: found.n,
      realm: found.r || prev.realm,
      wow_class: matchedClass || prev.wow_class,
      version: 'Retail',
    }));
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;

    const trimmedName = (profile.username || '').trim();
    if (!trimmedName) {
      flash('Anzeigename darf nicht leer sein.');
      return;
    }

    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        username: trimmedName,
        battletag: profile.battletag || null,
        discord_tag: profile.discord_tag || null,
      })
      .eq('id', user.id)
      .select('*')
      .single();

    if (error) {
      flash(`Profil speichern fehlgeschlagen: ${error.message}`);
      return;
    }

    setProfile(updated);
    flash('Profil gespeichert!');
  }

  async function addCharacter(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase
      .from('characters')
      .insert([{ ...newChar, user_id: user.id }]);
    if (error) {
      flash(`Charakter konnte nicht gespeichert werden: ${error.message}`);
      return;
    }
    setNewChar({ ...newChar, name: '', is_main: false });
    await loadDashboard(user.id);
    flash('Charakter hinzugefügt!');
  }

  async function deleteCharacter(charId: string) {
    if (!user) return;
    const { data: deletedRows, error } = await supabase
      .from('characters')
      .delete()
      .eq('id', charId)
      .select('id');

    if (error) {
      flash(`Löschen fehlgeschlagen: ${error.message}`);
      return;
    }
    if (!deletedRows || deletedRows.length === 0) {
      flash('Charakter wurde nicht gelöscht (fehlende Berechtigung/Policy in Supabase).');
      return;
    }
    await loadDashboard(user.id);
    flash('Charakter entfernt.');
  }

  async function saveCms(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('guild_cms').upsert(
      [
        { key: 'about_text', value: cmsAbout },
        { key: 'raid_times', value: cmsRaidTimes },
        { key: 'youtube_url', value: cmsLinks.youtube_url.trim() },
        { key: 'warcraftlogs_url', value: cmsLinks.warcraftlogs_url.trim() },
        { key: 'raiderio_url', value: cmsLinks.raiderio_url.trim() },
      ],
      { onConflict: 'key' }
    );
    if (error) {
      flash(`CMS-Fehler: ${error.message}`);
      return;
    }
    flash('Startseiten-Texte und Links aktualisiert!');
  }

  async function createRaidEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!newEvent.raid_date) return;
    const { error } = await supabase.from('raid_events').insert([newEvent]);
    if (error) {
      flash(`Termin-Fehler: ${error.message}`);
      return;
    }
    setNewEvent({ title: 'Mythic Progress Raid', raid_date: '', difficulty: 'Mythic' });
    flash('Raid-Termin veröffentlicht!');
  }

  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-[#060913] text-slate-300 flex items-center justify-center p-6 text-sm">
        Lade Battle.net-Session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#060913] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md p-8 rounded-2xl bg-[#0b1121] border border-cyan-500/30 shadow-[0_0_40px_rgba(6,182,212,0.12)] space-y-5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Zurück zur Gildenseite
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-white">KSC Mitglieder-Portal</h1>
            <p className="text-xs text-slate-400 mt-1">
              Melde dich ausschließlich mit deinem Battle.net-Account an, um deine Charaktere zu
              verwalten.
            </p>
          </div>
          {msg && (
            <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
              {msg}
            </div>
          )}
          <button
            type="button"
            onClick={startBattleNetLogin}
            className="w-full py-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition"
          >
            <Gamepad2 className="w-4 h-4" /> Mit Battle.net anmelden
          </button>
        </div>
      </div>
    );
  }

  const isOfficer = profile?.role === 'officer' || profile?.role === 'admin';

  return (
    <div className="min-h-screen bg-[#060913] text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap justify-between items-center gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:border-cyan-400/50 text-slate-300"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
                {profile?.username || user.user_metadata?.username || 'Mitglied'}
                <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-mono">
                  {profile?.role || 'member'}
                </span>
              </h1>
              <p className="text-xs text-slate-400">
                Karazhan Schach Club • Profil- & Charakterverwaltung
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={startBattleNetLogin}
              className="px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-400/50 text-blue-200 hover:bg-blue-600/30 text-xs font-bold inline-flex items-center gap-2 transition"
            >
              <Gamepad2 className="w-4 h-4" /> Charaktere neu laden
            </button>
            <button
              type="button"
              onClick={() =>
                supabase.auth.signOut().then(() => {
                  setUser(null);
                  setProfile(null);
                })
              }
              className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              Abmelden
            </button>
          </div>
        </div>

        {msg && (
          <div className="p-3 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold">
            {msg}
          </div>
        )}

        {profile && (
          <form
            onSubmit={saveProfile}
            className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-4"
          >
            <h2 className="text-base font-bold text-cyan-400 flex items-center gap-2">
              <User className="w-4 h-4" /> Mein Gildenprofil
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Anzeigename</label>
                <input
                  value={profile.username || ''}
                  onChange={(e) => setProfile({ ...profile, username: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">BattleTag</label>
                <input
                  placeholder="Name#1234"
                  value={profile.battletag || ''}
                  onChange={(e) => setProfile({ ...profile, battletag: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Discord-Name</label>
                <input
                  placeholder="@username"
                  value={profile.discord_tag || ''}
                  onChange={(e) => setProfile({ ...profile, discord_tag: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition"
            >
              <Save className="w-3.5 h-3.5" /> Profil speichern
            </button>
          </form>
        )}

        <div className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-base font-bold text-cyan-400">
              Meine Retail & Forever Charaktere
            </h2>

            {bnetChars.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => applyBnetCharacter(e.target.value)}
                className="p-2 rounded-lg bg-[#060913] border border-blue-400/50 text-blue-200 text-xs"
              >
                <option value="" disabled>
                  Charakter aus Battle.net übernehmen…
                </option>
                {bnetChars.map((bc, idx) => (
                  <option key={`${bc.n}-${bc.r}-${idx}`} value={`${bc.n}|${bc.r}`}>
                    {bc.n} ({bc.r} • {bc.c}
                    {bc.l ? ` • Lv.${bc.l}` : ''})
                  </option>
                ))}
              </select>
            )}
          </div>

          <form
            onSubmit={addCharacter}
            className="grid grid-cols-1 md:grid-cols-6 gap-3 items-center"
          >
            <input
              required
              placeholder="Charaktername"
              value={newChar.name}
              className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              onChange={(e) => setNewChar({ ...newChar, name: e.target.value })}
            />
            <input
              placeholder="Realm (Blackmoore)"
              value={newChar.realm}
              className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              onChange={(e) => setNewChar({ ...newChar, realm: e.target.value })}
            />
            <select
              value={newChar.version}
              className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              onChange={(e) => setNewChar({ ...newChar, version: e.target.value })}
            >
              <option value="Retail">Retail</option>
              <option value="Forever">Forever</option>
            </select>
            <select
              value={newChar.wow_class}
              className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              onChange={(e) => setNewChar({ ...newChar, wow_class: e.target.value })}
            >
              {WOW_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={newChar.spec_role}
              className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
              onChange={(e) => setNewChar({ ...newChar, spec_role: e.target.value })}
            >
              <option value="Tank">Tank</option>
              <option value="Healer">Healer</option>
              <option value="Melee DPS">Melee DPS</option>
              <option value="Ranged DPS">Ranged DPS</option>
            </select>
            <button
              type="submit"
              className="p-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" /> Hinzufügen
            </button>

            <label className="md:col-span-6 flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={newChar.is_main}
                onChange={(e) => setNewChar({ ...newChar, is_main: e.target.checked })}
                className="rounded border-slate-700 bg-[#060913] text-cyan-500"
              />
              Als Main-Charakter markieren
            </label>
          </form>

          <div className="space-y-2">
            {chars.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-3.5 rounded-lg bg-[#060913] border border-slate-800"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{c.name}</span>
                    {c.is_main && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-mono font-bold">
                        MAIN
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {c.version} • {c.wow_class} ({c.spec_role}) – {c.realm}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => deleteCharacter(c.id)}
                  className="p-2 text-slate-500 hover:text-red-400 transition"
                  title="Charakter löschen"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {isOfficer && (
          <div className="space-y-6 pt-4 border-t border-cyan-500/20">
            <h2 className="text-lg font-extrabold text-cyan-400 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" /> Offiziers- & CMS-Verwaltung
            </h2>

            <form
              onSubmit={saveCms}
              className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-4"
            >
              <h3 className="text-base font-bold text-white">
                Startseiten-Texte & Externe Links (YouTube, Warcraft Logs, Raider.IO)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Über Uns (Hero-Text)</label>
                  <textarea
                    rows={2}
                    value={cmsAbout}
                    onChange={(e) => setCmsAbout(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Raidzeiten</label>
                  <input
                    value={cmsRaidTimes}
                    onChange={(e) => setCmsRaidTimes(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">YouTube-Link</label>
                  <input
                    type="url"
                    value={cmsLinks.youtube_url}
                    onChange={(e) =>
                      setCmsLinks({ ...cmsLinks, youtube_url: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Warcraft Logs-Link</label>
                  <input
                    type="url"
                    value={cmsLinks.warcraftlogs_url}
                    onChange={(e) =>
                      setCmsLinks({ ...cmsLinks, warcraftlogs_url: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Raider.IO-Link</label>
                  <input
                    type="url"
                    value={cmsLinks.raiderio_url}
                    onChange={(e) =>
                      setCmsLinks({ ...cmsLinks, raiderio_url: e.target.value })
                    }
                    className="w-full p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition"
              >
                Änderungen live schalten
              </button>
            </form>

            {/* Gesamtes Roster verwalten / löschen */}
            <div className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-cyan-400" /> Roster verwalten ({allRosterChars.length})
              </h3>
              <div className="space-y-2">
                {allRosterChars.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-[#060913] border border-slate-800"
                  >
                    <div>
                      <span className="font-bold text-white text-sm">{c.name}</span>
                      <span className="text-xs text-slate-400 ml-2">
                        {c.version} • {c.wow_class} ({c.spec_role}) – {c.realm}
                        {c.profiles?.username ? ` • Spieler: ${c.profiles.username}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCharacter(c.id)}
                      className="p-2 text-slate-500 hover:text-red-400 transition"
                      title="Charakter aus Roster löschen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={createRaidEvent}
              className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-4"
            >
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-cyan-400" /> Neuen Raid-Termin auf Startseite
                eintragen
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="Titel (z.B. Mythic Progress)"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                />
                <input
                  required
                  type="datetime-local"
                  value={newEvent.raid_date}
                  onChange={(e) => setNewEvent({ ...newEvent, raid_date: e.target.value })}
                  className="p-2.5 rounded-lg bg-[#060913] border border-slate-700 text-sm"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition"
                >
                  Termin speichern
                </button>
              </div>
            </form>

            <div className="p-6 rounded-xl bg-[#0b1121] border border-slate-800 space-y-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Inbox className="w-4 h-4 text-cyan-400" /> Bewerbungs-Postfach ({apps.length})
              </h3>
              {apps.length === 0 ? (
                <p className="text-sm text-slate-400">Aktuell keine offenen Bewerbungen.</p>
              ) : (
                <div className="space-y-3">
                  {apps.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 rounded-lg bg-[#060913] border border-slate-800 space-y-1.5"
                    >
                      <div className="flex flex-wrap justify-between items-center gap-2">
                        <span className="font-bold text-white text-sm">
                          {app.applicant_name} ({app.battletag})
                        </span>
                        <span className="text-xs font-mono text-cyan-400">
                          {app.wow_class} • {app.spec_role}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{app.experience}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
