'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';

export default function FreeCinemaPage() {
  const [films, setFilms] = useState([]);
  const [query, setQuery] = useState('');
  const [activeFilm, setActiveFilm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFilms = useCallback(async (search = '') => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      const response = await fetch(`/api/free-films?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load free films.');
      setFilms(data.films || []);
    } catch (err) {
      setError(err.message || 'Could not load the catalogue.');
      setFilms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadFilms(); }, [loadFilms]);

  async function handleSearch(event) {
    event.preventDefault();
    setActiveFilm(null);
    await loadFilms(query);
  }

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-24 md:px-10">
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-emerald-300">PHANTOMBOX 4.0 · ZERO-COST WATCHING</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight md:text-6xl">Free Cinema<span className="text-emerald-300">.</span></h1>
          <p className="mt-4 text-sm leading-7 text-zinc-300 md:text-base">
            Watch full-length films that are marked Public Domain or CC0. No subscription and no trailer-only buttons.
          </p>
        </div>

        <div className="mt-7 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-4">
          <p className="text-sm font-bold text-emerald-200">Free to watch · Full-length playback</p>
          <p className="mt-1 text-xs leading-6 text-zinc-300">
            These titles come from Internet Archive. PhantomBox checks each item’s metadata for a Public Domain Mark 1.0 or CC0 1.0 rights statement and only lists items with an MP4 file. Rights metadata is supplied with each archived item and is not an independent legal review.
          </p>
        </div>

        <form onSubmit={handleSearch} className="mt-7 flex flex-col gap-3 sm:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search free public-domain films…"
            className="min-h-12 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm outline-none focus:border-emerald-300"
          />
          <button className="min-h-12 rounded-xl bg-emerald-300 px-6 font-black text-black hover:bg-emerald-200">SEARCH FILMS</button>
        </form>

        {activeFilm && (
          <section className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-black">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-zinc-950 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{activeFilm.title}</p>
                <p className="text-[10px] text-emerald-300">{activeFilm.licenseLabel} · Full film</p>
              </div>
              <button onClick={() => setActiveFilm(null)} className="h-9 w-9 shrink-0 rounded-full bg-white text-xl font-bold text-black" aria-label="Close player">×</button>
            </div>
            <video
              key={activeFilm.identifier}
              src={activeFilm.streamUrl}
              controls
              autoPlay
              playsInline
              preload="metadata"
              className="mx-auto aspect-video max-h-[75vh] w-full bg-black"
              onError={() => setError('This archive file could not be played in your browser. Choose another film or open the item page.')}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <p className="text-xs text-zinc-400">Video hosted by Internet Archive.</p>
              <a href={activeFilm.archiveUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-emerald-300 hover:text-emerald-200">Archive details ↗</a>
            </div>
          </section>
        )}

        <div className="mt-9 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Watch for free</h2>
            <p className="mt-1 text-xs text-zinc-500">{films.length} verified catalogue result{films.length === 1 ? '' : 's'} in this search</p>
          </div>
          <button onClick={() => loadFilms(query)} className="text-xs font-bold text-zinc-300 hover:text-white">↻ Refresh</button>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 12 }).map((_, index) => <div key={index} className="aspect-[2/3] animate-pulse rounded-xl bg-white/5" />)}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-200">
            {error}
            <button onClick={() => loadFilms(query)} className="ml-3 font-bold underline">Try again</button>
          </div>
        ) : films.length === 0 ? (
          <p className="mt-6 rounded-xl border border-white/10 bg-white/[0.04] p-6 text-sm text-zinc-400">
            No matching public-domain MP4 films were returned. Try another search or refresh the catalogue.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {films.map((film) => (
              <article key={film.identifier} className="overflow-hidden rounded-xl border border-white/10 bg-zinc-950">
                <button onClick={() => { setError(''); setActiveFilm(film); }} className="group block w-full text-left">
                  <div className="relative aspect-[2/3] overflow-hidden bg-zinc-900">
                    <img src={film.poster} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" onError={(event) => { event.currentTarget.style.display = 'none'; }} />
                    <div className="absolute inset-0 grid place-items-center bg-black/10 opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                      <span className="rounded-full bg-emerald-300 px-4 py-2 text-sm font-black text-black">▶ PLAY FULL FILM</span>
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-2 text-xs font-bold">{film.title}</h3>
                    <p className="mt-1 text-[10px] text-zinc-500">{film.year || 'Year unavailable'}</p>
                    <span className="mt-2 inline-flex rounded-full bg-emerald-400/10 px-2 py-1 text-[9px] font-bold text-emerald-300">{film.licenseLabel}</span>
                  </div>
                </button>
                <a href={film.archiveUrl} target="_blank" rel="noopener noreferrer" className="block border-t border-white/10 px-3 py-2 text-[10px] text-zinc-400 hover:text-white">Source & rights ↗</a>
              </article>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
