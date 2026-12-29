// TODO: Validate
import type { StoreBackend } from "../storeBackend"
import type { StoreMetadata } from "../storeStock"
import type {
  StoreChannel,
  StoreLanguage,
  StoreShelfTitle,
  StoreStockTitle,
} from "../storeTypes"
import { generateTestTitles } from "./fakeTitles"

// TODO: Validate
/**
 * Return a promise that resolves after the number of milliseconds, so the fake
 * backend responds as slowly as a real server would.
 *
 * TODO: Warning: This docstring was AI generated.
 */
const waitMilliseconds = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds))

// TODO: Validate
/**
 * Return each language code in the stock with its English name and the number
 * of titles that list it.
 *
 * TODO: Warning: This docstring was AI generated.
 */
const countLanguages = (
  stock: StoreStockTitle[],
  languageCodesOfTitle: (stockTitle: StoreStockTitle) => string[],
): StoreLanguage[] => {
  const languageCodeToTitleCount = new Map<string, number>()
  for (const stockTitle of stock) {
    for (const languageCode of new Set(languageCodesOfTitle(stockTitle))) {
      languageCodeToTitleCount.set(
        languageCode,
        (languageCodeToTitleCount.get(languageCode) ?? 0) + 1,
      )
    }
  }
  const englishLanguageNames = new Intl.DisplayNames(["en"], {
    type: "language",
  })
  return [...languageCodeToTitleCount].map(([languageCode, titleCount]) => ({
    code: languageCode,
    name: englishLanguageNames.of(languageCode) ?? null,
    title_count: titleCount,
  }))
}

// TODO: Validate
/**
 * Return the fake title as a real server returns it for a 3D store, with the
 * chosen metadata and one URL per image.
 *
 * TODO: Warning: This docstring was AI generated.
 */
const shelfTitle = (
  stockTitle: StoreStockTitle,
  metadata: StoreMetadata,
): StoreShelfTitle => {
  const information = stockTitle[metadata] ?? stockTitle.tmdb
  return {
    id: stockTitle.id,
    tmdb_title_id: stockTitle.tmdb_title_id ?? null,
    name: information.name,
    year: information.year,
    media_type: information.media_type,
    languages: information.languages,
    genres: information.genres,
    image_url: information.thumbnail?.urls.w154 ?? null,
    logo_url: information.logo?.urls.w154 ?? null,
    is_poster: information.is_poster,
    tmdb_score: stockTitle.tmdb_score,
    tmdb_popularity: stockTitle.tmdb_popularity,
    imdb_score: stockTitle.imdb_score,
    imdb_popularity_rank: stockTitle.imdb_popularity_rank,
    original_language: stockTitle.original_language,
    subtitle_languages: stockTitle.subtitle_languages,
    season_count: stockTitle.season_count,
    episode_count: stockTitle.episode_count,
    release_date: stockTitle.release_date,
    trailer_url: stockTitle.trailer_url ?? null,
  }
}

// TODO: Validate
/**
 * Return a video store backend that serves made up data from memory, and a
 * function that downloads its stock.
 *
 * The same title count and seed always produce the same store. Channels are
 * kept in memory and are lost when the page reloads.
 *
 * TODO: Warning: This docstring was AI generated.
 */
export const createTestBackend = ({
  titleCount,
  seed,
  responseDelayMilliseconds,
}: {
  titleCount: number
  seed: number
  responseDelayMilliseconds: number
}) => {
  const { stock, titleIdToDetail } = generateTestTitles({ titleCount, seed })
  const ownedChannels: StoreChannel[] = []
  const channelIdToTitleIds = new Map<string, string[]>()

  const backend: StoreBackend = {
    // TODO: Validate
    fetchTitleDetails: async (titleIds) => {
      await waitMilliseconds(responseDelayMilliseconds)
      return titleIds.flatMap((titleId) => {
        const detail = titleIdToDetail.get(titleId)
        return detail ? [detail] : []
      })
    },
    // TODO: Validate
    fetchOriginalLanguages: async () =>
      countLanguages(stock, (stockTitle) =>
        stockTitle.original_language === null
          ? []
          : [stockTitle.original_language],
      ),
    // TODO: Validate
    fetchSpokenLanguages: async () =>
      countLanguages(stock, (stockTitle) => stockTitle.tmdb.languages),
    // TODO: Validate
    fetchSubtitleLanguages: async () =>
      countLanguages(stock, (stockTitle) => stockTitle.subtitle_languages),
    // TODO: Validate
    storeImageUrl: (image, size) =>
      typeof image === "string" ? image : (image?.urls[size] ?? null),
    // TODO: Validate
    channelsAvailable: () => true,
    // TODO: Validate
    fetchOwnedChannels: async () => {
      await waitMilliseconds(responseDelayMilliseconds)
      return [...ownedChannels]
    },
    // TODO: Validate
    createPrivateChannel: async (name) => {
      await waitMilliseconds(responseDelayMilliseconds)
      const channel = { id: `fake-channel-${ownedChannels.length + 1}`, name }
      ownedChannels.push(channel)
      channelIdToTitleIds.set(channel.id, [])
      return channel
    },
    // TODO: Validate
    addChannelTitle: async (channelId, titleId) => {
      await waitMilliseconds(responseDelayMilliseconds)
      channelIdToTitleIds.get(channelId)?.push(titleId)
    },
    // TODO: Validate
    onChannelsChanged: () => {},
  }

  // TODO: Validate
  const fetchStock = async (metadata: StoreMetadata) => {
    await waitMilliseconds(responseDelayMilliseconds)
    return stock.map((stockTitle) => shelfTitle(stockTitle, metadata))
  }

  return { backend, fetchStock }
}
