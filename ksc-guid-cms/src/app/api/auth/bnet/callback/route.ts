import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface BnetCharacter {
  name: string;
  id: number;
  realm: { name: string | { de_DE?: string; en_GB?: string }; slug: string };
  playable_class: { name: string | { de_DE?: string; en_GB?: string } };
  level?: number;
}

const TARGET_GUILD_NAME = 'karazhan schach club';
const OFFICER_RANKS = new Set([0, 1]); // 0 = GM, 1 = Offizier

function localizedName(
  val: string | { de_DE?: string; en_GB?: string } | undefined,
  fallback = ''
): string {
  if (!val) return fallback;
  if (typeof val === 'string') return val;
  return val.de_DE || val.en_GB || fallback;
}

function normalizeCharName(name: string): string {
  return String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

async function getAppAccessToken(
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  try {
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const res = await fetch('https://oauth.battle.net/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.access_token || null;
  } catch {
    return null;
  }
}

async function checkGuildRosterOfficerRank(
  userAccessToken: string,
  clientId: string,
  clientSecret: string,
  realmSlug: string,
  guildSlug: string,
  charName: string
): Promise<boolean> {
  if (!realmSlug || !guildSlug || !charName) return false;
  const rosterUrl = `https://eu.api.blizzard.com/data/wow/guild/${encodeURIComponent(
    realmSlug.toLowerCase()
  )}/${encodeURIComponent(guildSlug.toLowerCase())}/roster?namespace=profile-eu&locale=de_DE`;

  let rosterData: any = null;

  const userRes = await fetch(rosterUrl, {
    headers: { Authorization: `Bearer ${userAccessToken}` },
    cache: 'no-store',
  });

  if (userRes.ok) {
    rosterData = await userRes.json();
  } else {
    const appToken = await getAppAccessToken(clientId, clientSecret);
    if (appToken) {
      const appRes = await fetch(rosterUrl, {
        headers: { Authorization: `Bearer ${appToken}` },
        cache: 'no-store',
      });
      if (appRes.ok) {
        rosterData = await appRes.json();
      } else {
        console.log('[BNET_GUILD_ROSTER_STATUS]', {
          userStatus: userRes.status,
          appStatus: appRes.status,
        });
      }
    }
  }

  const members = Array.isArray(rosterData?.members) ? rosterData.members : [];
  const targetNorm = normalizeCharName(charName);

  const matchedMember = members.find(
    (m: any) => normalizeCharName(m?.character?.name) === targetNorm
  );

  if (matchedMember) {
    console.log('[BNET_GUILD_MEMBER_RANK]', {
      char: charName,
      rank: matchedMember.rank,
      guild: rosterData?.guild?.name,
    });
    const rankNum =
      typeof matchedMember.rank === 'number'
        ? matchedMember.rank
        : Number(matchedMember.rank);
    return !Number.isNaN(rankNum) && OFFICER_RANKS.has(rankNum);
  }

  return false;
}

async function checkCharacterGuildOfficer(
  userAccessToken: string,
  clientId: string,
  clientSecret: string,
  realmSlug: string,
  charName: string
): Promise<boolean> {
  if (!realmSlug || !charName) return false;
  const encodedRealm = encodeURIComponent(realmSlug.toLowerCase());
  const encodedChar = encodeURIComponent(charName.toLowerCase());
  const headers = { Authorization: `Bearer ${userAccessToken}` };

  try {
    const charUrl = `https://eu.api.blizzard.com/profile/wow/character/${encodedRealm}/${encodedChar}?namespace=profile-eu&locale=de_DE`;
    const charRes = await fetch(charUrl, { headers, cache: 'no-store' });

    if (charRes.ok) {
      const charProfile = await charRes.json();
      const guildObj = charProfile?.guild;
      const guildName = String(guildObj?.name || '').trim().toLowerCase();

      if (guildName === TARGET_GUILD_NAME) {
        const gRealmSlug = guildObj?.realm?.slug || realmSlug;
        const gSlug = guildObj?.slug || 'karazhan-schach-club';
        return await checkGuildRosterOfficerRank(
          userAccessToken,
          clientId,
          clientSecret,
          gRealmSlug,
          gSlug,
          charName
        );
      }
    }

    return false;
  } catch (err) {
    console.log('[BNET_GUILD_CHECK_ERR]', {
      char: `${charName}-${realmSlug}`,
      error: String(err),
    });
    return false;
  }
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const savedState = req.cookies.get('bnet_oauth_state')?.value;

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
      const tokenErrText = await tokenRes.text().catch(() => '');
      dashboardUrl.searchParams.set(
        'bnet_error',
        `Token-Austausch fehlgeschlagen (${tokenRes.status}): ${tokenErrText.slice(0, 120)}`
      );
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const tokenData = await tokenRes.json();
    const accessToken: string = tokenData.access_token;

    const userInfoRes = await fetch('https://eu.api.blizzard.com/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const userInfoRaw = await userInfoRes.text().catch(() => '');
    let userInfo: any = {};
    try {
      userInfo = userInfoRaw ? JSON.parse(userInfoRaw) : {};
    } catch {
      userInfo = {};
    }

    const battleTag: string | undefined = userInfo.battle_tag;

    const [retailRes, foreverRes] = await Promise.all([
      fetch(
        'https://eu.api.blizzard.com/profile/user/wow?namespace=profile-eu&locale=de_DE',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      ),
      fetch(
        'https://eu.api.blizzard.com/profile/user/wow?namespace=profile-forever-eu&locale=de_DE',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      ).catch(() => null),
    ]);

    const parsedChars: Array<{
      n: string;
      r: string;
      slug: string;
      c: string;
      l: number;
      v: 'Retail' | 'Forever';
    }> = [];
    let wowFallbackId = '';

    if (retailRes.ok) {
      const retailData = await retailRes.json();
      const firstAccount = Array.isArray(retailData.wow_accounts)
        ? retailData.wow_accounts[0]
        : undefined;
      const firstChar = firstAccount?.characters?.[0];
      wowFallbackId = String(firstAccount?.id || firstChar?.id || '');

      for (const acc of retailData.wow_accounts || []) {
        for (const c of (acc.characters || []) as BnetCharacter[]) {
          parsedChars.push({
            n: c.name,
            r: localizedName(c.realm?.name, c.realm?.slug || 'Blackmoore'),
            slug: c.realm?.slug || 'blackmoore',
            c: localizedName(c.playable_class?.name, 'Magier'),
            l: c.level || 0,
            v: 'Retail',
          });
        }
      }
    }

    if (foreverRes && foreverRes.ok) {
      const foreverData = await foreverRes.json();
      if (!wowFallbackId) {
        const firstAccount = Array.isArray(foreverData.wow_accounts)
          ? foreverData.wow_accounts[0]
          : undefined;
        const firstChar = firstAccount?.characters?.[0];
        wowFallbackId = String(firstAccount?.id || firstChar?.id || '');
      }

      for (const acc of foreverData.wow_accounts || []) {
        for (const c of (acc.characters || []) as any[]) {
          parsedChars.push({
            n: c.name,
            r: localizedName(c.realm?.name, c.realm?.slug || c.surname || 'Forever'),
            slug: c.realm?.slug || 'forever',
            c: localizedName(c.playable_class?.name, 'Magier'),
            l: c.level || 0,
            v: 'Forever',
          });
        }
      }
    }

    const retailCandidates = parsedChars
      .filter((ch) => ch.v === 'Retail')
      .sort((a, b) => b.l - a.l)
      .slice(0, 20);

    let hasGuildOfficerRank = false;
    for (const ch of retailCandidates) {
      const isOfficerChar = await checkCharacterGuildOfficer(
        accessToken,
        clientId,
        clientSecret,
        ch.slug,
        ch.n
      );
      if (isOfficerChar) {
        hasGuildOfficerRank = true;
        break;
      }
    }

    parsedChars.sort((a, b) => b.l - a.l);

    const rawId = userInfo.sub || battleTag || (wowFallbackId ? `wow_${wowFallbackId}` : '');
    const bnetSub: string = String(rawId).replace(/[^a-zA-Z0-9_-]/g, '_');

    const cookieChars = parsedChars.map(({ n, r, c, l, v }) => ({ n, r, c, l, v }));
    const compactChars: typeof cookieChars = [];
    for (const ch of cookieChars) {
      const candidate = [...compactChars, ch];
      if (encodeURIComponent(JSON.stringify(candidate)).length > 3400) break;
      compactChars.push(ch);
    }

    if (!bnetSub) {
      dashboardUrl.searchParams.set(
        'bnet_error',
        `userinfo Status ${userInfoRes.status} (ok=${userInfoRes.ok}) ohne sub/battle_tag; Fallback fehlgeschlagen. Body: ${userInfoRaw.slice(0, 120)}`
      );
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      dashboardUrl.searchParams.set(
        'bnet_error',
        'NEXT_PUBLIC_SUPABASE_URL oder SUPABASE_SERVICE_ROLE_KEY fehlt in Vercel.'
      );
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const syntheticEmail = `bnet_${bnetSub}@ksc.local`;

    const { data: createdData, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: syntheticEmail,
        email_confirm: true,
        user_metadata: {
          username: battleTag || bnetSub,
          battletag: battleTag || '',
        },
      });

    if (
      createError &&
      !createError.message.toLowerCase().includes('already') &&
      !createError.message.toLowerCase().includes('exists')
    ) {
      dashboardUrl.searchParams.set(
        'bnet_error',
        `Supabase User-Fehler: ${createError.message}`
      );
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const { data: linkData, error: linkError } =
      await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: syntheticEmail,
      });

    const emailOtp = linkData?.properties?.email_otp;
    if (linkError || !emailOtp) {
      dashboardUrl.searchParams.set(
        'bnet_error',
        linkError?.message || 'Kein Login-OTP von Supabase erhalten.'
      );
      return NextResponse.redirect(dashboardUrl.toString());
    }

    const userId = createdData?.user?.id || linkData?.user?.id;

    if (userId) {
      const { data: existingProfile, error: readProfileError } = await supabaseAdmin
        .from('profiles')
        .select('username, role')
        .eq('id', userId)
        .maybeSingle();

      if (readProfileError) {
        dashboardUrl.searchParams.set(
          'bnet_error',
          `Profil-Abfrage fehlgeschlagen: ${readProfileError.message}`
        );
        return NextResponse.redirect(dashboardUrl.toString());
      }

      const finalUsername =
        existingProfile?.username && existingProfile.username.trim().length > 0
          ? existingProfile.username
          : battleTag || bnetSub;

      const finalRole =
        existingProfile?.role === 'admin'
          ? 'admin'
          : hasGuildOfficerRank
            ? 'officer'
            : existingProfile?.role === 'officer'
              ? 'officer'
              : 'member';

      const { error: profileError } = await supabaseAdmin.from('profiles').upsert(
        [
          {
            id: userId,
            username: finalUsername,
            battletag: battleTag || null,
            role: finalRole,
          },
        ],
        { onConflict: 'id' }
      );

      if (profileError) {
        dashboardUrl.searchParams.set(
          'bnet_error',
          `Profil-Update fehlgeschlagen: ${profileError.message}`
        );
        return NextResponse.redirect(dashboardUrl.toString());
      }
    }

    dashboardUrl.searchParams.set('bnet_email', syntheticEmail);
    dashboardUrl.searchParams.set('bnet_otp', emailOtp);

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

    res.cookies.set('bnet_chars', JSON.stringify(compactChars), {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 900,
    });

    return res;
  } catch (err: any) {
    dashboardUrl.searchParams.set(
      'bnet_error',
      err?.message || 'Fehler beim Abrufen der Battle.net-Daten.'
    );
    return NextResponse.redirect(dashboardUrl.toString());
  }
}
