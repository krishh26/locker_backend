"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const pdf_lib_1 = require("pdf-lib");
const pdf_parse_1 = require("pdf-parse");
const render_pdf_1 = require("./render-pdf");
async function main() {
    const pdf = await (0, render_pdf_1.renderStudioPdf)({
        schemaVersion: 1,
        id: "doc-pdf",
        name: "Newsletter",
        pages: [
            {
                id: "p1",
                name: "Cover",
                width: 794,
                height: 1123,
                background: "#ffffff",
                elements: [
                    {
                        id: "t1",
                        type: "text",
                        x: 48,
                        y: 72,
                        width: 400,
                        height: 48,
                        rotation: 0,
                        opacity: 1,
                        fill: "#111827",
                        stroke: "#111827",
                        strokeWidth: 0,
                        text: "Phase three headline",
                        fontSize: 28,
                        fontFamily: "Arial",
                        fontStyle: "bold",
                        underline: false,
                        align: "left",
                    },
                ],
            },
            {
                id: "p2",
                name: "Spread",
                width: 1587,
                height: 1123,
                background: "#fff7ed",
                elements: [
                    {
                        id: "s1",
                        type: "shape",
                        shape: "rect",
                        x: 40,
                        y: 40,
                        width: 200,
                        height: 80,
                        rotation: 0,
                        opacity: 1,
                        fill: "#ea580c",
                        stroke: "#9a3412",
                        strokeWidth: 2,
                        cornerRadius: 8,
                    },
                ],
            },
        ],
    });
    const parser = new pdf_parse_1.PDFParse({ data: pdf });
    const parsed = await parser.getText();
    assert_1.default.equal(parsed.total, 2);
    assert_1.default.ok(parsed.text.includes("Phase three headline"), parsed.text);
    await parser.destroy();
    const opened = await pdf_lib_1.PDFDocument.load(pdf);
    const first = opened.getPage(0).getSize();
    const second = opened.getPage(1).getSize();
    assert_1.default.ok(Math.abs(first.width - 595.28) < 2, `A4 width ${first.width}`);
    assert_1.default.ok(Math.abs(first.height - 841.89) < 2, `A4 height ${first.height}`);
    assert_1.default.ok(Math.abs(second.width - 1190.55) < 3, `A3 width ${second.width}`);
    assert_1.default.ok(Math.abs(second.height - 841.89) < 3, `A3 height ${second.height}`);
    console.log("studio pdf render tests passed");
}
main().catch((error) => {
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=render-pdf.test.js.map