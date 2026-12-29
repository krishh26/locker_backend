export const STUDIO_SCHEMA_VERSION = 1

const ELEMENT_TYPES = new Set(["text", "image", "shape"])
const SHAPES = new Set(["rect", "ellipse", "line", "arrow", "triangle", "star", "polygon", "bubble", "cloud"])
const ALIGNS = new Set(["left", "center", "right", "justify"])
const FONT_STYLES = new Set(["normal", "bold", "italic", "bold italic"])

export type SchemaError = { path: string; message: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value)

const isFiniteNumber = (value: unknown): value is number =>
    typeof value === "number" && Number.isFinite(value)

function requireString(value: unknown, path: string, errors: SchemaError[], max = 2000) {
    if (typeof value !== "string" || value.length === 0 || value.length > max) {
        errors.push({ path, message: "Expected a non-empty string" })
    }
}

function requireNumber(value: unknown, path: string, errors: SchemaError[]) {
    if (!isFiniteNumber(value)) {
        errors.push({ path, message: "Expected a finite number" })
    }
}

export type ValidationResult =
    | { ok: true; document: Record<string, unknown> }
    | { ok: false; errors: SchemaError[] }

export function isInvalid(result: ValidationResult): result is { ok: false; errors: SchemaError[] } {
    return result.ok === false
}

export function validateStudioDocument(input: unknown): ValidationResult {
    const errors: SchemaError[] = []
    if (!isRecord(input)) {
        return { ok: false, errors: [{ path: "", message: "Document must be an object" }] }
    }
    if (input.schemaVersion !== STUDIO_SCHEMA_VERSION) {
        errors.push({
            path: "schemaVersion",
            message: `Unsupported schema version. Expected ${STUDIO_SCHEMA_VERSION}`,
        })
    }
    requireString(input.id, "id", errors, 80)
    requireString(input.name, "name", errors, 200)
    if (!Array.isArray(input.pages) || input.pages.length < 1 || input.pages.length > 40) {
        errors.push({ path: "pages", message: "Document needs between 1 and 40 pages" })
    } else {
        input.pages.forEach((page, pageIndex) => validatePage(page, `pages[${pageIndex}]`, errors))
    }
    if (errors.length) return { ok: false, errors }
    return { ok: true, document: input }
}

function validatePage(page: unknown, path: string, errors: SchemaError[]) {
    if (!isRecord(page)) {
        errors.push({ path, message: "Page must be an object" })
        return
    }
    requireString(page.id, `${path}.id`, errors, 80)
    requireString(page.name, `${path}.name`, errors, 200)
    requireNumber(page.width, `${path}.width`, errors)
    requireNumber(page.height, `${path}.height`, errors)
    if (page.background !== undefined) requireString(page.background, `${path}.background`, errors, 40)
    if (page.backgroundImage !== undefined && (typeof page.backgroundImage !== "string" || page.backgroundImage.length === 0 || page.backgroundImage.length > 7_000_000)) {
        errors.push({ path: `${path}.backgroundImage`, message: "Expected an image URL string" })
    }
    if (page.backgroundFit !== undefined && page.backgroundFit !== "fill" && page.backgroundFit !== "contain" && page.backgroundFit !== "cover") {
        errors.push({ path: `${path}.backgroundFit`, message: "Expected fill, contain, or cover" })
    }
    if (page.gradientFrom !== undefined && (typeof page.gradientFrom !== "string" || page.gradientFrom.length > 40)) {
        errors.push({ path: `${path}.gradientFrom`, message: "Expected a colour string" })
    }
    if (page.gradientTo !== undefined && (typeof page.gradientTo !== "string" || page.gradientTo.length > 40)) {
        errors.push({ path: `${path}.gradientTo`, message: "Expected a colour string" })
    }
    if (!Array.isArray(page.elements) || page.elements.length > 200) {
        errors.push({ path: `${path}.elements`, message: "Elements must be an array of at most 200 items" })
        return
    }
    page.elements.forEach((element, index) => validateElement(element, `${path}.elements[${index}]`, errors))
}

function validateElement(element: unknown, path: string, errors: SchemaError[]) {
    if (!isRecord(element) || typeof element.type !== "string" || !ELEMENT_TYPES.has(element.type)) {
        errors.push({ path, message: "Unknown element type" })
        return
    }
    requireString(element.id, `${path}.id`, errors, 80)
    ;["x", "y", "width", "height", "rotation", "opacity", "strokeWidth"].forEach((key) => {
        requireNumber(element[key], `${path}.${key}`, errors)
    })
    requireString(element.fill, `${path}.fill`, errors, 40)
    requireString(element.stroke, `${path}.stroke`, errors, 40)
    if (element.type === "text") {
        if (typeof element.text !== "string" || element.text.length > 5000) {
            errors.push({ path: `${path}.text`, message: "Text is too long or missing" })
        }
        requireNumber(element.fontSize, `${path}.fontSize`, errors)
        requireString(element.fontFamily, `${path}.fontFamily`, errors, 80)
        if (typeof element.fontFamily === "string" && !/^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/.test(element.fontFamily)) {
            errors.push({ path: `${path}.fontFamily`, message: "Unsupported font family" })
        }
        if (!FONT_STYLES.has(String(element.fontStyle))) {
            errors.push({ path: `${path}.fontStyle`, message: "Unsupported font style" })
        }
        if (typeof element.underline !== "boolean") {
            errors.push({ path: `${path}.underline`, message: "Underline must be boolean" })
        }
        if (!ALIGNS.has(String(element.align))) {
            errors.push({ path: `${path}.align`, message: "Unsupported alignment" })
        }
    }
    if (element.type === "image") {
        const emptyFrame = element.isFrame === true && element.src === ""
        if (typeof element.src !== "string" || (!emptyFrame && !isSafeImageSource(element.src))) {
            errors.push({ path: `${path}.src`, message: "Image source is not an allowed URL" })
        }
    }
    if (element.type === "shape" && !SHAPES.has(String(element.shape))) {
        errors.push({ path: `${path}.shape`, message: "Unsupported shape" })
    }
}

const DATA_IMAGE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/

/** Reject file, javascript, SVG and HTML payloads. Only bitmap data URLs and https URLs are allowed. */
export function isSafeImageSource(src: string): boolean {
    if (src.length < 8 || src.length > 7_000_000) return false
    const lower = src.trim().toLowerCase()
    if (
        lower.startsWith("javascript:") ||
        lower.startsWith("file:") ||
        lower.startsWith("data:image/svg") ||
        lower.startsWith("data:text") ||
        lower.includes("<script") ||
        lower.includes("<svg")
    ) {
        return false
    }
    if (lower.startsWith("data:")) return DATA_IMAGE.test(src.replace(/\s/g, ""))
    try {
        const url = new URL(src)
        if (url.protocol !== "https:") return false
        if (url.username || url.password) return false
        return true
    } catch {
        return false
    }
}

/** Apply a save only when the caller still holds the current revision. */
export function canApplyRevision(current: number, expected: number): boolean {
    return Number.isInteger(current) && Number.isInteger(expected) && current === expected
}
