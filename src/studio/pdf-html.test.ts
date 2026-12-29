import assert from "assert"
import { pageCssSize, renderStudioHtml } from "./pdf-html"

const document = {
    schemaVersion: 1,
    id: "doc-1",
    name: "Newsletter",
    pages: [
        {
            id: "p1",
            name: "Page 1",
            width: 794,
            height: 1123,
            background: "#ffffff",
            elements: [
                {
                    id: "t1",
                    type: "text",
                    x: 40,
                    y: 50,
                    width: 300,
                    height: 40,
                    rotation: 0,
                    opacity: 1,
                    fill: "#111111",
                    stroke: "#111111",
                    strokeWidth: 0,
                    text: "Phase three <script>",
                    fontSize: 24,
                    fontFamily: "Arial",
                    fontStyle: "bold",
                    underline: false,
                    align: "left",
                },
                {
                    id: "hidden",
                    type: "text",
                    x: 40,
                    y: 90,
                    width: 200,
                    height: 30,
                    rotation: 0,
                    opacity: 1,
                    fill: "#111111",
                    stroke: "#111111",
                    strokeWidth: 0,
                    text: "HIDDEN_SECRET",
                    fontSize: 16,
                    fontFamily: "Arial",
                    fontStyle: "normal",
                    underline: false,
                    align: "left",
                    hidden: true,
                },
                {
                    id: "i1",
                    type: "image",
                    x: 10,
                    y: 10,
                    width: 80,
                    height: 80,
                    rotation: 0,
                    opacity: 1,
                    fill: "#ffffff",
                    stroke: "#000000",
                    strokeWidth: 0,
                    src: "javascript:alert(1)",
                },
            ],
        },
        {
            id: "p2",
            name: "Page 2",
            width: 1587,
            height: 1123,
            background: "#f8fafc",
            elements: [],
        },
    ],
}

const html = renderStudioHtml(document)
assert.equal(pageCssSize(794, 1123), "A4 portrait")
assert.equal(pageCssSize(1123, 794), "A4 landscape")
assert.equal(pageCssSize(1123, 1587), "A3 portrait")
assert.equal(pageCssSize(1587, 1123), "A3 landscape")
assert.ok(html.includes("Phase three &lt;script&gt;"))
assert.ok(!html.includes("HIDDEN_SECRET"))
assert.ok(!html.includes("<script>"))
assert.ok(!html.includes("javascript:"))
const framed = renderStudioHtml({
    schemaVersion: 1,
    id: "doc-frame",
    name: "Frames",
    pages: [{
        id: "pf",
        name: "Frames",
        width: 794,
        height: 1123,
        background: "#ffffff",
        elements: [{
            id: "empty-frame",
            type: "image",
            src: "",
            isFrame: true,
            frame: "circle",
            x: 40,
            y: 40,
            width: 160,
            height: 160,
            rotation: 0,
            opacity: 1,
            fill: "#e2e8f0",
            stroke: "#94a3b8",
            strokeWidth: 2,
        }],
    }],
})
assert.ok(framed.includes("clip-path:ellipse"))
assert.ok(!framed.includes("Transformer"))
assert.ok(html.includes("background: #ffffff") || html.includes("background:#ffffff") || html.includes("#ffffff"))
assert.ok(html.includes("#f8fafc"))
const missingBackground = renderStudioHtml({
    schemaVersion: 1,
    id: "doc-bg",
    name: "Background",
    pages: [{
        id: "p-bg",
        name: "Page",
        width: 794,
        height: 1123,
        elements: [],
    }],
})
assert.ok(missingBackground.includes("#ffffff"))
const imageBackground = renderStudioHtml({
    schemaVersion: 1,
    id: "doc-bg-image",
    name: "Image background",
    pages: [{
        id: "p-img",
        name: "Page",
        width: 794,
        height: 1123,
        background: "#dbeafe",
        backgroundImage: "https://cdn.example.com/bg.png",
        backgroundFit: "cover",
        elements: [],
    }],
}, new Map([["https://cdn.example.com/bg.png", "data:image/png;base64,aaa"]]))
assert.ok(imageBackground.includes("data:image/png;base64,aaa"))
assert.ok(imageBackground.includes("cover"))
const multilingual = renderStudioHtml({
    schemaVersion: 1,
    id: "doc-fonts",
    name: "Fonts",
    pages: [{
        id: "p-fonts",
        name: "Page",
        width: 794,
        height: 1123,
        background: "#ffffff",
        elements: [{
            id: "t-font",
            type: "text",
            x: 40,
            y: 50,
            width: 400,
            height: 80,
            rotation: 0,
            opacity: 1,
            fill: "#111111",
            stroke: "#111111",
            strokeWidth: 0,
            text: "નમસ્તે दुनिया",
            fontSize: 28,
            fontFamily: "Noto Sans Gujarati",
            fontStyle: "bold",
            underline: true,
            align: "left",
            lineHeight: 1.4,
        }],
    }, {
        id: "p-fonts-2",
        name: "Page 2",
        width: 794,
        height: 1123,
        background: "#ffffff",
        elements: [{
            id: "t-font-2",
            type: "text",
            x: 40,
            y: 50,
            width: 400,
            height: 40,
            rotation: 0,
            opacity: 1,
            fill: "#111111",
            stroke: "#111111",
            strokeWidth: 0,
            text: "Fallback",
            fontSize: 18,
            fontFamily: "Bad;Font",
            fontStyle: "normal",
            underline: false,
            align: "left",
        }],
    }],
})
assert.ok(multilingual.includes("Noto Sans Gujarati"))
assert.ok(multilingual.includes("fonts.googleapis.com"))
assert.ok(multilingual.includes("નમસ્તે दुनिया"))
assert.ok(multilingual.includes("font-family:'Arial'"))
assert.ok(html.includes("size: A4 portrait"))
assert.ok(html.includes("size: A3 landscape"))
assert.ok(html.indexOf("studio_page_0") < html.indexOf("studio_page_1"))
console.log("studio pdf html tests passed")
