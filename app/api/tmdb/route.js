import { NextResponse } from 'next/server';

const ALLOWED_PATHS = [
  /^\/movie\/\d+$/,
  /^\/movie\/(popular|top_rated|upcoming|now_playing)$/,
  /^\/trending\/movie\/week$/,
  /^\/genre\/movie\/list$/,
  /^\/search\/movie$/,
  /^\/discover\/movie$/,
];

export async function GET(request) {
  const incoming = new URL(request.url);
  const path = incoming.searchParams.get('path') || '';

  if (!ALLOWED_PATHS.some((pattern) => pattern.test(path))) {
    return NextResponse.json({ error: 'TMDB endpoint is not allowed.' }, { status: 400 });
  }

  const apiKey = process.env.TMDB_API_KEY ||
    process.env.VITE_TMDB_API_KEY ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'TMDB API key is not configured on the server.' },
      { status: 503 }
    );
  }

  const target = new URL(`https://api.themoviedb.org/3${path}`);
  target.searchParams.set('api_key', apiKey);

  for (const [key, value] of incoming.searchParams.entries()) {
    if (key !== 'path' && key !== 'api_key') target.searchParams.set(key, value);
  }

  try {
    const upstream = await fetch(target.toString(), { next: { revalidate: 1800 } });
    const body = await upstream.text();

    return new Response(body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not reach TMDB. Please try again.' },
      { status: 502 }
    );
  }
}
