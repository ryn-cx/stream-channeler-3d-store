// TODO: Validate
import type { StoreTitle } from "./caseTexture"
import type { StoreShelfTitle, StoreStockTitle } from "./storeTypes"

export type StoreStock = StoreStockTitle[]

export type StoreShelf = StoreShelfTitle[]

export type StoreMetadata = "tmdb" | "source"

// TODO: Validate
/**
 * Return the stock as store titles, taking names, years, media types,
 * languages, images, and genres from the source or TMDB as chosen, falling back
 * to TMDB.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const pickStock = (
  stock: StoreStock,
  metadata: StoreMetadata,
): StoreTitle[] =>
  stock.map((title) => {
    const information = title[metadata] ?? title.tmdb
    return {
      id: title.id,
      tmdbTitleId: title.tmdb_title_id,
      name: information.name || "Untitled",
      year: information.year,
      tmdbScore: title.tmdb_score,
      tmdbPopularity: title.tmdb_popularity,
      imdbId: title.imdb_id,
      imdbScore: title.imdb_score,
      imdbPopularityRank: title.imdb_popularity_rank,
      mediaType: information.media_type,
      originalLanguage: title.original_language,
      languages: information.languages,
      subtitleLanguages: title.subtitle_languages,
      image: information.thumbnail ?? null,
      logo: information.logo ?? null,
      isPoster: information.is_poster,
      genres: information.genres,
      episodeCount: title.episode_count,
      seasonCount: title.season_count,
      releaseDate: title.release_date,
      trailerUrl: title.trailer_url,
    }
  })

// TODO: Validate
/**
 * Return the titles downloaded for a 3D store as store titles.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const shelfStoreTitles = (shelf: StoreShelf): StoreTitle[] =>
  shelf.map((title) => ({
    id: title.id,
    tmdbTitleId: title.tmdb_title_id,
    name: title.name || "Untitled",
    year: title.year,
    tmdbScore: title.tmdb_score,
    tmdbPopularity: title.tmdb_popularity,
    // The case viewer reads the IMDb id from the title's details.
    imdbId: null,
    imdbScore: title.imdb_score,
    imdbPopularityRank: title.imdb_popularity_rank,
    mediaType: title.media_type,
    originalLanguage: title.original_language,
    languages: title.languages,
    subtitleLanguages: title.subtitle_languages,
    image: title.image_url,
    logo: title.logo_url,
    isPoster: title.is_poster,
    genres: title.genres,
    episodeCount: title.episode_count,
    seasonCount: title.season_count,
    releaseDate: title.release_date,
    trailerUrl: title.trailer_url,
  }))
