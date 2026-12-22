// Data anime: Jikan (MyAnimeList) sebagai sumber utama, AniList sebagai
// cadangan otomatis kalau Jikan timeout/gagal. Bentuk respons cadangan
// disamakan dengan Jikan (mal_id, title, images.webp.image_url, dst.)
// supaya komponen yang ada tidak perlu diubah.

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.jikan.moe/v4"
const ANILIST_URL = "https://graphql.anilist.co"

const JIKAN_TIMEOUT_MS = 3000
const ANILIST_TIMEOUT_MS = 6000

const SEASONS = ["WINTER", "SPRING", "SUMMER", "FALL"]

export const seasonOf = (date = new Date()) => {
    const month = date.getMonth() + 1
    if (month === 12) return { season: "WINTER", seasonYear: date.getFullYear() + 1 }
    if (month <= 2) return { season: "WINTER", seasonYear: date.getFullYear() }
    if (month <= 5) return { season: "SPRING", seasonYear: date.getFullYear() }
    if (month <= 8) return { season: "SUMMER", seasonYear: date.getFullYear() }
    return { season: "FALL", seasonYear: date.getFullYear() }
}

export const nextSeasonOf = (date = new Date()) => {
    const { season, seasonYear } = seasonOf(date)
    const idx = SEASONS.indexOf(season)
    return idx === SEASONS.length - 1
        ? { season: SEASONS[0], seasonYear: seasonYear + 1 }
        : { season: SEASONS[idx + 1], seasonYear }
}

const stripHtml = (text) =>
    (text || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim()

export const mapAnilistMedia = (media) => {
    if (!media) return null
    const image = media.coverImage?.extraLarge || media.coverImage?.large || ""
    const rated = (media.rankings || []).find((r) => r.type === "RATED")
    return {
        mal_id: media.idMal || media.id,
        title: media.title?.english || media.title?.romaji || "",
        images: {
            webp: { image_url: image },
            jpg: { image_url: image },
        },
        episodes: media.episodes ?? "?",
        season: (media.season || "").toLowerCase(),
        year: media.seasonYear || null,
        score: media.averageScore ? media.averageScore / 10 : null,
        rank: rated?.rank ?? null,
        duration: media.duration ? `${media.duration} min per ep` : "?",
        synopsis: stripHtml(media.description),
    }
}

const MEDIA_FIELDS = `
    id idMal
    title { romaji english }
    coverImage { extraLarge large }
    episodes season seasonYear averageScore duration description(asHtml: false)
    rankings { rank type }
`

const anilistQuery = async (query, variables) => {
    const response = await fetch(ANILIST_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(ANILIST_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const json = await response.json()
    return json?.data || null
}

const anilistList = async (variables) => {
    try {
        const data = await anilistQuery(
            `query ($page: Int, $perPage: Int, $sort: [MediaSort], $season: MediaSeason, $seasonYear: Int, $search: String) {
                Page(page: $page, perPage: $perPage) {
                    pageInfo { currentPage lastPage hasNextPage }
                    media(type: ANIME, sort: $sort, season: $season, seasonYear: $seasonYear, search: $search, isAdult: false) {
                        ${MEDIA_FIELDS}
                    }
                }
            }`,
            variables
        )
        const page = data?.Page
        if (!page?.media?.length) return null
        return {
            data: page.media.map(mapAnilistMedia),
            pagination: {
                current_page: page.pageInfo?.currentPage || 1,
                last_visible_page: page.pageInfo?.lastPage || 1,
                has_next_page: Boolean(page.pageInfo?.hasNextPage),
            },
        }
    } catch {
        return null
    }
}

const anilistFallback = async (resource, query) => {
    const params = new URLSearchParams(query || "")
    const page = Number(params.get("page")) || 1
    const perPage = Number(params.get("limit")) || 25

    if (resource === "top/anime") {
        return anilistList({ page, perPage, sort: ["SCORE_DESC"] })
    }
    if (resource === "seasons/now") {
        return anilistList({ page, perPage, sort: ["POPULARITY_DESC"], ...seasonOf() })
    }
    if (resource === "seasons/upcoming") {
        return anilistList({ page, perPage, sort: ["POPULARITY_DESC"], ...nextSeasonOf() })
    }
    if (resource === "anime" && params.get("q")) {
        return anilistList({ page, perPage, sort: ["SEARCH_MATCH"], search: params.get("q") })
    }
    const detail = resource.match(/^anime\/(\d+)$/)
    if (detail) {
        try {
            const data = await anilistQuery(
                `query ($idMal: Int) { Media(idMal: $idMal, type: ANIME) { ${MEDIA_FIELDS} } }`,
                { idMal: Number(detail[1]) }
            )
            const mapped = mapAnilistMedia(data?.Media)
            return mapped ? { data: mapped } : null
        } catch {
            return null
        }
    }
    return null
}

export const getAnimeResponse = async (resource, query) => {
    try {
        const response = await fetch(`${BASE_URL}/${resource}${query ? `?${query}` : ""}`, {
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(JIKAN_TIMEOUT_MS),
        })
        if (response.ok) {
            const json = await response.json()
            const hasData = Array.isArray(json?.data) ? json.data.length > 0 : Boolean(json?.data)
            if (hasData) return json
        }
    } catch {
        // Jikan timeout/gagal -> lanjut ke cadangan AniList di bawah.
    }
    const fallback = await anilistFallback(resource, query)
    if (fallback) return fallback
    return resource.match(/^anime\/\d+$/) ? { data: null } : { data: [] }
}

export const getAnimeNestedResponse = async (resource, queryOrProperty) => {
    const isQuery = typeof queryOrProperty === "string" && queryOrProperty.includes("=")
    const response = await getAnimeResponse(resource, isQuery ? queryOrProperty : undefined)
    const property = isQuery ? "entry" : queryOrProperty
    const data = (response.data || []).flatMap(item => item[property] || [])
    return { data, pagination: response.pagination }
}

export const reproduce = (data, gap = 5) => {
    const first = ~~(Math.random() * (data.length - gap) + 1)
    const last = first + gap
    return { data: data.slice(first, last) }
}
