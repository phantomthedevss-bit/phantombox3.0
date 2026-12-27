'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import { useApp } from '../../../context/AppContext';

const IMG = {
  poster: 'https://image.tmdb.org/t/p/w500',
  backdrop: 'https://image.tmdb.org/t/p/original',
  placeholder: 'https://via.placeholder.com/500x750/12121a/71717a?text=No+Image',
};

export default function MoviePage() {
  const { id } = useParams();
  const { isSaved, toggleList, updateProgress } = useApp();

  const [movie, setMovie] = useState(null);
  const [watchOptions, setWatchOptions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasLocalMovie, setHasLocalMovie] = useState(false);
  const [playerOpen, setPlayerOpen] = useState(false);
  const lastProgressWrite = useRef(0);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    async function loadMovie() {
      setLoading(true);
      setError('');
      const key = process.env.NEXT_PUBLIC_TMDB_API_KEY;

      if (!key) {
        setError('Movie details are not configured yet. Add NEXT_PUBLIC_TMDB_API_KEY to your deployment environment.');
        setLoading(false);
        return;
      }

      try {
        const url = new URL(`https://api.themoviedb.org/3/movie/${encodeURIComponent(id)}`);
        url.searchParams.set('api_key', key);
        url.searchParams.set('append_to_response', 'watch/providers');

        const response = await fetch(url.toString(), { signal: controller.signal });
        if (!response.ok) throw new Error(response.status === 404 ? 'This title was not found.' : `TMDB returned ${response.status}.`);

        const data = await response.json();
        setMovie(data);
        setWatchOptions(data['watch/providers']?.results?.NG || null);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message || 'Could not load this title. Please try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadMovie();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    fetch(`/films/${encodeURIComponent(id)}.mp4`, { method: 'HEAD', signal: controller.signal })
      .then((response) => setHasLocalMovie(response.ok))
      .catch(() => setHasLocalMovie(false));
    return () => controller.abort();
  }, [id]);

  const freeProviders = [
    ...(watchOptions?.free || []).map((provider) => ({ ...provider, availabilityType: 'free' })),
    ...(watchOptions?.ads || []).map((provider) => ({ ...provider, availabilityType: 'ads' })),
  ].filter((provider, index, all) =>
    all.findIndex((item) => item.provider_id === provider.provider_id) === index
  );

  const watchLink = watchOptions?.link ||
    `https://www.themoviedb.org/movie/${encodeURIComponent(id)}/watch?locale=NG`;

  const poster = movie?.poster_path
    ? `${IMG.poster}${movie.poster_path}`
    : IMG.placeholder;
  const backdrop = movie?.backdrop_path
    ? `${IMG.backdrop}${movie.backdrop_path}`
    : '';

  function saveProgress(event) {
    const video = event.currentTarget;
    if (!video.duration || !Number.isFinite(video.duration)) return;

    const now = Date.now();
    if (now - lastProgressWrite.current < 10000 && video.currentTime < video.duration) return;
    lastProgressWrite.current = now;

    const percentage = Math.min(100, (video.currentTime / video.duration) * 100);
    updateProgress(movie.id, percentage, {
      id: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
    });
  }

  if (loading) {
    return <div className="min-h-screen grid place-items-center bg-[#050507] text-white">Loading movie…</div>;
  }

  if (error || !movie) {
    return (
      <div className="min-h-screen bg-[#050507] text-white grid place-items-center p-6">
        <div className="max-w-lg text-center">
          <h1 className="text-2xl font-bold mb-3">Unable to load movie</h1>
          <p className="text-zinc-400">{error || 'Movie details are unavailable.'}</p>
          <Link href="/" className="inline-block mt-6 rounded-full bg-white text-black px-6 py-3 font-bold">Back home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      <Navbar />
      <section className="relative min-h-[64vh] overflow-hidden pt-20">
        {backdrop && <img src={backdrop} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/70 to-[#050507]/20" />
        <div className="relative z-10 mx-auto flex min-h-[64vh] max-w-7xl items-end gap-6 px-5 py-12 md:px-10">
          <img src={poster} alt={movie.title} className="hidden w-44 rounded-xl border border-white/10 shadow-2xl md:block" />
          <div className="max-w-3xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-violet-300">PHANTOMBOX 4.0 · MOVIE DETAILS</p>
            <h1 className="text-3xl font-black md:text-5xl">{movie.title}</h1>
            <div className="mt-3 flex flex-wrap gap-3 text-sm text-zinc-300">
              <span className="text-emerald-300">{Number(movie.vote_average || 0).toFixed(1)} ★</span>
              <span>{movie.release_date?.slice(0, 4) || 'Release date unavailable'}</span>
              {movie.runtime > 0 && <span>{movie.runtime} min</span>}
            </div>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-zinc-200">{movie.overview || 'No description is available for this title.'}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {hasLocalMovie ? (
                <button onClick={() => setPlayerOpen(true)} className="rounded-full bg-violet-400 px-7 py-3 font-black text-black hover:bg-violet-300">
                  ▶ PLAY FULL MOVIE
                </button>
              ) : (
                <a href={watchLink} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white px-7 py-3 font-black text-black hover:bg-zinc-200">
                  ▶ FIND WHERE TO WATCH
                </a>
              )}
              <button onClick={() => toggleList(movie)} className="rounded-full border border-white/20 bg-white/10 px-6 py-3 font-bold hover:bg-white/15">
                {isSaved(movie.id) ? '✓ In My List' : '+ My List'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-7xl gap-6 px-5 py-8 md:grid-cols-[1fr_330px] md:px-10">
        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <h2 className="text-lg font-bold">Watch this full movie</h2>

          {hasLocalMovie ? (
            <p className="mt-2 text-sm text-emerald-300">A licensed movie file is available on this PhantomBox installation. Press Play Full Movie above to stream it here.</p>
          ) : freeProviders.length > 0 ? (
            <>
              <p className="mt-2 text-sm text-zinc-300">TMDB lists these free or ad-supported options for Nigeria. Open the official availability page to choose a provider and play the full film there.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {freeProviders.map((provider) => (
                  <div key={provider.provider_id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                    {provider.logo_path && <img src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`} alt="" className="h-7 w-7 rounded-md object-cover" />}
                    <span className="text-sm font-semibold">{provider.provider_name}</span>
                    <span className="text-[10px] uppercase tracking-wide text-emerald-300">{provider.availabilityType === 'ads' ? 'With ads' : 'Free'}</span>
                  </div>
                ))}
              </div>
              <a href={watchLink} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex rounded-full bg-emerald-400 px-5 py-3 text-sm font-black text-black hover:bg-emerald-300">
                OPEN FREE WATCH OPTIONS ↗
              </a>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm leading-6 text-zinc-300">
                No free or ad-supported provider is currently listed for this title in Nigeria. PhantomBox does not have the movie file, and TMDB provides availability information—not a video stream.
              </p>
              <a href={watchLink} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex rounded-full border border-white/20 px-5 py-3 text-sm font-bold hover:bg-white/10">
                CHECK OFFICIAL AVAILABILITY ↗
              </a>
            </>
          )}

          <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
            <h3 className="text-sm font-bold text-amber-200">Before you watch</h3>
            <p className="mt-1 text-xs leading-5 text-zinc-300">
              A reputable content blocker from your browser’s official extension store may reduce intrusive pop-ups on unfamiliar websites. Ad-supported services need ads to play, so a blocker can sometimes stop their video player from working. Never install unknown extensions or allow suspicious notifications.
            </p>
          </div>
        </section>

        <aside className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
          <h2 className="font-bold">PhantomBox playback</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Full movies can play inside PhantomBox when you add a video file that you own or are licensed to host at <code className="rounded bg-white/10 px-1">public/films/{id}.mp4</code>.
          </p>
          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Streaming services usually protect their players against embedding. PhantomBox therefore opens their official watch page instead of pretending a trailer or an empty iframe is the movie.
          </p>
          <Link href="/" className="mt-6 inline-block text-sm font-bold text-violet-300 hover:text-violet-200">← Back to home</Link>
        </aside>
      </main>

      {playerOpen && hasLocalMovie && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-black">
          <div className="flex items-center justify-between border-b border-white/10 bg-zinc-950 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{movie.title}</p>
              <p className="text-[10px] text-zinc-500">PHANTOMBOX 4.0 · LOCAL LICENSED STREAM</p>
            </div>
            <button onClick={() => setPlayerOpen(false)} className="ml-4 h-10 w-10 shrink-0 rounded-full bg-white text-xl font-bold text-black" aria-label="Close player">×</button>
          </div>
          <div className="flex flex-1 items-center justify-center bg-black p-2 md:p-6">
            <video
              key={id}
              src={`/films/${encodeURIComponent(id)}.mp4`}
              poster={poster}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onTimeUpdate={saveProgress}
              onEnded={() => updateProgress(movie.id, 100, movie)}
              className="max-h-full w-full max-w-6xl bg-black"
            />
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
