"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const pdf_html_1 = require("./pdf-html");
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
};
const html = (0, pdf_html_1.renderStudioHtml)(document);
assert_1.default.equal((0, pdf_html_1.pageCssSize)(794, 1123), "A4 portrait");
assert_1.default.equal((0, pdf_html_1.pageCssSize)(1123, 794), "A4 landscape");
assert_1.default.equal((0, pdf_html_1.pageCssSize)(1123, 1587), "A3 portrait");
assert_1.default.equal((0, pdf_html_1.pageCssSize)(1587, 1123), "A3 landscape");
assert_1.default.ok(html.includes("Phase three &lt;script&gt;"));
assert_1.default.ok(!html.includes("<script>"));
assert_1.default.ok(!html.includes("javascript:"));
assert_1.default.ok(html.includes("size: A4 portrait"));
assert_1.default.ok(html.includes("size: A3 landscape"));
assert_1.default.ok(html.indexOf("studio_page_0") < html.indexOf("studio_page_1"));
console.log("studio pdf html tests passed");
//# sourceMappingURL=pdf-html.test.js.map