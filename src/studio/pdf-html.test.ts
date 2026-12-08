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
assert.ok(html.includes("size: A4 portrait"))
assert.ok(html.includes("size: A3 landscape"))
assert.ok(html.indexOf("studio_page_0") < html.indexOf("studio_page_1"))
console.log("studio pdf html tests passed")
