export type CanvaUrlKind = "design" | "shortlink"

export type CanvaUrlParse =
    | {
        ok: true
        href: string
        kind: CanvaUrlKind
        designId: string | null
        shortlinkId: string | null
    }
    | { ok: false; message: string }

const CANVA_HOSTS = new Set(["canva.com", "www.canva.com", "canva.link"])

function isCanvaHost(hostname: string): boolean {
    const host = hostname.toLowerCase()
    if (CANVA_HOSTS.has(host)) return true
    return host.endsWith(".canva.com")
}

/**
 * Validate a pasted Canva URL. This does not fetch the URL and does not
 * treat a public share link as authorization to read design contents.
 */
export function parseCanvaUrl(raw: unknown): CanvaUrlParse {
    if (typeof raw !== "string" || !raw.trim()) {
        return { ok: false, message: "Paste a Canva link." }
    }
    const trimmed = raw.trim()
    if (trimmed.length > 2000) {
        return { ok: false, message: "That Canva link is too long." }
    }

    let url: URL
    try {
        url = new URL(trimmed)
    } catch {
        return { ok: false, message: "Enter a full Canva URL, including https://." }
    }

    if (url.protocol !== "https:") {
        return { ok: false, message: "Canva links must use https://." }
    }
    if (url.username || url.password) {
        return { ok: false, message: "Canva links must not include credentials." }
    }
    if (!isCanvaHost(url.hostname)) {
        return { ok: false, message: "Only canva.com and canva.link URLs are accepted." }
    }

    const host = url.hostname.toLowerCase()
    if (host === "canva.link") {
        const shortlinkId = url.pathname.replace(/^\/+/, "").split("/")[0] ?? ""
        if (!/^[A-Za-z0-9_-]{2,80}$/.test(shortlinkId)) {
            return { ok: false, message: "That canva.link short URL is not a valid format." }
        }
        return {
            ok: true,
            href: url.toString(),
            kind: "shortlink",
            designId: null,
            shortlinkId,
        }
    }

    const designMatch = url.pathname.match(/^\/design\/([A-Za-z0-9_-]{6,80})(?:\/|$)/)
    if (designMatch) {
        return {
            ok: true,
            href: url.toString(),
            kind: "design",
            designId: designMatch[1],
            shortlinkId: null,
        }
    }

    const shortDesignMatch = url.pathname.match(/^\/d\/([A-Za-z0-9_-]{2,80})(?:\/|$)/)
    if (shortDesignMatch) {
        return {
            ok: true,
            href: url.toString(),
            kind: "design",
            designId: shortDesignMatch[1],
            shortlinkId: null,
        }
    }

    return {
        ok: false,
        message: "Use a Canva design URL such as https://www.canva.com/design/… or a canva.link short URL.",
    }
}

export function canvaCredentialsConfigured(): boolean {
    const clientId = process.env.CANVA_CLIENT_ID?.trim()
    const clientSecret = process.env.CANVA_CLIENT_SECRET?.trim()
    return Boolean(clientId && clientSecret)
}

export function canvaImportCapability() {
    const credentialsConfigured = canvaCredentialsConfigured()
    return {
        credentialsConfigured,
        oauthConnected: false,
        publicUrlGrantsAccess: false,
        directEditableImport: false,
        officialApis: [
            "Canva Connect REST APIs require OAuth 2.0. They do not accept a public share URL as authorization.",
            "GET /v1/designs/{designId} returns metadata only (title, thumbnail, page count), not editable layers.",
            "POST /v1/exports can export an authorized design as PPTX, PDF, PNG, or JPG after the user grants design:content:read.",
            "There is no official Connect API that returns a Canva design as native Locker Studio objects.",
        ],
        reason: credentialsConfigured
            ? "Canva client credentials are present, but this application has no Canva OAuth connection for the signed-in user. A pasted public URL still cannot be converted directly."
            : "This application has no Canva client ID, client secret, or OAuth tokens. Direct Canva API access is unavailable.",
        nextStep: "export-pptx" as const,
        supportedUpload: "pptx" as const,
    }
}
