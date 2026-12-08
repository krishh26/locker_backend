"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderStudioPdf = void 0;
const playwright_1 = require("playwright");
const client_s3_1 = require("@aws-sdk/client-s3");
const document_schema_1 = require("./document-schema");
const pdf_html_1 = require("./pdf-html");
const aws_1 = require("../util/aws");
const MAX_IMAGE_BYTES = 8000000;
async function renderStudioPdf(document) {
    const checked = (0, document_schema_1.validateStudioDocument)(document);
    if (!checked.ok) {
        throw new Error("Document failed validation");
    }
    const images = await inlineImages(checked.document);
    const html = (0, pdf_html_1.renderStudioHtml)(checked.document, images);
    const browser = await playwright_1.chromium.launch({ headless: true });
    try {
        const page = await browser.newPage();
        await page.route("**/*", (route) => {
            const url = route.request().url();
            if (url.startsWith("data:") || url.startsWith("about:") || url === "about:blank") {
                return route.continue();
            }
            if (url.startsWith("https://fonts.googleapis.com/") || url.startsWith("https://fonts.gstatic.com/")) {
                return route.continue();
            }
            return route.abort();
        });
        await page.setContent(html, { waitUntil: "load" });
        await page.evaluate("document.fonts.ready");
        await page.evaluate("Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)))");
        const pdf = await page.pdf({
            printBackground: true,
            preferCSSPageSize: true,
            margin: { top: "0", right: "0", bottom: "0", left: "0" },
        });
        return Buffer.from(pdf);
    }
    finally {
        await browser.close();
    }
}
exports.renderStudioPdf = renderStudioPdf;
async function inlineImages(document) {
    const map = new Map();
    const pages = document.pages;
    for (const page of pages) {
        const elements = (page.elements ?? []);
        if (typeof page.backgroundImage === "string" && (0, document_schema_1.isSafeImageSource)(page.backgroundImage)) {
            const data = page.backgroundImage.startsWith("data:image/")
                ? page.backgroundImage
                : await fetchImage(page.backgroundImage);
            if (data)
                map.set(page.backgroundImage, data);
        }
        for (const element of elements) {
            if (element.type !== "image" || typeof element.src !== "string")
                continue;
            if (!(0, document_schema_1.isSafeImageSource)(element.src))
                continue;
            if (element.src.startsWith("data:image/") && !element.src.toLowerCase().includes("svg")) {
                map.set(element.src, element.src);
                continue;
            }
            const data = await fetchImage(element.src);
            if (data)
                map.set(element.src, data);
        }
    }
    return map;
}
async function fetchImage(src) {
    const key = s3KeyFromUrl(src);
    if (key) {
        const response = await aws_1.s3Client.send(new client_s3_1.GetObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: key,
        }));
        const bytes = await response.Body?.transformToByteArray();
        if (!bytes || bytes.byteLength > MAX_IMAGE_BYTES)
            return null;
        const type = response.ContentType && response.ContentType.startsWith("image/") && !response.ContentType.includes("svg")
            ? response.ContentType
            : "image/png";
        return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
    }
    const response = await fetch(src, { redirect: "error" });
    if (!response.ok)
        return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.startsWith("image/") || type.includes("svg"))
        return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES)
        return null;
    return `data:${type};base64,${bytes.toString("base64")}`;
}
function s3KeyFromUrl(src) {
    try {
        const url = new URL(src);
        const bucket = process.env.AWS_BUCKET_NAME;
        if (!bucket)
            return null;
        const host = `${bucket}.s3.amazonaws.com`;
        const regional = `${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com`;
        if (url.hostname !== host && url.hostname !== regional)
            return null;
        const key = decodeURIComponent(url.pathname.replace(/^\//, ""));
        if (!key.startsWith("LockerStudio/") || key.includes(".."))
            return null;
        return key;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=render-pdf.js.map