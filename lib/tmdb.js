const API_ROUTE = '/api/tmdb';

async function tmdbFetch(path, params = {}) {
  const query = new URLSearchParams({ path, language: 'en-US' });
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });

  const response = await fetch(`${API_ROUTE}?${query.toString()}`);
  if (response.status === 401) throw new Error('TMDB rejected the configured API key.');
  if (response.status === 503) throw new Error('TMDB API key is not configured on the server.');
  if (!response.ok) throw new Error(`TMDB request failed (${response.status}).`);
  return response.json();
}

export const tmdb = {
  genres: () => tmdbFetch('/genre/movie/list'),
  movies: (path, params) => tmdbFetch(path, params),
  movieDetails: (id) => tmdbFetch(`/movie/${encodeURIComponent(id)}`, {
    append_to_response: 'videos,credits,similar,watch/providers',
  }),
  search: (query, page = 1) => tmdbFetch('/search/movie', {
    query,
    page,
    include_adult: false,
  }),
  discover: (options = {}) => {
    const params = {
      page: options.page || 1,
      sort_by: options.sort || 'popularity.desc',
    };
    if (options.genreId) params.with_genres = options.genreId;
    if (options.year) params.primary_release_year = options.year;
    if (options.rating) params['vote_average.gte'] = options.rating;
    return tmdbFetch('/discover/movie', params);
  },
  trending: () => tmdbFetch('/trending/movie/week'),
  topRated: () => tmdbFetch('/movie/top_rated'),
  upcoming: () => tmdbFetch('/movie/upcoming'),
  nowPlaying: () => tmdbFetch('/movie/now_playing'),
  popular: () => tmdbFetch('/movie/popular'),
};
