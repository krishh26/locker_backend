import assert from "assert"
import { canApplyRevision, validateStudioDocument } from "./document-schema"

const page = {
    id: "page-1",
    name: "Page 1",
    width: 794,
    height: 1123,
    background: "#ffffff",
    elements: [
        {
            id: "text-1",
            type: "text",
            x: 10,
            y: 20,
            width: 200,
            height: 40,
            rotation: 0,
            opacity: 1,
            fill: "#111111",
            stroke: "#111111",
            strokeWidth: 0,
            text: "Hello",
            fontSize: 32,
            fontFamily: "Arial",
            fontStyle: "bold",
            underline: false,
            align: "left",
        },
    ],
}

const document = {
    schemaVersion: 1,
    id: "doc-1",
    name: "Newsletter",
    pages: [page],
}

assert.equal(validateStudioDocument(document).ok, true)
assert.equal(validateStudioDocument({ ...document, schemaVersion: 2 }).ok, false)
assert.equal(validateStudioDocument({ ...document, pages: [] }).ok, false)
assert.equal(validateStudioDocument({
    ...document,
    pages: [{
        ...page,
        elements: [{ ...page.elements[0], type: "image", src: "javascript:alert(1)" }],
    }],
}).ok, false)
assert.equal(canApplyRevision(3, 3), true)
assert.equal(canApplyRevision(4, 3), false)

console.log("studio document schema tests passed")
