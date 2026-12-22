const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://api.jikan.moe/v4"

export const getAnimeResponse = async (resource, query) => {
    const response = await fetch(`${BASE_URL}/${resource}${query ? `?${query}` : ""}`)
    const anime = await response.json()
    return anime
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
