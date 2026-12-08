import assert from "assert"
import { PDFDocument } from "pdf-lib"
import { PDFParse } from "pdf-parse"
import { renderStudioPdf } from "./render-pdf"

async function main() {
    const pdf = await renderStudioPdf({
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
    })

    const parser = new PDFParse({ data: pdf })
    const parsed = await parser.getText()
    assert.equal(parsed.total, 2)
    assert.ok(parsed.text.includes("Phase three headline"), parsed.text)
    await parser.destroy()

    const opened = await PDFDocument.load(pdf)
    const first = opened.getPage(0).getSize()
    const second = opened.getPage(1).getSize()
    assert.ok(Math.abs(first.width - 595.28) < 2, `A4 width ${first.width}`)
    assert.ok(Math.abs(first.height - 841.89) < 2, `A4 height ${first.height}`)
    assert.ok(Math.abs(second.width - 1190.55) < 3, `A3 width ${second.width}`)
    assert.ok(Math.abs(second.height - 841.89) < 3, `A3 height ${second.height}`)
    console.log("studio pdf render tests passed")
}

main().catch((error) => {
    console.error(error)
    process.exit(1)
})
