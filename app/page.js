'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { tmdb } from '../lib/tmdb';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import MovieRow from '../components/MovieRow';
import Footer from '../components/Footer';
import { useApp } from '../context/AppContext';

export default function Home() {
  const router = useRouter();
  const [genres, setGenres] = useState({});
  const [rows, setRows] = useState({});
  const [hero, setHero] = useState(null);
  const [search, setSearch] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [allFlat, setAllFlat] = useState([]);
  const { progress } = useApp();

  useEffect(() => {
    tmdb.genres()
      .then((response) => {
        const map = {};
        response.genres?.forEach((genre) => { map[genre.id] = genre.name; });
        setGenres(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;

    async function loadHome() {
      setLoading(true);
      setLoadError('');
      try {
        const [trending, popular, top, upcoming, now] = await Promise.all([
          tmdb.trending(),
          tmdb.popular(),
          tmdb.topRated(),
          tmdb.upcoming(),
          tmdb.nowPlaying(),
        ]);

        if (!active) return;
        const trendingMovies = trending.results || [];
        const popularMovies = popular.results || [];

        setRows({
          trending: trendingMovies,
          popular: popularMovies,
          topRated: top.results || [],
          upcoming: upcoming.results || [],
          nowPlaying: now.results || [],
        });
        setHero(trendingMovies[0] || popularMovies[0] || null);
        setAllFlat([...trendingMovies, ...popularMovies].filter((movie, index, all) =>
          all.findIndex((item) => item.id === movie.id) === index
        ));
      } catch (error) {
        if (active) setLoadError('Could not load movie discovery. Check your TMDB API key and connection, then refresh.');
        console.error('[PhantomBox] Home data failed:', error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHome();
    return () => { active = false; };
  }, []);

  function handlePlay(movie) {
    if (movie?.id) router.push(`/movie/${movie.id}`);
  }

  function handleSearch(value) {
    setSearch(value);
    const query = value.trim();
    if (query.length >= 2) router.replace(`/search?q=${encodeURIComponent(query)}`);
  }

  const continueMovies = Object.entries(progress)
    .filter(([_, item]) => item.pct > 0 && item.pct < 95)
    .map(([id, item]) => item.meta || allFlat.find((movie) => String(movie.id) === id) || { id, title: `Movie ${id}` })
    .slice(0, 12);

  return (
    <div className="min-h-screen">
      <Navbar searchValue={search} onSearch={handleSearch} genres={genres} />
      {hero ? (
        <Hero movie={hero} onPlay={handlePlay} onInfo={handlePlay} />
      ) : (
        <div className="flex min-h-[55vh] items-center justify-center px-5 pt-20 text-center">
          <div>
            <p className="text-sm text-zinc-400">{loading ? 'Loading PhantomBox…' : loadError || 'No titles are available right now.'}</p>
            {!loading && <button onClick={() => window.location.reload()} className="mt-4 rounded-full bg-white px-5 py-2 text-sm font-bold text-black">Retry</button>}
          </div>
        </div>
      )}

      {continueMovies.length > 0 && (
        <section className="mb-8">
          <div className="mb-3 flex justify-between px-4 md:px-10">
            <h2 className="font-display text-[18px] font-semibold">Continue Watching</h2>
            <a href="/history" className="text-xs text-zinc-400">See all</a>
          </div>
          <div className="row-scroll flex gap-3 overflow-x-auto px-4 pb-3 md:px-10">
            {continueMovies.map((movie) => (
              <button key={movie.id} onClick={() => handlePlay(movie)} className="movie-card w-[148px] shrink-0 overflow-hidden rounded-xl bg-zinc-900 text-left md:w-[184px]">
                <img
                  src={movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : 'https://via.placeholder.com/500x750/12121a/71717a?text=No+Image'}
                  alt={movie.title || 'Movie poster'}
                  loading="lazy"
                  className="aspect-[2/3] w-full object-cover"
                />
                <span className="block truncate p-2 text-xs">{movie.title || 'Continue watching'}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="pb-10">
        <MovieRow title="Trending Now" movies={rows.trending?.slice(0, 12)} href="/trending" onMovieClick={handlePlay} />
        <MovieRow title="Popular on PhantomBox" movies={rows.popular?.slice(0, 12)} href="/browse" onMovieClick={handlePlay} />
        <MovieRow title="Top Rated" movies={rows.topRated?.slice(0, 12)} href="/top-rated" onMovieClick={handlePlay} />
        <MovieRow title="Now Playing" movies={rows.nowPlaying?.slice(0, 12)} href="/now-playing" onMovieClick={handlePlay} />
        <MovieRow title="Upcoming" movies={rows.upcoming?.slice(0, 12)} href="/upcoming" onMovieClick={handlePlay} />
      </div>

      <Footer />
    </div>
  );
}
