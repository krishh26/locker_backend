export type GoogleFontCategory = "sans-serif" | "serif" | "display" | "handwriting" | "monospace" | "indic"

export type GoogleFontItem = {
    family: string
    category: GoogleFontCategory
    source: "google"
    weights: number[]
    italic: boolean
    subsets: string[]
}

export type GoogleFontCatalogue = {
    configured: boolean
    items: GoogleFontItem[]
    cached: boolean
    message?: string
}

type Webfont = {
    family?: unknown
    category?: unknown
    variants?: unknown
    subsets?: unknown
}

const CACHE_MS = 24 * 60 * 60 * 1000
const SAFE_FONT_FAMILY = /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/

let cache: { expires: number; items: GoogleFontItem[] } | null = null

export function isSafeFontFamily(value: unknown): value is string {
    return typeof value === "string" && SAFE_FONT_FAMILY.test(value.trim())
}

export function googleFontsConfigured(): boolean {
    return Boolean(process.env.GOOGLE_FONTS_API_KEY && process.env.GOOGLE_FONTS_API_KEY.trim())
}

function categoryOf(value: unknown, subsets: string[]): GoogleFontCategory {
    if (subsets.includes("gujarati") || subsets.includes("devanagari")) return "indic"
    if (value === "serif" || value === "display" || value === "handwriting" || value === "monospace" || value === "sans-serif") {
        return value
    }
    return "sans-serif"
}

function weightsOf(variants: unknown): number[] {
    if (!Array.isArray(variants)) return [400]
    const weights = new Set<number>()
    for (const variant of variants) {
        if (variant === "regular" || variant === "italic") weights.add(400)
        if (typeof variant === "string" && /^\d{3}/.test(variant)) weights.add(Number(variant.slice(0, 3)))
    }
    return [...weights].sort((a, b) => a - b)
}

function italicOf(variants: unknown): boolean {
    return Array.isArray(variants) && variants.some((variant) => typeof variant === "string" && variant.includes("italic"))
}

export function mapGoogleFont(item: Webfont): GoogleFontItem | null {
    if (!isSafeFontFamily(item.family)) return null
    const subsets = Array.isArray(item.subsets) ? item.subsets.filter((subset): subset is string => typeof subset === "string") : []
    return {
        family: item.family.trim(),
        category: categoryOf(item.category, subsets),
        source: "google",
        weights: weightsOf(item.variants),
        italic: italicOf(item.variants),
        subsets,
    }
}

export function filterGoogleFonts(
    items: GoogleFontItem[],
    query: { q?: string; category?: string; subset?: string },
): GoogleFontItem[] {
    const needle = (query.q ?? "").trim().toLowerCase()
    return items.filter((item) => {
        if (query.category && query.category !== "all" && item.category !== query.category) return false
        if (query.subset && !item.subsets.includes(query.subset)) return false
        if (!needle) return true
        return item.family.toLowerCase().includes(needle) || item.subsets.some((subset) => subset.includes(needle))
    }).slice(0, 80)
}

export async function listGoogleFonts(
    query: { q?: string; category?: string; subset?: string } = {},
    fetcher: typeof fetch = fetch,
): Promise<GoogleFontCatalogue> {
    if (!googleFontsConfigured()) {
        return {
            configured: false,
            items: [],
            cached: false,
            message: "GOOGLE_FONTS_API_KEY is not configured. Use the bundled Fontsource catalogue.",
        }
    }
    try {
        if (!cache || cache.expires < Date.now()) {
            const key = process.env.GOOGLE_FONTS_API_KEY as string
            const response = await fetcher(`https://www.googleapis.com/webfonts/v1/webfonts?sort=popularity&key=${encodeURIComponent(key)}`)
            if (!response.ok) {
                return {
                    configured: true,
                    items: cache?.items ? filterGoogleFonts(cache.items, query) : [],
                    cached: Boolean(cache),
                    message: "Google Fonts metadata could not be loaded.",
                }
            }
            const payload = await response.json() as { items?: Webfont[] }
            const items = (payload.items ?? []).map(mapGoogleFont).filter((item): item is GoogleFontItem => Boolean(item))
            cache = { expires: Date.now() + CACHE_MS, items }
        }
        return {
            configured: true,
            items: filterGoogleFonts(cache.items, query),
            cached: true,
        }
    } catch {
        return {
            configured: true,
            items: cache?.items ? filterGoogleFonts(cache.items, query) : [],
            cached: Boolean(cache),
            message: "Google Fonts metadata could not be loaded.",
        }
    }
}

export function resetGoogleFontCache() {
    cache = null
}
