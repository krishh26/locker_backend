"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const assert_1 = __importDefault(require("assert"));
const document_schema_1 = require("./document-schema");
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
};
const document = {
    schemaVersion: 1,
    id: "doc-1",
    name: "Newsletter",
    pages: [page],
};
assert_1.default.equal((0, document_schema_1.validateStudioDocument)(document).ok, true);
assert_1.default.equal((0, document_schema_1.validateStudioDocument)({ ...document, schemaVersion: 2 }).ok, false);
assert_1.default.equal((0, document_schema_1.validateStudioDocument)({ ...document, pages: [] }).ok, false);
assert_1.default.equal((0, document_schema_1.validateStudioDocument)({
    ...document,
    pages: [{
            ...page,
            elements: [{ ...page.elements[0], type: "image", src: "javascript:alert(1)" }],
        }],
}).ok, false);
assert_1.default.equal((0, document_schema_1.canApplyRevision)(3, 3), true);
assert_1.default.equal((0, document_schema_1.canApplyRevision)(4, 3), false);
console.log("studio document schema tests passed");
//# sourceMappingURL=document-schema.test.js.map