import { isSafeImageSource } from "./document-schema"

const SYSTEM_FONTS = new Set(["Arial", "Georgia", "Times New Roman", "Verdana", "Courier New"])
const SAFE_FONT_FAMILY = /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/

function pdfFontFamily(value: unknown): string {
    return typeof value === "string" && SAFE_FONT_FAMILY.test(value) ? value : "Arial"
}

export type PdfPageSize = "A4 portrait" | "A4 landscape" | "A3 portrait" | "A3 landscape" | string

const A4_P = { w: 794, h: 1123, css: "A4 portrait" }
const A4_L = { w: 1123, h: 794, css: "A4 landscape" }
const A3_P = { w: 1123, h: 1587, css: "A3 portrait" }
const A3_L = { w: 1587, h: 1123, css: "A3 landscape" }

export function pageCssSize(width: number, height: number): string {
    const w = Math.round(width)
    const h = Math.round(height)
    if (w === A4_P.w && h === A4_P.h) return A4_P.css
    if (w === A4_L.w && h === A4_L.h) return A4_L.css
    if (w === A3_P.w && h === A3_P.h) return A3_P.css
    if (w === A3_L.w && h === A3_L.h) return A3_L.css
    if (w === 816 && h === 1056) return "letter portrait"
    if (w === 1056 && h === 816) return "letter landscape"
    if (w === 816 && h === 1344) return "legal portrait"
    if (w === 1344 && h === 816) return "legal landscape"
    return `${pxToMm(w)} ${pxToMm(h)}`
}

const pxToMm = (px: number) => `${((px * 25.4) / 96).toFixed(3)}mm`

const esc = (value: string) =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")

const color = (value: unknown) =>
    typeof value === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value) ? value : "#000000"

const num = (value: unknown, fallback = 0) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback

type ElementRecord = Record<string, unknown>

const LIST_MARKER = /^(?:[•●▪–\-*]|\d+[.)])\s+/

function formatPdfText(element: ElementRecord) {
    let text = String(element.text ?? "")
    if (element.textCase === "uppercase") text = text.toUpperCase()
    else if (element.textCase === "lowercase") text = text.toLowerCase()
    else if (element.textCase === "title") {
        text = text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    }
    const listStyle = element.listStyle
    if (listStyle !== "bullet" && listStyle !== "numbered" && listStyle !== "dash") return text
    let numbered = 0
    return text
        .split("\n")
        .map((line) => {
            if (!line.trim()) return line
            const content = line.replace(LIST_MARKER, "")
            if (listStyle === "numbered") {
                numbered += 1
                return `${numbered}. ${content}`
            }
            if (listStyle === "dash") return `– ${content}`
            return `• ${content}`
        })
        .join("\n")
}

export function renderStudioHtml(document: Record<string, unknown>, imageSources: Map<string, string> = new Map()): string {
    const pages = Array.isArray(document.pages) ? document.pages : []
    const used = new Map<string, boolean>()
    pages.forEach((page) => {
        if (!page || typeof page !== "object") return
        const elements = (page as Record<string, unknown>).elements
        if (!Array.isArray(elements)) return
        elements.forEach((element) => {
            if (!element || typeof element !== "object") return
            const record = element as Record<string, unknown>
            const family = pdfFontFamily(record.fontFamily)
            if (SYSTEM_FONTS.has(family)) return
            const italic = String(record.fontStyle ?? "").includes("italic")
            used.set(family, Boolean(used.get(family) || italic))
        })
    })
    const fontHref =
        used.size === 0
            ? ""
            : `https://fonts.googleapis.com/css2?${[...used.entries()].map(([font, italic]) => italic
                ? `family=${font.replace(/ /g, "+")}:ital,wght@0,400;0,700;1,400;1,700`
                : `family=${font.replace(/ /g, "+")}:wght@400;700`).join("&")}&display=swap`
    const rules: string[] = []
    const sheets: string[] = []

    pages.forEach((page, index) => {
        if (!page || typeof page !== "object") return
        const record = page as Record<string, unknown>
        const width = num(record.width, 794)
        const height = num(record.height, 1123)
        const name = `studio_page_${index}`
        rules.push(`@page ${name} { size: ${pageCssSize(width, height)}; margin: 0; }`)
        const pageBackground = typeof record.background === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(record.background)
            ? record.background
            : "#ffffff"
        const gradient = typeof record.gradientFrom === "string" && typeof record.gradientTo === "string"
            ? `linear-gradient(160deg, ${color(record.gradientFrom)}, ${color(record.gradientTo)})`
            : pageBackground
        rules.push(`.${name} { page: ${name}; width: ${pxToMm(width)}; height: ${pxToMm(height)}; background: ${gradient}; }`)
        const elements = Array.isArray(record.elements) ? record.elements : []
        const image = typeof record.backgroundImage === "string" ? imageSources.get(record.backgroundImage) : ""
        const fit = record.backgroundFit === "contain" ? "contain" : record.backgroundFit === "fill" ? "100% 100%" : "cover"
        const backdrop = image ? `<div style="position:absolute;inset:0;background:url('${esc(image)}') center/${fit} no-repeat;"></div>` : ""
        const patternCss = record.backgroundPattern === "stripes"
            ? "repeating-linear-gradient(135deg, transparent, transparent 6px, rgba(15,23,42,0.18) 6px, rgba(15,23,42,0.18) 7px)"
            : record.backgroundPattern === "grid"
                ? "linear-gradient(rgba(15,23,42,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.15) 1px, transparent 1px)"
                : record.backgroundPattern === "dots"
                    ? "radial-gradient(rgba(15,23,42,0.35) 1.2px, transparent 1.4px)"
                    : ""
        const pattern = patternCss
            ? `<div style="position:absolute;inset:0;background:${patternCss};background-size:${record.backgroundPattern === "dots" || record.backgroundPattern === "grid" ? "16px 16px" : "auto"};"></div>`
            : ""
        const body = backdrop + pattern + elements.map((element, layer) => renderElement(element as ElementRecord, layer, imageSources)).join("")
        sheets.push(`<section class="sheet ${name}">${body}</section>`)
    })

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
${fontHref ? `<link rel="stylesheet" href="${esc(fontHref)}" />` : ""}
<style>
  ${rules.join("\n  ")}
  html, body { margin: 0; padding: 0; }
  .sheet { position: relative; overflow: hidden; break-after: page; }
  .item { position: absolute; box-sizing: border-box; }
  .text { white-space: pre-wrap; overflow-wrap: break-word; word-break: normal; line-height: 1; }
  img { width: 100%; height: 100%; object-fit: fill; display: block; }
</style>
</head>
<body>
${sheets.join("\n")}
</body>
</html>`
}

function renderElement(element: ElementRecord, layer: number, imageSources: Map<string, string>): string {
    if (!element || typeof element.type !== "string" || element.hidden === true) return ""
    const centered = element.type === "shape" && ["ellipse", "triangle", "polygon", "star", "line", "arrow"].includes(String(element.shape))
    const origin = centered ? "center" : "top left"
    const box = [
        "left:" + pxToMm(num(element.x)),
        "top:" + pxToMm(num(element.y)),
        "width:" + pxToMm(Math.max(1, num(element.width))),
        "height:" + pxToMm(Math.max(1, num(element.height))),
        `transform:rotate(${num(element.rotation)}deg)`,
        `transform-origin:${origin}`,
        `opacity:${Math.min(1, Math.max(0, num(element.opacity, 1)))}`,
        `z-index:${layer}`,
    ].join(";")

    if (element.type === "text") {
        const family = pdfFontFamily(element.fontFamily)
        const style = String(element.fontStyle ?? "normal")
        const weight = style.includes("bold") ? "700" : "400"
        const italic = style.includes("italic") ? "italic" : "normal"
        const decoration = [element.underline === true ? "underline" : "", element.strikethrough === true ? "line-through" : ""].filter(Boolean).join(" ") || "none"
        const align = ["left", "center", "right", "justify"].includes(String(element.align)) ? String(element.align) : "left"
        const leading = num(element.lineHeight, 1)
        const tracking = num(element.letterSpacing, 0)
        const background = typeof element.background === "string" && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(element.background) ? element.background : "transparent"
        const vertical = element.verticalAlign === "middle" ? "center" : element.verticalAlign === "bottom" ? "flex-end" : "flex-start"
        const pad = pxToMm(num(element.padding))
        const radius = pxToMm(num(element.cornerRadius))
        const shadow = num(element.shadowBlur) > 0 ? `text-shadow:${num(element.shadowOffsetX)}px ${num(element.shadowOffsetY)}px ${num(element.shadowBlur)}px ${color(element.shadowColor)};` : ""
        const outline = num(element.strokeWidth) > 0 ? `-webkit-text-stroke:${num(element.strokeWidth)}px ${color(element.stroke)};` : ""
        const wrap = element.wrap === "none" ? "nowrap" : "pre-wrap"
        const wrapMode = element.wrap === "none" ? "overflow-wrap:normal;word-break:keep-all;" : "overflow-wrap:break-word;word-break:normal;"
        return `<div class="item text" style="${box};display:flex;align-items:${vertical};background:${background};padding:${pad};border-radius:${radius};"><div style="width:100%;color:${color(element.fill)};font-family:'${esc(family)}',sans-serif;font-size:${num(element.fontSize, 16)}px;font-weight:${weight};font-style:${italic};text-decoration:${decoration};text-align:${align};line-height:${leading};letter-spacing:${tracking}px;white-space:${wrap};${wrapMode}${shadow}${outline}">${esc(formatPdfText(element))}</div></div>`
    }

    if (element.type === "image") {
        const src = String(element.src ?? "")
        const emptyFrame = element.isFrame === true && src === ""
        const safe = imageSources.get(src) ?? (isSafeImageSource(src) && src.startsWith("data:image/") ? src : "")
        if (!emptyFrame && (!safe.startsWith("data:image/") || safe.includes("svg"))) return ""
        const fit = element.fit === "contain" || element.fit === "cover" || element.isFrame ? (element.fit === "contain" || element.fit === "fill" ? element.fit : "cover") : "fill"
        const cropX = num(element.cropX)
        const cropY = num(element.cropY)
        const cropW = num(element.cropWidth, 1) || 1
        const cropH = num(element.cropHeight, 1) || 1
        const radius = element.frame === "circle" || element.frame === "ellipse" ? "50%" : pxToMm(element.frame === "rounded" ? Math.max(num(element.cornerRadius), 16) : num(element.cornerRadius))
        const border = num(element.strokeWidth) > 0 ? `${pxToMm(num(element.strokeWidth))} solid ${color(element.stroke)}` : "0"
        const filter = `brightness(${(1 + num(element.brightness)).toFixed(2)}) contrast(${(1 + num(element.contrast)).toFixed(2)}) saturate(${(1 + num(element.saturation)).toFixed(2)})`
        const scale = Math.max(1, num(element.imageScale, 1) || 1)
        const offsetX = num(element.imageOffsetX)
        const offsetY = num(element.imageOffsetY)
        const flip = `scale(${element.flipX ? -1 : 1}, ${element.flipY ? -1 : 1}) translate(${offsetX}px, ${offsetY}px) scale(${scale})`
        const clip = frameClipCss(typeof element.frame === "string" ? element.frame : undefined)
        if (emptyFrame) {
            return `<div class="item" style="${box};overflow:hidden;border-radius:${radius};border:${border};background:${color(element.fill || "#e2e8f0")};${clip}"></div>`
        }
        return `<div class="item" style="${box};overflow:hidden;border-radius:${radius};border:${border};filter:${filter};${clip}"><div style="position:absolute;left:${((-cropX / cropW) * 100).toFixed(2)}%;top:${((-cropY / cropH) * 100).toFixed(2)}%;width:${(100 / cropW).toFixed(2)}%;height:${(100 / cropH).toFixed(2)}%;background-image:url('${esc(safe)}');background-repeat:no-repeat;background-size:${fit === "contain" ? "contain" : fit === "cover" ? "cover" : "100% 100%"};background-position:center;transform:${flip};transform-origin:center;"></div></div>`
    }

    const fill = color(element.fill)
    if (element.shape === "line" || element.shape === "arrow") {
        const style = element.dash === "dotted" ? "dotted" : element.dash === "dashed" ? "dashed" : "solid"
        const border = `${Math.max(1, num(element.strokeWidth, 2))}px ${style} ${color(element.stroke)}`
        const head = element.shape === "arrow" ? `<span style="position:absolute;right:0;top:50%;margin-top:-6px;border:6px solid transparent;border-left:10px solid ${color(element.stroke)};"></span>` : ""
        return `<div class="item" style="${box};"><div style="position:absolute;left:0;right:${element.shape === "arrow" ? "10px" : "0"};top:50%;border-top:${border};"></div>${head}</div>`
    }
    if (element.shape === "bubble" || element.shape === "cloud") {
        const path = element.shape === "cloud"
            ? "M18 34h28a12 12 0 0 0 2-24 14 14 0 0 0-26-4A10 10 0 0 0 18 34z"
            : "M8 4h64a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H40L22 70V48H8a8 8 0 0 1-8-8V12a8 8 0 0 1 8-8z"
        return `<div class="item" style="${box}"><svg viewBox="0 0 80 74" width="100%" height="100%" preserveAspectRatio="none"><path d="${path}" fill="${fill}"/></svg></div>`
    }
    if (element.shape === "polygon" || element.shape === "triangle" || element.shape === "star") {
        const clip = element.shape === "star" ? starClip(num(element.starPoints, 5)) : polygonClip(element.shape === "triangle" ? 3 : num(element.sides, 5))
        return `<div class="item" style="${box};background:${fill};clip-path:${clip};"></div>`
    }
    const radius = element.shape === "ellipse" ? "50%" : pxToMm(num(element.cornerRadius))
    const border = num(element.strokeWidth) > 0 ? `${pxToMm(num(element.strokeWidth))} solid ${color(element.stroke)}` : "0"
    return `<div class="item" style="${box};background:${color(element.fill)};border:${border};border-radius:${radius};"></div>`
}

function frameClipCss(shape?: string) {
    if (shape === "circle" || shape === "ellipse") return "clip-path:ellipse(50% 50% at 50% 50%);"
    if (shape === "triangle") return "clip-path:polygon(50% 0,100% 100%,0 100%);"
    if (shape === "hexagon") return "clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);"
    if (shape === "star") return "clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);"
    return ""
}

function polygonClip(sides: number): string {
    const count = Math.max(3, Math.min(12, Math.round(sides)))
    const points = Array.from({ length: count }, (_, index) => {
        const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count
        return `${(50 + 48 * Math.cos(angle)).toFixed(1)}% ${(50 + 48 * Math.sin(angle)).toFixed(1)}%`
    })
    return `polygon(${points.join(",")})`
}

function starClip(points: number): string {
    const count = Math.max(4, Math.min(12, Math.round(points)))
    const coords: string[] = []
    for (let index = 0; index < count * 2; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / count
        const radius = index % 2 === 0 ? 48 : 22
        coords.push(`${(50 + radius * Math.cos(angle)).toFixed(1)}% ${(50 + radius * Math.sin(angle)).toFixed(1)}%`)
    }
    return `polygon(${coords.join(",")})`
}
