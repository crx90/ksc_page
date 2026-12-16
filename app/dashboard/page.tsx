'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function Dashboard() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [chars, setChars] = useState<any[]>([]);
  const [apps, setApps] = useState<any[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newChar, setNewChar] = useState({ name: '', realm: 'Blackmoore', version: 'Retail', wow_class: 'Krieger', spec_role: 'Melee DPS', is_main: false });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser(data.user);
        loadDashboard(data.user.id);
      }
    });
  }, []);

  async function loadDashboard(uid: string) {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', uid).single();
    setProfile(prof);
    const { data: c } = await supabase.from('characters').select('*').eq('user_id', uid);
    setChars(c || []);
    if (prof?.role === 'officer' || prof?.role === 'admin') {
      const { data: a } = await supabase.from('applications').select('*').order('created_at', { ascending: false });
      setApps(a || []);
    }
  }

  async function handleAuth(isSignUp: boolean) {
    const { data, error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    if (error) return alert(error.message);
    if (data.user) {
      if (isSignUp) {
        await supabase.from('profiles').insert([{ id: data.user.id, username: email.split('@')[0] }]);
      }
      setUser(data.user);
      loadDashboard(data.user.id);
    }
  }

  async function addCharacter(e: React.FormEvent) {
    e.preventDefault();
    await supabase.from('characters').insert([{ ...newChar, user_id: user.id }]);
    loadDashboard(user.id);
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
        <div className="w-full max-w-md p-8 rounded-xl bg-[#0d1424] border border-cyan-500/30 space-y-4">
          <h1 className="text-2xl font-bold text-cyan-400">KSC Mitglieder-Login</h1>
          <input type="email" placeholder="E-Mail" className="w-full p-3 rounded bg-slate-900 border border-slate-700" onChange={(e) => setEmail(e.target.value)} />
          <input type="password" placeholder="Passwort" className="w-full p-3 rounded bg-slate-900 border border-slate-700" onChange={(e) => setPassword(e.target.value)} />
          <div className="flex gap-3">
            <button onClick={() => handleAuth(false)} className="flex-1 py-2.5 rounded bg-cyan-500 text-slate-950 font-bold">Login</button>
            <button onClick={() => handleAuth(true)} className="flex-1 py-2.5 rounded border border-cyan-500/50 text-cyan-300">Registrieren</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-cyan-400">Willkommen, {profile?.username} ({profile?.role})</h1>
          <button onClick={() => supabase.auth.signOut().then(() => setUser(null))} className="text-sm text-slate-400 hover:text-white">Logout</button>
        </div>

        {/* Charaktere verwalten */}
        <div className="p-6 rounded-xl bg-[#0d1424] border border-slate-800 space-y-4">
          <h2 className="text-lg font-bold">Meine Retail & Forever Charaktere</h2>
          <form onSubmit={addCharacter} className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input required placeholder="Charaktername" className="p-2 rounded bg-slate-900 border border-slate-700" onChange={(e) => setNewChar({ ...newChar, name: e.target.value })} />
            <select className="p-2 rounded bg-slate-900 border border-slate-700" onChange={(e) => setNewChar({ ...newChar, version: e.target.value })}>
              <option value="Retail">Retail</option>
              <option value="Forever">Forever</option>
            </select>
            <input required placeholder="Klasse" className="p-2 rounded bg-slate-900 border border-slate-700" onChange={(e) => setNewChar({ ...newChar, wow_class: e.target.value })} />
            <select className="p-2 rounded bg-slate-900 border border-slate-700" onChange={(e) => setNewChar({ ...newChar, spec_role: e.target.value })}>
              <option>Tank</option>
              <option>Healer</option>
              <option>Melee DPS</option>
              <option>Ranged DPS</option>
            </select>
            <button type="submit" className="py-2 px-4 rounded bg-cyan-500 text-slate-950 font-bold">Hinzufügen</button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4">
            {chars.map((c) => (
              <div key={c.id} className="p-3 rounded bg-slate-900/80 border border-slate-800 flex justify-between">
                <span><strong>{c.name}</strong> ({c.version}) – {c.wow_class} / {c.spec_role}</span>
                <button onClick={() => supabase.from('characters').delete().eq('id', c.id).then(() => loadDashboard(user.id))} className="text-xs text-red-400">Entfernen</button>
              </div>
            ))}
          </div>
        </div>

        {/* Offiziers-Postfach */}
        {(profile?.role === 'officer' || profile?.role === 'admin') && (
          <div className="p-6 rounded-xl bg-[#0d1424] border border-cyan-500/30 space-y-4">
            <h2 className="text-lg font-bold text-cyan-400">Offiziers-Postfach: Eingegangene Bewerbungen</h2>
            {apps.map((app) => (
              <div key={app.id} className="p-4 rounded bg-slate-900 border border-slate-800">
                <div className="flex justify-between">
                  <span className="font-bold">{app.applicant_name} ({app.battletag})</span>
                  <span className="text-xs text-cyan-400">{app.wow_class} • {app.spec_role}</span>
                </div>
                <p className="text-sm text-slate-400 mt-1">{app.experience}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
