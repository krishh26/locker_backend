import assert from "assert"
import { filterGoogleFonts, googleFontsConfigured, listGoogleFonts, mapGoogleFont, resetGoogleFontCache } from "./google-fonts"

async function main() {
    resetGoogleFontCache()
    const previous = process.env.GOOGLE_FONTS_API_KEY
    delete process.env.GOOGLE_FONTS_API_KEY
    assert.equal(googleFontsConfigured(), false)
    const fallback = await listGoogleFonts({ q: "inter" })
    assert.equal(fallback.configured, false)
    assert.equal(fallback.items.length, 0)
    assert.ok(fallback.message?.includes("Fontsource"))

    const mapped = mapGoogleFont({
        family: "Noto Sans Gujarati",
        category: "sans-serif",
        variants: ["regular", "700"],
        subsets: ["gujarati", "latin"],
    })
    assert.ok(mapped)
    assert.equal(mapped?.category, "indic")
    assert.equal(mapped?.italic, false)
    assert.equal(mapGoogleFont({ family: "Bad;Font" }), null)

    const filtered = filterGoogleFonts(
        [
            mapped!,
            { family: "Inter", category: "sans-serif", source: "google", weights: [400, 700], italic: true, subsets: ["latin"] },
        ],
        { q: "gujarati" },
    )
    assert.equal(filtered.length, 1)
    assert.equal(filtered[0].family, "Noto Sans Gujarati")

    process.env.GOOGLE_FONTS_API_KEY = "test-key"
    const failed = await listGoogleFonts({}, async () => new Response("nope", { status: 500 }))
    assert.equal(failed.configured, true)
    assert.equal(failed.items.length, 0)
    assert.ok(failed.message)

    if (previous) process.env.GOOGLE_FONTS_API_KEY = previous
    else delete process.env.GOOGLE_FONTS_API_KEY
    resetGoogleFontCache()
    console.log("studio google fonts tests passed")
}

void main()
