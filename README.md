# PhantomBox 4.0

PhantomBox is a movie-discovery interface with free-provider discovery and support for playing full-length video files that you own or are licensed to host.

## What changed in 4.0

- The main Play action now opens the movie's watch page instead of silently opening only a trailer.
- Movie pages check TMDB watch availability for Nigeria and show providers classified as Free or With Ads.
- PhantomBox no longer pretends that an unrelated embed host or a trailer is the full movie.
- The in-app player can stream a licensed MP4 file placed in `public/films/`.
- Watch progress is saved locally for files played inside PhantomBox.
- The My List button on a movie page now uses the app's saved-list context.
- Clear error states are shown when TMDB data cannot load.

## Setup

1. Install dependencies with `npm install`.
2. Create `.env.local` and add your TMDB API key:

   ```env
   TMDB_API_KEY=your_tmdb_api_key
   ```

   The server also accepts an existing `VITE_TMDB_API_KEY` variable. The key is used server-side and is not sent to the browser.

3. Run locally with `npm run dev`, or deploy the repository to Vercel.

## Add a movie you are allowed to host

Place a full-length MP4 that you own or have permission to distribute at:

`public/films/<TMDB_MOVIE_ID>.mp4`

For example, a file for TMDB movie ID `550` must be named `public/films/550.mp4`.

The detail page checks for that file and displays an in-app player when it exists. Do not upload copyrighted films unless you hold the necessary rights.

## Streaming availability

TMDB provides metadata and regional provider availability; it does not provide full movie video files. PhantomBox uses the Nigeria (`NG`) watch-provider data and links users to the relevant official availability page. Free and ad-supported options are shown when TMDB reports them. Availability can change and providers may require an account.

## Ads and content blockers

The app warns users that a reputable browser content blocker may reduce intrusive pop-ups on unfamiliar sites. Some ad-supported services require their ads to play, so blockers can prevent playback.

## Build

```bash
npm run build
```

Made by Phantom.
