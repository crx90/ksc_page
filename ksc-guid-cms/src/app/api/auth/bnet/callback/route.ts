import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface BnetCharacter {
  name: string;
  id: number;
  realm: { name: string | { de_DE?: string; en_GB?: string }; slug: string };
  playable_class: { name: string | { de_DE?: string; en_GB?: string } };
  level?: number;
}

function localizedName(
  val: string | { de_DE?: string; en_GB?: string } | undefined,
  fallback = ''
): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  return val.de_DE || val.en_GB || fallback;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const savedState = req.cookies.get('bnet_oauth_state')?.value;
  const linkUserId = req.cookies.get('bnet_link_user_id')?.value;

  const dashboardUrl = new URL('/dashboard', req.nextUrl.origin);

  if (!code || !state || !savedState || state !== savedState) {
    dashboardUrl.searchParams.set('bnet_error', 'Ungültiger OAuth-State oder fehlender Code.');
    return NextResponse.redirect(dashboardUrl.toString());
  }

  const clientId = process.env.BNET_CLIENT_ID;
  const clientSecret = process.env.BNET_CLIENT_SECRET;
  const redirectUri =
    process.env.BNET_REDIRECT_URI ||
    `${req.nextUrl.origin}/api/auth/bnet/callback`;

  if (!clientId || !clientSecret) {
    dashboardUrl.searchParams.set('bnet_error', 'BNET_CLIENT_ID oder BNET_CLIENT_SECRET fehlt.');
    return NextResponse.redirect(dashboardUrl.toString());
  }

  try {
    // 1. Access Token von Blizzard holen
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch('https://oauth.battle.net/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      dashboardUrl.searchParams.set('bnet_error', 'Token-Austausch bei Battle.net fehlgeschlagen.');
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const tokenData = await tokenRes.json();
    const accessToken: string = tokenData.access_token;

    // 2. BattleTag über Userinfo abrufen
    const userInfoRes = await fetch('https://eu.api.blizzard.com/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userInfo = userInfoRes.ok ? await userInfoRes.json() : {};
    const battleTag: string | undefined = userInfo.battle_tag;

    // 3. WoW-Charaktere (EU Retail Profile) laden
    const wowRes = await fetch(
      'https://eu.api.blizzard.com/profile/user/wow?namespace=profile-eu&locale=de_DE',
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    const parsedChars: Array<{
      name: string;
      realm: string;
      wow_class: string;
      level: number;
    }> = [];

    if (wowRes.ok) {
      const wowData = await wowRes.json();
      const accounts: Array<{ characters?: BnetCharacter[] }> = wowData.wow_accounts || [];
      for (const acc of accounts) {
        for (const c of acc.characters || []) {
          parsedChars.push({
            name: c.name,
            realm: localizedName(c.realm?.name, c.realm?.slug || 'Blackmoore'),
            wow_class: localizedName(c.playable_class?.name, 'Magier'),
            level: c.level || 0,
          });
        }
      }
    }

    // 4. BattleTag im Supabase-Profil speichern, falls eine User-ID übergeben wurde
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (battleTag && linkUserId && supabaseUrl && serviceRoleKey) {
      const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
      await supabaseAdmin
        .from('profiles')
        .update({ battletag: battleTag })
        .eq('id', linkUserId);
    }

    const res = NextResponse.redirect(dashboardUrl.toString());
    res.cookies.delete('bnet_oauth_state');
    res.cookies.delete('bnet_link_user_id');

    if (battleTag) {
      res.cookies.set('bnet_battletag', battleTag, {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 900,
      });
    }

    res.cookies.set(
      'bnet_chars',
      encodeURIComponent(JSON.stringify(parsedChars.slice(0, 40))),
      {
        httpOnly: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 900,
      }
    );

    return res;
  } catch {
    dashboardUrl.searchParams.set('bnet_error', 'Fehler beim Abrufen der Battle.net-Daten.');
    return NextResponse.redirect(dashboardUrl.toString());
  }
}