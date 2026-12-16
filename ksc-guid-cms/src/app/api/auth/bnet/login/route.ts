import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const clientId = process.env.BNET_CLIENT_ID;
  const redirectUri =
    process.env.BNET_REDIRECT_URI ||
    `${req.nextUrl.origin}/api/auth/bnet/callback`;

  if (!clientId) {
    return NextResponse.json(
      { error: 'BNET_CLIENT_ID fehlt in den Umgebungsvariablen.' },
      { status: 500 }
    );
  }

  const userId = req.nextUrl.searchParams.get('userId') || '';
  const state = crypto.randomBytes(16).toString('hex');

  const authUrl = new URL('https://oauth.battle.net/authorize');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid wow.profile');
  authUrl.searchParams.set('state', state);

  const res = NextResponse.redirect(authUrl.toString());

  res.cookies.set('bnet_oauth_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  });

  if (userId) {
    res.cookies.set('bnet_link_user_id', userId, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 600,
    });
  }

  return res;
}