import { NextResponse } from 'next/server';

export const revalidate = 3600;

// Internet Archive items use several explicit public-domain declarations.
// The legacy Creative Commons public-domain dedication URL is important:
// many older Prelinger records use it instead of the newer PDM 1.0 URL.
const APPROVED_LICENSES = new Set([
  'https://creativecommons.org/publicdomain/mark/1.0',
  'http://creativecommons.org/publicdomain/mark/1.0',
  'https://creativecommons.org/publicdomain/zero/1.0',
  'http://creativecommons.org/publicdomain/zero/1.0',
  'https://creativecommons.org/licenses/publicdomain',
  'http://creativecommons.org/licenses/publicdomain',
]);

function normalizeLicense(value) {
  if (Array.isArray(value)) value = value[0];
  if (typeof value !== 'string') return '';

  let normalized = value.trim().toLowerCase();
  while (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

function usableMp4(files = []) {
  const candidates = files.filter((file) => {
    const name = String(file.name || '').toLowerCase();
    const isMp4 = name.endsWith('.mp4');
    const isPrivate = file.private === true || file.private === 'true';
    return isMp4 && !isPrivate;
  });

  candidates.sort((a, b) => {
    const aSmall = /512kb|low|small/.test(String(a.name).toLowerCase()) ? 0 : 1;
    const bSmall = /512kb|low|small/.test(String(b.name).toLowerCase()) ? 0 : 1;
    if (aSmall !== bSmall) return aSmall - bSmall;
    return Number(a.size || Number.MAX_SAFE_INTEGER) - Number(b.size || Number.MAX_SAFE_INTEGER);
  });

  return candidates[0] || null;
}

export async function GET(request) {
  const incoming = new URL(request.url);
  const rawQuery = (incoming.searchParams.get('q') || '').trim();
  const safeQuery = rawQuery.replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

  const query = [
    'collection:prelinger',
    'mediatype:movies',
    'licenseurl:http*publicdomain*',
  ];

  if (safeQuery.length >= 2) {
    query.push(`title:"${safeQuery}"`);
  }

  const searchUrl = new URL('https://archive.org/advancedsearch.php');
  searchUrl.searchParams.set('q', query.join(' AND '));
  searchUrl.searchParams.append('fl[]', 'identifier');
  searchUrl.searchParams.append('fl[]', 'title');
  searchUrl.searchParams.append('fl[]', 'year');
  searchUrl.searchParams.append('fl[]', 'licenseurl');
  searchUrl.searchParams.set('rows', '24');
  searchUrl.searchParams.set('page', '1');
  searchUrl.searchParams.set('output', 'json');

  try {
    const searchResponse = await fetch(searchUrl, {
      next: { revalidate: 3600 },
      headers: { Accept: 'application/json' },
    });

    if (!searchResponse.ok) {
      return NextResponse.json({ error: 'The free film catalogue is temporarily unavailable.' }, { status: 502 });
    }

    const searchData = await searchResponse.json();
    const docs = searchData?.response?.docs || [];

    const verified = await Promise.all(docs.map(async (doc) => {
      const identifier = String(doc.identifier || '');
      if (!/^[a-zA-Z0-9._-]+$/.test(identifier)) return null;

      try {
        const metadataResponse = await fetch(
          `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
          { next: { revalidate: 86400 }, headers: { Accept: 'application/json' } }
        );
        if (!metadataResponse.ok) return null;

        const item = await metadataResponse.json();
        const rawLicense = normalizeLicense(item?.metadata?.licenseurl);
        if (!APPROVED_LICENSES.has(rawLicense)) return null;

        const video = usableMp4(item?.files || []);
        if (!video?.name) return null;

        const title = String(item?.metadata?.title || doc.title || identifier).slice(0, 180);
        const year = String(item?.metadata?.year || doc.year || '').slice(0, 4);
        const description = String(item?.metadata?.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 360);

        return {
          identifier,
          title,
          year,
          description,
          license: rawLicense,
          licenseLabel: rawLicense.includes('/zero/')
            ? 'CC0 1.0'
            : rawLicense.includes('/licenses/publicdomain')
              ? 'Public Domain Dedication'
              : 'Public Domain Mark 1.0',
          poster: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
          streamUrl: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(video.name)}`,
          archiveUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
        };
      } catch {
        return null;
      }
    }));

    const films = verified.filter(Boolean);
    return NextResponse.json(
      {
        films,
        total: films.length,
        source: 'Internet Archive',
        rightsFilter: 'Public Domain Mark 1.0 / CC0 1.0 / Public Domain Dedication',
      },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } }
    );
  } catch {
    return NextResponse.json({ error: 'Could not reach the free film catalogue. Try again shortly.' }, { status: 502 });
  }
}
